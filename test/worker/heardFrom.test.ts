import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HEARD_FROM } from "../../src/shared/heardFrom";
import { call, login, makeEntry, makeEvent, send } from "./helpers";

// "How did you hear about Cookoff Champs?" (MKT-149): one fixed answer per event,
// set by the creator after the reveal, deleted with the event.

async function revealedEvent() {
  const host = await login(`heard-${crypto.randomUUID()}@example.com`);
  const ev = await makeEvent(host);
  await makeEntry(host, ev.categoryId);
  for (const status of ["open", "closed", "revealed"]) await send(`/api/events/${ev.id}/status`, "POST", { status }, host);
  return { host, ...ev };
}

const put = (id: string, value: unknown, cookie?: string) => send(`/api/events/${id}/heard-from`, "PUT", { value }, cookie);
const stored = (id: string) => env.DB.prepare("SELECT heard_from FROM events WHERE id = ?").bind(id).first<{ heard_from: string | null }>();

afterEach(() => {
  vi.restoreAllMocks();
});

describe("heard_from", () => {
  it("starts empty, and the creator can set each of the six answers", async () => {
    const { host, id } = await revealedEvent();
    expect((await stored(id))?.heard_from).toBeNull();
    expect(((await (await call(`/api/events/${id}`, { cookie: host })).json()) as { heardFrom: unknown }).heardFrom).toBeNull();
    for (const value of HEARD_FROM) {
      const res = await put(id, value, host);
      expect(res.status).toBe(200);
      expect((await stored(id))?.heard_from).toBe(value);
    }
    expect(((await (await call(`/api/events/${id}`, { cookie: host })).json()) as { heardFrom: unknown }).heardFrom).toBe("other");
  });

  it("rejects anything but the six values, including free text", async () => {
    const { host, id } = await revealedEvent();
    for (const bad of ["twitter", "", "Facebook", "a friend told me", null, 5, ["friend"], undefined]) {
      const res = await put(id, bad, host);
      expect(res.status).toBe(400);
      expect(await res.json()).toMatchObject({ code: "badHeardFrom" });
    }
    expect((await stored(id))?.heard_from).toBeNull();
  });

  it("is refused before the reveal, and after the reveal is undone", async () => {
    const host = await login(`heard-${crypto.randomUUID()}@example.com`);
    const ev = await makeEvent(host);
    for (const status of ["open", "closed"]) {
      if (status === "open") expect((await put(ev.id, "google", host)).status).toBe(409);
      await send(`/api/events/${ev.id}/status`, "POST", { status }, host);
    }
    const early = await put(ev.id, "google", host);
    expect(early.status).toBe(409);
    expect(await early.json()).toMatchObject({ code: "notRevealed" });
    expect((await stored(ev.id))?.heard_from).toBeNull();
  });

  it("is refused if the reveal is undone between the check and the write", async () => {
    const { host, id } = await revealedEvent();
    // The handler checks the status, then writes. Undo the reveal just before the
    // write runs, after the early check has passed (same pattern as paper.test.ts).
    const prepare = env.DB.prepare.bind(env.DB);
    vi.spyOn(env.DB, "prepare").mockImplementation((sql: string) => {
      const stmt = prepare(sql);
      if (!sql.startsWith("UPDATE events SET heard_from")) return stmt;
      const bind = stmt.bind.bind(stmt);
      stmt.bind = (...args: unknown[]) => {
        const bound = bind(...args);
        const run = bound.run.bind(bound);
        bound.run = (async () => {
          await prepare("UPDATE events SET status = 'closed' WHERE id = ?").bind(id).run();
          return run();
        }) as typeof bound.run;
        return bound;
      };
      return stmt;
    });
    const res = await put(id, "friend", host);
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ code: "notRevealed" });
    expect((await stored(id))?.heard_from).toBeNull();
  });

  it("is for the creator only: not a co-organizer, a stranger or a visitor", async () => {
    const { host, id } = await revealedEvent();
    const coEmail = `co-${crypto.randomUUID()}@example.com`;
    await send(`/api/events/${id}/organizers`, "POST", { email: coEmail }, host);
    const co = await login(coEmail);
    expect((await put(id, "google", co)).status).toBe(403);
    const stranger = await login(`stranger-${crypto.randomUUID()}@example.com`);
    expect((await put(id, "google", stranger)).status).toBe(403);
    expect((await put(id, "google")).status).toBe(401);
    expect((await stored(id))?.heard_from).toBeNull();
  });

  it("is returned to the creator only: a co-organizer's GET has no value (SW-178)", async () => {
    const { host, id } = await revealedEvent();
    expect((await put(id, "friend", host)).status).toBe(200);
    const coEmail = `co-${crypto.randomUUID()}@example.com`;
    await send(`/api/events/${id}/organizers`, "POST", { email: coEmail }, host);
    const co = await login(coEmail);
    const fromCo = (await (await call(`/api/events/${id}`, { cookie: co })).json()) as { heardFrom: unknown };
    expect(fromCo.heardFrom).toBeNull();
    const fromHost = (await (await call(`/api/events/${id}`, { cookie: host })).json()) as { heardFrom: unknown };
    expect(fromHost.heardFrom).toBe("friend");
  });

  it("is checked by the database too: the CHECK refuses a value outside the list", async () => {
    const { id } = await revealedEvent();
    await expect(env.DB.prepare("UPDATE events SET heard_from = 'twitter' WHERE id = ?").bind(id).run()).rejects.toThrow();
    for (const value of HEARD_FROM) {
      await env.DB.prepare("UPDATE events SET heard_from = ? WHERE id = ?").bind(value, id).run();
    }
  });

  it("is deleted with the event: the row is really deleted, answer and all", async () => {
    const { host, id } = await revealedEvent();
    await put(id, "youtube", host);
    expect((await send(`/api/events/${id}`, "DELETE", {}, host)).status).toBe(200);
    expect(await stored(id)).toBeNull();
  });
});
