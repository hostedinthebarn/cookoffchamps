import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hashIp, MAX_CODE_TRIES, MAX_LOGIN_CODE_MISSES, newCode, requestLogin, safeNext, sha256 } from "../../src/worker/auth";
import { call, latestCode, latestLink, login, openLink, send } from "./helpers";

afterEach(() => vi.restoreAllMocks());

describe("magic-link login", () => {
  it("emails a link that logs in once and lands on the next page", async () => {
    const res = await send("/api/auth/login", "POST", { email: " Gary@Example.com ", next: "/e/abc" });
    expect(await res.json()).toEqual({ ok: true });

    const link = new URL(await latestLink("gary@example.com"));
    expect(link.searchParams.get("next")).toBe("/e/abc");

    const verify = await openLink(link.href);
    expect(verify.status).toBe(303);
    expect(verify.headers.get("location")).toBe("/e/abc");
    const setCookie = verify.headers.get("set-cookie")!;
    expect(setCookie).toMatch(/^__Host-cc_session=.+; Path=\/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax$/);

    const me = await call("/api/me", { cookie: setCookie.split(";")[0] });
    expect(await me.json()).toEqual({ email: "gary@example.com", proPreview: true });

    // The same link a second time is refused.
    const again = await openLink(link.href);
    expect(again.headers.get("location")).toBe("/?login=expired");
    expect(again.headers.get("set-cookie")).toBeNull();
  });

  it("refuses an expired link", async () => {
    await send("/api/auth/login", "POST", { email: "late@example.com" });
    const link = new URL(await latestLink("late@example.com"));
    await env.DB.prepare("UPDATE login_tokens SET expires_at = '2000-01-01T00:00:00Z' WHERE email = ?")
      .bind("late@example.com")
      .run();
    const res = await openLink(link.href);
    expect(res.headers.get("location")).toBe("/?login=expired");
  });

  it("refuses a missing or made-up token", async () => {
    expect((await openLink("https://example.com/api/auth/verify")).headers.get("location")).toBe("/?login=expired");
    expect((await openLink("https://example.com/api/auth/verify?token=nope")).headers.get("location")).toBe("/?login=expired");
    expect((await call("/api/auth/verify", { method: "POST" })).headers.get("location")).toBe("/?login=expired");
  });

  it("only stores hashes of tokens", async () => {
    await send("/api/auth/login", "POST", { email: "hash@example.com" });
    const token = new URL(await latestLink("hash@example.com")).searchParams.get("token")!;
    const row = await env.DB.prepare("SELECT token_hash FROM login_tokens WHERE email = ?").bind("hash@example.com").first<{ token_hash: string }>();
    expect(row!.token_hash).toBe(await sha256(token));
    expect(row!.token_hash).not.toContain(token);
  });

  it("rejects bad email addresses and bodies", async () => {
    expect((await send("/api/auth/login", "POST", { email: "not-an-email" })).status).toBe(400);
    expect((await send("/api/auth/login", "POST", {})).status).toBe(400);
    expect((await send("/api/auth/login", "POST", [1])).status).toBe(400);
    expect((await send("/api/auth/login", "POST", null)).status).toBe(400);
    const notJson = await call("/api/auth/login", { method: "POST", body: "{nope" });
    expect(notJson.status).toBe(400);
    expect(await notJson.json()).toEqual({ error: "Body must be JSON" });
  });

  it("ignores an off-site next", async () => {
    await send("/api/auth/login", "POST", { email: "next@example.com", next: "//evil.example" });
    const link = new URL(await latestLink("next@example.com"));
    expect(link.searchParams.get("next")).toBe("/");
    // Posted straight in, past the page that tidies it too.
    const res = await call(link.pathname, {
      method: "POST",
      body: new URLSearchParams({ token: link.searchParams.get("token")!, next: "https://evil.example" }),
    });
    expect(res.headers.get("location")).toBe("/");
  });
});

