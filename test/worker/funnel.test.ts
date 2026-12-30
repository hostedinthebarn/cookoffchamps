import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { countStep, knownRef, withFrom } from "../../src/worker/funnel";
import { call, latestLink, login, makeEvent, openLink, send } from "./helpers";

afterEach(() => vi.restoreAllMocks());
beforeEach(async () => {
  await env.DB.batch(["funnel_counts", "login_tokens", "events"].map((t) => env.DB.prepare(`DELETE FROM ${t}`)));
});

const BROWSER = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const rows = () =>
  env.DB.prepare("SELECT step, ref, hits FROM funnel_counts ORDER BY step, ref")
    .all<{ step: string; ref: string; hits: number }>()
    .then((r) => r.results);

describe("funnel counter (MKT-258)", () => {
  it("counts the landing step on /, /welcome/ and /es/bienvenido/ together, and ignores unknown refs", async () => {
    const visit = (path: string) => call(path, { headers: { "user-agent": BROWSER } });
    await visit("/?ref=fb");
    await visit("/welcome/?ref=fb");
    await visit("/es/bienvenido/?ref=fb");
    await visit("/welcome/?ref=spam");
    await call("/welcome/?ref=fb"); // no User-Agent: not a person
    expect(await rows()).toEqual([{ step: "landing", ref: "fb", hits: 3 }]);
  });

  it("counts a visitor from a landing-page Start button under the welcome ref, from landing to sign-in (MKT-290)", async () => {
    expect(knownRef("welcome")).toBe("welcome");
    const visit = (path: string) => call(path, { headers: { "user-agent": BROWSER } });
    await visit("/?ref=welcome#login"); // the English Start button
    await visit("/?ref=welcome&lang=es#login"); // the Spanish one
    await send("/api/auth/login", "POST", { email: "w@example.com", ref: "welcome" });
    expect(await rows()).toEqual([
      { step: "landing", ref: "welcome", hits: 2 },
      { step: "signin", ref: "welcome", hits: 1 },
    ]);
  });

  it("counts a sign-in request under its ref, with no ref when none or an unknown one comes", async () => {
    await send("/api/auth/login", "POST", { email: "a@example.com", ref: "pin" });
    await send("/api/auth/login", "POST", { email: "b@example.com", ref: "spam" });
    await send("/api/auth/login", "POST", { email: "c@example.com" });
    expect(await rows()).toEqual([
      { step: "signin", ref: "", hits: 2 },
      { step: "signin", ref: "pin", hits: 1 },
    ]);
  });

  it("does not count a sign-in the rate limit refused", async () => {
    for (let i = 0; i < 5; i++) await send("/api/auth/login", "POST", { email: "x@example.com", ref: "fb" });
    expect((await send("/api/auth/login", "POST", { email: "x@example.com", ref: "fb" })).status).toBe(429);
    expect(await rows()).toEqual([{ step: "signin", ref: "fb", hits: 5 }]);
  });

  it("carries the ref through the emailed link, checked again on the way back, and stores it nowhere", async () => {
    await send("/api/auth/login", "POST", { email: "o@example.com", ref: "guide-pie" });
    const link = await latestLink("o@example.com");
    expect(new URL(link).searchParams.get("from")).toBe("guide-pie");
    const res = await openLink(link);
    expect(res.headers.get("location")).toBe("/?from=guide-pie");
    const tokens = await env.DB.prepare("SELECT * FROM login_tokens").all();
    expect(JSON.stringify(tokens.results)).not.toContain("guide-pie");
  });

  it("drops a ref that is not on the list at the link, the form and the redirect", async () => {
    await send("/api/auth/login", "POST", { email: "o@example.com", ref: "spam" });
    expect(new URL(await latestLink("o@example.com")).searchParams.has("from")).toBe(false);
    const page = await (await call("/api/auth/verify?token=t&next=%2F&from=%22%3E%3Cb%3E")).text();
    expect(page).not.toContain('name="from"');
    const form = await (await call("/api/auth/verify?token=t&next=%2F&from=fb")).text();
    expect(form).toContain('name="from" value="fb"');
    const res = await call("/api/auth/verify", { method: "POST", body: new URLSearchParams({ token: "t", next: "/", from: "spam" }) });
    expect(res.headers.get("location")).toBe("/?login=expired");
  });

  it("never redirects off the site, even with a ref, when next starts with /./ and a second slash", async () => {
    await send("/api/auth/login", "POST", { email: "o@example.com", ref: "fb", next: "/.//evil.example" });
    const res = await openLink(await latestLink("o@example.com"));
    expect(res.headers.get("location")).toBe("/");
  });

  it("keeps the ref on a next path that already has a query or fragment", () => {
    expect(withFrom("/e/1?x=1#top", "fb")).toBe("/e/1?x=1&from=fb#top");
    expect(withFrom("/", null)).toBe("/");
  });

  it("counts an event created, under the ref the create form sent, and stores it on nothing", async () => {
    const session = await login("o@example.com");
    await env.DB.exec("DELETE FROM funnel_counts"); // the sign-in the login helper made
    await send("/api/events", "POST", { name: "Chili", ref: "fb" }, session);
    await send("/api/events", "POST", { name: "Pie", ref: "spam" }, session);
    await makeEvent(session);
    expect(await rows()).toEqual([
      { step: "event_created", ref: "", hits: 2 },
      { step: "event_created", ref: "fb", hits: 1 },
    ]);
    const events = await env.DB.prepare("SELECT * FROM events").all();
    expect(JSON.stringify(events.results)).not.toContain('"fb"');
  });

  it("counts per UTC day, including either side of midnight", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(new Date("2026-12-24T23:59:59Z"));
      await countStep(env, "landing", "fb");
      vi.setSystemTime(new Date("2026-12-25T00:00:00Z"));
      await countStep(env, "landing", "fb");
      const days = await env.DB.prepare("SELECT day, hits FROM funnel_counts ORDER BY day").all();
      expect(days.results).toEqual([{ day: "2026-12-24", hits: 1 }, { day: "2026-12-25", hits: 1 }]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("never stops a request if the count can't be written", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await env.DB.exec("ALTER TABLE funnel_counts RENAME TO funnel_counts_gone");
    try {
      expect((await send("/api/auth/login", "POST", { email: "z@example.com", ref: "fb" })).status).toBe(200);
      expect(error).toHaveBeenCalled();
    } finally {
      await env.DB.exec("ALTER TABLE funnel_counts_gone RENAME TO funnel_counts");
    }
  });

  it("knownRef accepts only listed strings", () => {
    expect(knownRef("fb")).toBe("fb");
    expect(knownRef("nope")).toBeNull();
    expect(knownRef(5)).toBeNull();
  });
});
