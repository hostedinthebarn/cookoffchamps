// Organizer login by an emailed link and a 6-digit code (spec decisions 2 and 3,
// SW-148; the pattern is our house standard). Tokens and session ids are random;
// only their SHA-256 hashes are stored, so a database leak does not hand out
// working logins. The code is too short for that, so its hash is keyed.

import { proPreview } from "./access";
import { cookie, readCookie } from "./cookies";
import { sendEmail } from "./email";
import { countStep, FROM_PARAM, knownRef, withFrom } from "./funnel";
import type { Env } from "./env";
import { HttpError, json, readJson, requireEmail } from "./http";
import { langOf, loginEmail, signInPage, type LoginEmailText } from "./i18n";
import { newId } from "./ids";

// __Host- makes the browser insist on Secure, Path=/ and no Domain, so neither a
// subdomain nor a plain-http page can plant or overwrite the session cookie.
export const SESSION_COOKIE = "__Host-cc_session";
const LINK_TTL_MS = 15 * 60 * 1000;
const SESSION_TTL_S = 30 * 24 * 60 * 60;

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * A client IP as HMAC-SHA-256 under the IP_HASH_KEY secret, hex. A bare SHA-256 of
 * an IP can be reversed by trying all 4.3 billion IPv4 addresses; without the key
 * this can't. A missing or empty key makes importKey throw, so a deploy without
 * the secret fails loudly instead of quietly storing weak hashes.
 */
export async function hashIp(env: Env, ip: string): Promise<string> {
  return keyedHash(env, ip);
}