describe("the link's page (SW-148)", () => {
  it("spends nothing when a mail scanner fetches it, over and over", async () => {
    await send("/api/auth/login", "POST", { email: "scan@example.com" });
    const link = new URL(await latestLink("scan@example.com"));
    for (let i = 0; i < 3; i++) {
      const page = await call(link.pathname + link.search);
      expect(page.status).toBe(200);
      expect(page.headers.get("set-cookie")).toBeNull();
      expect(page.headers.get("cache-control")).toBe("no-store");
    }
    expect(await env.DB.prepare("SELECT used_at FROM login_tokens WHERE email = 'scan@example.com'").first("used_at")).toBeNull();
    expect((await openLink(link.href)).headers.get("set-cookie")).toContain("__Host-cc_session=");
  });

  it("has a button for browsers without JavaScript, and no inline script for the CSP to block", async () => {
    const html = await (await call("/api/auth/verify")).text();
    expect(html).toContain('<button type="submit">Log in</button>');
    expect(html).toContain('<script src="/signin.js" defer></script>');
  });

  it("keeps its token out of the Referer, even to our own files", async () => {
    expect((await call("/api/auth/verify?token=t")).headers.get("referrer-policy")).toBe("strict-origin");
  });

  it("speaks the email's language", async () => {
    await send("/api/auth/login", "POST", { email: "pagina@example.com", lang: "es" });
    const link = new URL(await latestLink("pagina@example.com"));
    const html = await (await call(link.pathname + link.search)).text();
    expect(html).toContain('<html lang="es">');
    expect(html).toContain(">Entrar</button>");
  });

  it("can't be made to carry someone else's HTML", async () => {
    const html = await (await call(`/api/auth/verify?${new URLSearchParams({ token: '"><script>x</script>', next: '/"><b>' })}`)).text();
    expect(html).not.toContain("<script>x");
    expect(html).not.toContain("<b>");
  });

  it("refuses a sign-in posted from another site", async () => {
    const res = await call("/api/auth/verify", { method: "POST", headers: { origin: "https://evil.example" }, body: new URLSearchParams({ token: "t" }) });
    expect(res.status).toBe(403);
  });
});

describe("the 6-digit code (SW-148)", () => {
  const tryCode = (email: string, code: unknown, ip?: string) =>
    call("/api/auth/code", {
      method: "POST",
      headers: { "content-type": "application/json", ...(ip ? { "cf-connecting-ip": ip } : {}) },
      body: JSON.stringify({ email, code }),
    });
  /** A code of the right shape that isn't `code`. */
  const wrong = (code: string) => (code.startsWith("0") ? "1" : "0") + code.slice(1);

  it("signs in the tab that asked, with or without the space, and ends the link too", async () => {
    for (const tidy of [(c: string) => c, (c: string) => c.replace(" ", "")]) {
      await send("/api/auth/login", "POST", { email: "code@example.com" });
      const link = await latestLink("code@example.com");
      const code = tidy(await latestCode("code@example.com"));
      const res = await tryCode("Code@Example.com ", code);
      expect(res.status).toBe(200);
      const cookie = res.headers.get("set-cookie")!.split(";")[0];
      expect(await (await call("/api/me", { cookie })).json()).toMatchObject({ email: "code@example.com" });
      expect((await tryCode("code@example.com", code)).status).toBe(400);
      expect((await openLink(link)).headers.get("location")).toBe("/?login=expired");
    }
  });

  it("ends with the link: a used link's code is refused", async () => {
    await send("/api/auth/login", "POST", { email: "both@example.com" });
    await openLink(await latestLink("both@example.com"));
    expect((await tryCode("both@example.com", await latestCode("both@example.com"))).status).toBe(400);
  });

  it("stops working after five tries, but the link still does", async () => {
    await send("/api/auth/login", "POST", { email: "lock@example.com" });
    const code = await latestCode("lock@example.com");
    for (let i = 0; i < MAX_CODE_TRIES; i++) expect((await tryCode("lock@example.com", wrong(code))).status).toBe(400);
    const locked = await tryCode("lock@example.com", code);
    expect(locked.status).toBe(400);
    expect(await locked.json()).toMatchObject({ code: "badLoginCode" });
    expect((await openLink(await latestLink("lock@example.com"))).headers.get("set-cookie")).toBeTruthy();
  });

  it("allows the right code on the fifth try", async () => {
    await send("/api/auth/login", "POST", { email: "fifth@example.com" });
    const code = await latestCode("fifth@example.com");
    for (let i = 1; i < MAX_CODE_TRIES; i++) await tryCode("fifth@example.com", wrong(code));
    expect((await tryCode("fifth@example.com", code)).status).toBe(200);
  });

  it("expires with the link", async () => {
    await send("/api/auth/login", "POST", { email: "oldcode@example.com" });
    await env.DB.prepare("UPDATE login_tokens SET expires_at = '2000-01-01T00:00:00Z' WHERE email = 'oldcode@example.com'").run();
    expect((await tryCode("oldcode@example.com", await latestCode("oldcode@example.com"))).status).toBe(400);
  });

  it("takes only the newest code, even once that one is used", async () => {
    await send("/api/auth/login", "POST", { email: "newest@example.com" });
    const first = await latestCode("newest@example.com");
    await send("/api/auth/login", "POST", { email: "newest@example.com" });
    const second = await latestCode("newest@example.com");
    if (first !== second) expect((await tryCode("newest@example.com", first)).status).toBe(400);
    expect((await tryCode("newest@example.com", second)).status).toBe(200);
    expect((await tryCode("newest@example.com", first)).status).toBe(400);
  });

  it("only works for its own address, and says the same for an address that never asked", async () => {
    await send("/api/auth/login", "POST", { email: "mine@example.com" });
    const code = await latestCode("mine@example.com");
    const other = await tryCode("never@example.com", code);
    expect(other.status).toBe(400);
    expect(await other.json()).toMatchObject({ code: "badLoginCode" });
    expect((await tryCode("mine@example.com", undefined)).status).toBe(400);
    expect((await tryCode("not-an-email", code)).status).toBe(400);
  });

  it("stops one client guessing across addresses, and forgets after the window", async () => {
    const ip = "192.0.2.90";
    await send("/api/auth/login", "POST", { email: "sweep@example.com" });
    const code = await latestCode("sweep@example.com");
    for (let i = 0; i < MAX_LOGIN_CODE_MISSES; i++) await tryCode(`sweep${i}@example.com`, "000000", ip);
    const blocked = await tryCode("sweep@example.com", code, ip);
    expect(blocked.status).toBe(429);
    expect(await blocked.json()).toMatchObject({ code: "tooManyLoginCodes" });
    // Guests at the same address can still type the code from the poster.
    expect((await call("/api/public/codes/NOPE11", { headers: { "cf-connecting-ip": ip } })).status).toBe(404);
    await env.DB.prepare("UPDATE code_misses SET at = '2000-01-01T00:00:00Z'").run();
    expect((await tryCode("sweep@example.com", code, ip)).status).toBe(200);
  });

  it("holds that limit when the guesses arrive all at once", async () => {
    const tries = Array.from({ length: MAX_LOGIN_CODE_MISSES + 10 }, (_, i) => tryCode(`burst${i}@example.com`, "000000", "192.0.2.91"));
    const statuses = (await Promise.all(tries)).map((r) => r.status);
    expect(statuses.filter((s) => s === 400).length).toBe(MAX_LOGIN_CODE_MISSES);
    expect(statuses.filter((s) => s === 429).length).toBe(10);
  });

  it("doesn't count a right code as a miss", async () => {
    await env.DB.prepare("DELETE FROM code_misses").run();
    await send("/api/auth/login", "POST", { email: "right@example.com" });
    expect((await tryCode("right@example.com", await latestCode("right@example.com"), "192.0.2.92")).status).toBe(200);
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM code_misses").first("n")).toBe(0);
  });

  it("keeps the last delivered code working when the next email fails to send", async () => {
    await send("/api/auth/login", "POST", { email: "bounce@example.com" });
    const code = await latestCode("bounce@example.com");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("no", { status: 500 }));
    const request = new Request("https://cookoffchamps.com/api/auth/login", { method: "POST", body: JSON.stringify({ email: "bounce@example.com" }) });
    await expect(requestLogin(request, { ...env, EMAIL_MODE: "resend", RESEND_API_KEY: "re_test" })).rejects.toMatchObject({ status: 502 });
    // The failed one still counts toward the hourly limit.
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM login_tokens WHERE email = 'bounce@example.com'").first("n")).toBe(2);
    expect((await tryCode("bounce@example.com", code)).status).toBe(200);
  });

  it("is stored only as a keyed hash", async () => {
    await send("/api/auth/login", "POST", { email: "keyed@example.com" });
    const code = (await latestCode("keyed@example.com")).replace(" ", "");
    const row = (await env.DB.prepare("SELECT * FROM login_tokens WHERE email = 'keyed@example.com'").first<Record<string, unknown>>())!;
    expect(row.code_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(row.code_hash).not.toBe(await sha256(code));
    expect(Object.values(row).map(String)).not.toContain(code);
  });

  it("is always six digits, and redraws a number that would favor some codes", () => {
    expect(newCode(() => 42)).toBe("000042");
    const draws = [4_294_000_000, 4_293_999_999];
    expect(newCode(() => draws.shift()!)).toBe("999999");
    expect(newCode()).toMatch(/^\d{6}$/);
  });
});