/** HMAC-SHA-256 under IP_HASH_KEY, hex, for values few enough to try one by one. */
async function keyedHash(env: Env, text: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.IP_HASH_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return Array.from(new Uint8Array(mac), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Only same-site paths, so a crafted link can't bounce a login off-site.
 * Browsers read "/\evil.example" as "//evil.example" and drop tabs and
 * newlines, so backslashes and control characters are refused outright.
 */
export function safeNext(next: string | null): string {
  // eslint-disable-next-line no-control-regex -- matching control characters is the point: they are refused
  if (!next || !next.startsWith("/") || next.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(next)) return "/";
  return next;
}

// Login emails cost money and reputation: Resend's free plan sends 100 a day,
// and a link is an email to an address someone typed. These caps stop one
// address being flooded and one client draining the quota.
export const MAX_LINKS_PER_EMAIL_PER_HOUR = 5;
export const MAX_LINKS_PER_IP_PER_HOUR = 20;
const HOUR_MS = 60 * 60 * 1000;
const PURGE_AFTER_MS = 24 * HOUR_MS;

/** The requesting client's IP, as Cloudflare reports it; null outside Cloudflare. */
export function clientIp(request: Request): string | null {
  return request.headers.get("cf-connecting-ip");
}

/** Throws 429 if `email` or `ip` has had too many login links in the last hour. */
async function checkLinkQuota(env: Env, email: string, ipHash: string | null): Promise<void> {
  const since = new Date(Date.now() - HOUR_MS).toISOString();
  const row = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM login_tokens WHERE email = ? AND created_at > ?) AS byEmail,
            (SELECT COUNT(*) FROM login_tokens WHERE ip_hash = ? AND created_at > ?) AS byIp`,
  )
    .bind(email, since, ipHash, since)
    .first<{ byEmail: number; byIp: number }>();
  if (row!.byEmail >= MAX_LINKS_PER_EMAIL_PER_HOUR || row!.byIp >= MAX_LINKS_PER_IP_PER_HOUR) {
    throw new HttpError(429, "Too many login links have been sent. Please wait a while and try again.", "tooManyLinks");
  }
}

/** Drops spent login tokens and expired sessions, so neither table grows forever. */
async function purgeExpired(env: Env): Promise<void> {
  const now = new Date();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM login_tokens WHERE expires_at < ?").bind(new Date(now.getTime() - PURGE_AFTER_MS).toISOString()),
    env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now.toISOString()),
  ]);
}

/** The row's keyed hash of a code. The email is part of it, so equal codes don't look equal. */
const hashCode = (env: Env, email: string, code: string) => keyedHash(env, `login-code:${email}:${code}`);

/** Six random digits, evenly spread: draws past the last whole million are thrown away. */
export function newCode(draw = () => crypto.getRandomValues(new Uint32Array(1))[0]!): string {
  let n = draw();
  while (n >= 4_294_000_000) n = draw();
  return String(n % 1_000_000).padStart(6, "0");
}

/**
 * Emails a single-use login link that lands on `next` once signed in, with a code if the text has a place for one; 429 past the rate limits.
 * `ref` is a known source (MKT-258): it rides in the link so the create form can still see it, and is never stored with the token.
 */
export async function sendLoginLink(
  env: Env,
  request: Request,
  email: string,
  next: string,
  text: LoginEmailText,
  ref: string | null = null,
): Promise<void> {
  const ip = clientIp(request);
  const ipHash = ip ? await hashIp(env, ip) : null;
  await purgeExpired(env);
  await checkLinkQuota(env, email, ipHash);
  const token = newId() + newId();
  const tokenHash = await sha256(token);
  const code = newCode();
  await env.DB.prepare("INSERT INTO login_tokens (token_hash, email, expires_at, created_at, ip_hash, code_hash) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(
      tokenHash,
      email,
      new Date(Date.now() + LINK_TTL_MS).toISOString(),
      new Date().toISOString(),
      ipHash,
      text.code ? await hashCode(env, email, code) : null,
    )
    .run();
  const link = `${env.APP_ORIGIN}/api/auth/verify?token=${token}&next=${encodeURIComponent(safeNext(next))}&lang=${text.lang}${ref ? `&${FROM_PARAM}=${ref}` : ""}`;
  try {
    await sendEmail(env, {
      to: email,
      subject: text.subject,
      text: [text.intro, link, text.code?.(`${code.slice(0, 3)} ${code.slice(3)}`), text.footer].filter(Boolean).join("\n\n"),
    });
  } catch (err) {
    // Only the newest code works, so one that never arrived must not shut out the one before it.
    // The row stays: a failed send still counts toward the limits.
    await env.DB.prepare("UPDATE login_tokens SET code_hash = NULL WHERE token_hash = ?").bind(tokenHash).run();
    throw err;
  }
}

/**
 * POST /api/auth/login {email, next?, lang?}. 200 for any valid address, so it can't be
 * used to probe for accounts (anyone can log in; there are no accounts to find).
 */
export async function requestLogin(request: Request, env: Env): Promise<Response> {
  const body = await readJson(request);
  const email = requireEmail(body.email);
  const ref = knownRef(body.ref);
  await sendLoginLink(env, request, email, safeNext(typeof body.next === "string" ? body.next : null), loginEmail(langOf(body.lang)), ref);
  // The funnel's second step (MKT-258): counted only once the limits and the send have passed.
  await countStep(env, "signin", ref);
  return json({ ok: true });
}

const escapeHtml = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * GET /api/auth/verify?token=…&next=…&lang=… — the page the emailed link opens. It
 * spends nothing: mail scanners (Outlook Safe Links, Defender) fetch every link in
 * an email, and one that signed in on a plain GET was used up before its owner
 * clicked. signin.js posts the form as the page loads; the button is for a browser
 * without JavaScript.
 */
export async function signInForm(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const lang = langOf(params.get("lang"));
  const t = signInPage(lang);
  const field = (name: string, value: string) => `<input type="hidden" name="${name}" value="${escapeHtml(value)}">`;
  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${t.title}</title>
<link rel="stylesheet" href="/app.css">
</head>
<body>
<main>
<form class="card" id="signin" method="post" action="/api/auth/verify">
<h1>${t.title}</h1>
${field("token", params.get("token") ?? "")}
${field("next", safeNext(params.get("next")))}
${knownRef(params.get(FROM_PARAM)) ? field(FROM_PARAM, params.get(FROM_PARAM)!) : ""}
<button type="submit">${t.button}</button>
</form>
</main>
<script src="/signin.js" defer></script>
</body>
</html>
`;
  // This page's address holds an unused token, so not even our own stylesheet request may carry it as a Referer.
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "referrer-policy": "strict-origin" } });
}

/** Starts a 30-day session for `email` and returns its Set-Cookie value. */
async function startSession(env: Env, email: string): Promise<string> {
  const sessionId = newId() + newId();
  await env.DB.prepare("INSERT INTO sessions (id_hash, email, expires_at) VALUES (?, ?, ?)")
    .bind(await sha256(sessionId), email, new Date(Date.now() + SESSION_TTL_S * 1000).toISOString())
    .run();
  return cookie(SESSION_COOKIE, sessionId, SESSION_TTL_S);
}

/**
 * Uses up a sign-in, or returns null if it's spent, expired or unknown. One
 * statement, so the link and its code can't be used twice, even by two requests
 * racing each other.
 */
async function claim(env: Env, tokenHash: string): Promise<string | null> {
  const now = new Date().toISOString();
  const row = await env.DB.prepare(
    "UPDATE login_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ? RETURNING email",
  )
    .bind(now, tokenHash, now)
    .first<{ email: string }>();
  return row?.email ?? null;
}

/** POST /api/auth/verify, the form above: trades the link's token for a session cookie. */
export async function verifyLogin(request: Request, env: Env): Promise<Response> {
  const form = new URLSearchParams(await request.text());
  const email = await claim(env, await sha256(form.get("token") ?? ""));
  if (!email) return new Response(null, { status: 303, headers: { location: "/?login=expired" } });
  return new Response(null, {
    status: 303,
    headers: { location: safeNext(withFrom(safeNext(form.get("next")), knownRef(form.get(FROM_PARAM)))), "set-cookie": await startSession(env, email) },
  });
}

/** Tries allowed against one emailed code, the right one included. */
export const MAX_CODE_TRIES = 5;
/** Wrong sign-in codes allowed per client, across all addresses, in the window. */
export const MAX_LOGIN_CODE_MISSES = 20;
const CODE_MISS_WINDOW_MS = 10 * 60 * 1000;

/**
 * POST /api/auth/code {email, code} — signs in the tab that asked, when the email
 * was opened somewhere else. Only the newest code sent to an address works, and
 * every failure reads the same. Tries are counted before the code is compared, so
 * parallel guesses can't get past the limit. A locked code leaves the link working:
 * otherwise anyone who knows an address could keep its owner out.
 */
export async function verifyCode(request: Request, env: Env): Promise<Response> {
  const body = await readJson(request);
  const email = requireEmail(body.email);
  const code = typeof body.code === "string" ? body.code.replace(/\s/g, "") : "";

  // Misses share the typed event codes' table, and so its cleanup; the prefix keeps the two counts apart.
  // Every try is booked as a miss up front, in the statement that checks the limit, so parallel guesses
  // can't all slip under it. A right code takes its miss back.
  const ip = clientIp(request);
  let miss: { id: number } | null = null;
  if (ip) {
    const ipHash = await keyedHash(env, `login-code-ip:${ip}`);
    miss = await env.DB.prepare(
      `INSERT INTO code_misses (ip_hash, at)
       SELECT ?1, ?2 WHERE (SELECT COUNT(*) FROM code_misses WHERE ip_hash = ?1 AND at > ?3) < ?4
       RETURNING rowid AS id`,
    )
      .bind(ipHash, new Date().toISOString(), new Date(Date.now() - CODE_MISS_WINDOW_MS).toISOString(), MAX_LOGIN_CODE_MISSES)
      .first<{ id: number }>();
    if (!miss) {
      throw new HttpError(429, "Too many codes tried. Please wait a few minutes and try again.", "tooManyLoginCodes");
    }
  }

  const row = await env.DB.prepare(
    `UPDATE login_tokens SET code_tries = code_tries + 1
      WHERE token_hash = (SELECT token_hash FROM login_tokens WHERE email = ? AND code_hash IS NOT NULL
                           ORDER BY created_at DESC, rowid DESC LIMIT 1)
        AND used_at IS NULL AND expires_at > ? AND code_tries < ?
      RETURNING token_hash AS tokenHash, code_hash AS codeHash`,
  )
    .bind(email, new Date().toISOString(), MAX_CODE_TRIES)
    .first<{ tokenHash: string; codeHash: string }>();
  const signedIn = row && row.codeHash === (await hashCode(env, email, code)) ? await claim(env, row.tokenHash) : null;
  if (!signedIn) {
    throw new HttpError(400, "That code is wrong or has expired. Check it, or ask for a new email.", "badLoginCode");
  }
  if (miss) await env.DB.prepare("DELETE FROM code_misses WHERE rowid = ?").bind(miss.id).run();
  return json({ ok: true }, 200, { "set-cookie": await startSession(env, signedIn) });
}

/** The signed-in organizer's email, or null. */
export async function sessionEmail(request: Request, env: Env): Promise<string | null> {
  const sessionId = readCookie(request, SESSION_COOKIE);
  if (!sessionId) return null;
  const row = await env.DB.prepare("SELECT email FROM sessions WHERE id_hash = ? AND expires_at > ?")
    .bind(await sha256(sessionId), new Date().toISOString())
    .first<{ email: string }>();
  return row?.email ?? null;
}

export async function requireSession(request: Request, env: Env): Promise<string> {
  const email = await sessionEmail(request, env);
  if (!email) throw new HttpError(401, "Please log in", "loginRequired");
  return email;
}

/** POST /api/auth/logout */
export async function logout(request: Request, env: Env): Promise<Response> {
  const sessionId = readCookie(request, SESSION_COOKIE);
  if (sessionId) {
    await env.DB.prepare("DELETE FROM sessions WHERE id_hash = ?").bind(await sha256(sessionId)).run();
  }
  return json({ ok: true }, 200, { "set-cookie": cookie(SESSION_COOKIE, "", 0) });
}

/** GET /api/me */
export async function me(request: Request, env: Env): Promise<Response> {
  // proPreview tells the app whether to offer Pro when creating an event (SW-25).
  return json({ email: await requireSession(request, env), proPreview: proPreview(env) });
}