describe("sessions", () => {
  it("needs a session for /api/me", async () => {
    expect((await call("/api/me")).status).toBe(401);
    expect((await call("/api/me", { cookie: "__Host-cc_session=forged" })).status).toBe(401);
    expect((await call("/api/me", { cookie: "other=1" })).status).toBe(401);
  });

  it("logs out by deleting the session and clearing the cookie", async () => {
    const cookie = await login("out@example.com");
    const res = await call("/api/auth/logout", { method: "POST", cookie });
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
    expect((await call("/api/me", { cookie })).status).toBe(401);
  });

  it("logs out without a session too", async () => {
    expect((await call("/api/auth/logout", { method: "POST" })).status).toBe(200);
  });

  it("expires sessions", async () => {
    const cookie = await login("old@example.com");
    await env.DB.prepare("UPDATE sessions SET expires_at = '2000-01-01T00:00:00Z' WHERE email = ?").bind("old@example.com").run();
    expect((await call("/api/me", { cookie })).status).toBe(401);
  });
});

describe("safeNext", () => {
  it("keeps same-site paths only", () => {
    expect(safeNext("/e/1")).toBe("/e/1");
    expect(safeNext(null)).toBe("/");
    expect(safeNext("https://x")).toBe("/");
    expect(safeNext("//x")).toBe("/");
  });
});

describe("email delivery", () => {
  const resend = { ...env, EMAIL_MODE: "resend" as const, RESEND_API_KEY: "re_test" };

  it("sends through Resend outside log mode", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ id: "m1" }));
    const { sendEmail } = await import("../../src/worker/email");
    await sendEmail(resend, { to: "a@b.co", subject: "Hi", text: "Body" });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://api.resend.com/emails");
    expect(new Headers(init!.headers).get("authorization")).toBe("Bearer re_test");
    expect(JSON.parse(init!.body as string)).toEqual({
      from: "Cookoff Champs <hello@cookoffchamps.com>",
      to: ["a@b.co"],
      subject: "Hi",
      text: "Body",
    });
  });

  it("reports a failed send as 502", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("domain not verified", { status: 403 }));
    const { sendEmail } = await import("../../src/worker/email");
    await expect(sendEmail(resend, { to: "a@b.co", subject: "Hi", text: "Body" })).rejects.toMatchObject({ status: 502 });
  });

  it("shows the dev outbox only on localhost in log mode", async () => {
    const { readOutbox } = await import("../../src/worker/email");
    await send("/api/auth/login", "POST", { email: "box@example.com" });
    const res = await call("/api/dev/outbox");
    expect(res.status).toBe(200);
    const mail = await res.json<{ to: string; subject: string }[]>();
    expect(mail[0]).toMatchObject({ to: "box@example.com", subject: "Your Cookoff Champs login link" });

    expect(await readOutbox({ ...env, APP_ORIGIN: "https://cookoffchamps.com" })).toBeNull();
    expect(await readOutbox({ ...env, EMAIL_MODE: "resend" })).toBeNull();
  });

  it("writes the login email in Spanish when the app asks in Spanish (SW-27)", async () => {
    await send("/api/auth/login", "POST", { email: "es@example.com", lang: "es" });
    await send("/api/auth/login", "POST", { email: "other@example.com", lang: "fr" }); // anything else is English
    const rows = await env.DB.prepare("SELECT to_addr, subject, body FROM dev_outbox WHERE to_addr IN (?, ?)")
      .bind("es@example.com", "other@example.com")
      .all<{ to_addr: string; subject: string; body: string }>();
    const by = Object.fromEntries(rows.results.map((r) => [r.to_addr, r]));
    expect(by["es@example.com"]!.subject).toBe("Tu enlace para entrar a Cookoff Champs");
    expect(by["es@example.com"]!.body).toMatch(/^Aquí está tu enlace[\s\S]*\/api\/auth\/verify\?token=[\s\S]*Si no lo pediste, ignora este correo\.$/);
    expect(by["other@example.com"]!.subject).toBe("Your Cookoff Champs login link");
  });

  it("hides the dev outbox route when it's off", async () => {
    const { default: worker } = await import("../../src/worker/index");
    const res = await worker.fetch(new Request("https://cookoffchamps.com/api/dev/outbox"), {
      ...env,
      APP_ORIGIN: "https://cookoffchamps.com",
    });
    expect(res.status).toBe(404);
  });
});

describe("IP hashing", () => {
  it("is a keyed HMAC-SHA-256: stable, not the bare SHA-256, and different under another key", async () => {
    const a = await hashIp(env, "203.0.113.9");
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(await hashIp(env, "203.0.113.9")).toBe(a);
    expect(a).not.toBe(await sha256("203.0.113.9"));
    expect(await hashIp({ ...env, IP_HASH_KEY: "another-key" }, "203.0.113.9")).not.toBe(a);
    expect(await hashIp(env, "203.0.113.10")).not.toBe(a);
  });

  it("refuses to hash without the key, so a deploy missing the secret fails loudly", async () => {
    await expect(hashIp({ ...env, IP_HASH_KEY: "" }, "203.0.113.9")).rejects.toThrow();
  });
});
