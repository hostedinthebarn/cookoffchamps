import { afterEach, describe, expect, it, vi } from "vitest";
import { setLang } from "../../src/client/i18n";
import { codeView, homeView } from "../../src/client/views/home";
import { byText, fakeApi, fill, flush, makeCtx, submit } from "./helpers";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("home, logged out", () => {
  it("offers the code form and the login form", async () => {
    fakeApi({ "GET /api/me": [401, { error: "Please log in" }] });
    const ctx = makeCtx();
    await homeView(ctx);
    expect(byText(ctx.root, "h2", "Here to vote?")).toBeTruthy();
    expect(byText(ctx.root, "h2", "Running a cookoff?")).toBeTruthy();
    expect(ctx.root.querySelector(".error")).toBeNull();
    // The login screen stays clean (SW-41): the small brand, no ad copy, and a link to the sales page.
    const hero = ctx.root.querySelector(".hero")!;
    expect(hero.classList.contains("compact")).toBe(true);
    expect(ctx.root.querySelector(".hero.landing")).toBeNull();
    expect(ctx.root.querySelector("form#login")).toBeTruthy();
    expect(ctx.root.querySelector(".what-is a")!.getAttribute("href")).toBe("/welcome/");
    expect(ctx.root.querySelector(".what-is a")!.textContent).toBe("What is Cookoff Champs?");
  });

  it("links to the Spanish sales page in Spanish", async () => {
    fakeApi({ "GET /api/me": [401, {}] });
    setLang("es", false);
    const ctx = makeCtx();
    await homeView(ctx);
    setLang("en", false);
    expect(ctx.root.querySelector(".what-is a")!.getAttribute("href")).toBe("/es/bienvenido/");
  });

  it("says when a login link has expired", async () => {
    fakeApi({ "GET /api/me": [401, {}] });
    const ctx = makeCtx("/?login=expired");
    await homeView(ctx);
    expect(ctx.root.querySelector(".error")!.textContent).toContain("expired");
  });

  it("goes to the typed code, tidied up", async () => {
    fakeApi({ "GET /api/me": [401, {}] });
    const ctx = makeCtx();
    await homeView(ctx);
    fill(ctx.root, "code", " k7qm2x ");
    submit(ctx.root.querySelector("form")!);
    expect(ctx.navigate).toHaveBeenCalledWith("/c/K7QM2X");
  });

  it("sends a login link and says where it went", async () => {
    const calls = fakeApi({ "GET /api/me": [401, {}], "POST /api/auth/login": { ok: true } });
    const ctx = makeCtx();
    await homeView(ctx);
    fill(ctx.root, "email", "gary@example.com");
    submit(ctx.root.querySelectorAll("form")[1]!);
    await flush();
    expect(calls.at(-1)).toEqual({ method: "POST", path: "/api/auth/login", body: { email: "gary@example.com", lang: "en" } });
    expect(ctx.root.querySelector(".status")!.textContent).toContain("Check gary@example.com");
  });

  it("sends the ?ref= it arrived with along with the login request, and nowhere else (MKT-258)", async () => {
    const calls = fakeApi({ "GET /api/me": [401, {}], "POST /api/auth/login": { ok: true }, "POST /api/auth/code": { ok: true } });
    const ctx = makeCtx("/?ref=guide-pie");
    document.body.append(ctx.root);
    await homeView(ctx);
    fill(ctx.root, "email", "gary@example.com");
    submit(ctx.root.querySelector("form#login")!);
    await flush();
    expect(calls.find((c) => c.path === "/api/auth/login")!.body).toEqual({ email: "gary@example.com", lang: "en", ref: "guide-pie" });
    fill(ctx.root.querySelector<HTMLFormElement>("#login-code")!, "loginCode", "123 456");
    submit(ctx.root.querySelector("#login-code")!);
    await flush();
    expect(ctx.navigate).toHaveBeenCalledWith("/?from=guide-pie");
    expect(document.cookie).toBe("");
    ctx.root.remove();
  });

  it("signs in with the emailed code in the tab that asked (SW-148)", async () => {
    const calls = fakeApi({ "GET /api/me": [401, {}], "POST /api/auth/login": { ok: true } });
    const ctx = makeCtx();
    document.body.append(ctx.root);
    await homeView(ctx);
    expect(ctx.root.querySelector("#login-code")).toBeNull();
    fill(ctx.root, "email", "gary@example.com");
    const login = ctx.root.querySelector<HTMLFormElement>("form#login")!;
    submit(login);
    await flush();
    submit(login); // asking again replaces the form, so there's only ever one
    await flush();
    expect(ctx.root.querySelectorAll("#login-code").length).toBe(1);

    const form = ctx.root.querySelector<HTMLFormElement>("#login-code")!;
    expect(form.querySelector("input")!.getAttribute("autocomplete")).toBe("one-time-code");
    fill(ctx.root, "email", "changed-my-mind@example.com"); // the code belongs to the address it was sent to
    fill(form, "loginCode", "123 456");

    fakeApi({ "POST /api/auth/code": [400, { error: "That code is wrong or has expired.", code: "badLoginCode" }] });
    submit(form);
    await flush();
    expect(form.querySelector(".status")!.textContent).toBe("That code is wrong or has expired.");

    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); }));
    submit(form);
    await flush();
    expect(form.querySelector(".status")!.textContent).toBe("Couldn't check the code. Try again.");

    expect(ctx.navigate).not.toHaveBeenCalled();
    const after = fakeApi({ "POST /api/auth/code": { ok: true } });
    submit(form);
    await flush();
    expect(after).toEqual([{ method: "POST", path: "/api/auth/code", body: { email: "gary@example.com", code: "123 456" } }]);
    expect(ctx.navigate).toHaveBeenCalledWith("/"); // through the app, which handles a home page that won't load
    expect(calls.some((c) => c.path === "/api/auth/code")).toBe(false);
    ctx.root.remove();
  });

  it("ties the code to the address the email went to, even if the field is edited while it sends (SW-148)", async () => {
    fakeApi({ "GET /api/me": [401, {}], "POST /api/auth/login": { ok: true } });
    const ctx = makeCtx();
    document.body.append(ctx.root);
    await homeView(ctx);
    fill(ctx.root, "email", "sent@example.com");
    submit(ctx.root.querySelector<HTMLFormElement>("form#login")!);
    fill(ctx.root, "email", "edited@example.com");
    await flush();
    expect(ctx.root.querySelector("#login .status")!.textContent).toContain("Check sent@example.com");
    const form = ctx.root.querySelector<HTMLFormElement>("#login-code")!;
    fill(form, "loginCode", "123456");
    const calls = fakeApi({ "POST /api/auth/code": { ok: true } });
    submit(form);
    await flush();
    expect(calls[0]!.body).toEqual({ email: "sent@example.com", code: "123456" });
    ctx.root.remove();
  });

  it("shows the server's error, or a generic one when offline", async () => {
    fakeApi({ "GET /api/me": [401, {}], "POST /api/auth/login": [400, { error: "A valid email address is required" }] });
    const ctx = makeCtx();
    await homeView(ctx);
    const form = ctx.root.querySelectorAll("form")[1]!;
    submit(form);
    await flush();
    expect(ctx.root.querySelector(".status")!.textContent).toBe("A valid email address is required");

    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); }));
    submit(form);
    await flush();
    expect(ctx.root.querySelector(".status")!.textContent).toBe("Couldn't send the link. Try again.");
  });

  it("lets other failures surface", async () => {
    fakeApi({ "GET /api/me": [500, { error: "boom" }] });
    await expect(homeView(makeCtx())).rejects.toMatchObject({ status: 500 });
  });
});

describe("home, logged in", () => {
  const events = [
    { id: "e1", code: "AAA", name: "Chili Night", date: "2026-11-01", status: "open", role: "creator" },
    { id: "e2", code: "BBB", name: "Pie Off", date: null, status: "revealed", role: "co" },
  ];

  it("lists my events with their status and role", async () => {
    fakeApi({ "GET /api/me": { email: "g@example.com" }, "GET /api/events": { events } });
    const ctx = makeCtx();
    await homeView(ctx);
    expect(ctx.root.textContent).toContain("Logged in as g@example.com");
    expect(ctx.root.querySelector(".hero")!.classList.contains("compact")).toBe(true);
    const items = [...ctx.root.querySelectorAll(".events li")].map((li) => li.textContent);
    expect(items).toEqual(["Chili Night Sunday, November 1, 2026 · Voting open", "Pie Off Results out · co-organizer"]);
    expect(ctx.root.querySelector(".events time")!.getAttribute("datetime")).toBe("2026-11-01");
    expect(ctx.root.querySelector<HTMLAnchorElement>(".events a")!.getAttribute("href")).toBe("/e/e1");
  });

  it("says when there are none yet", async () => {
    fakeApi({ "GET /api/me": { email: "g@example.com" }, "GET /api/events": { events: [] } });
    const ctx = makeCtx();
    await homeView(ctx);
    expect(ctx.root.textContent).toContain("None yet.");
  });

  it("creates an event and opens it", async () => {
    const calls = fakeApi({
      "GET /api/me": { email: "g@example.com" },
      "GET /api/events": { events: [] },
      "POST /api/events": [201, { id: "new1", code: "XYZ" }],
    });
    const ctx = makeCtx();
    await homeView(ctx);
    // Without the pro preview, Family is the only kind on offer and Pro shows as coming soon (SW-59).
    const kinds = [...ctx.root.querySelectorAll<HTMLInputElement>('input[name="kind"]')];
    expect(kinds.map((k) => [k.value, k.checked, k.disabled])).toEqual([["family", true, false], ["pro", false, true]]);
    expect(ctx.root.querySelector(".kinds legend")!.textContent).toBe("Kind of cookoff");
    expect(ctx.root.querySelector(".kind.soon")!.textContent).toContain("Pro (coming soon)");
    fill(ctx.root, "name", "Chili Night");
    fill(ctx.root, "date", "2026-11-01");
    submit(ctx.root.querySelector("form")!);
    await flush();
    expect(calls.at(-1)!.body).toEqual({ name: "Chili Night", date: "2026-11-01", kind: "family" });
    expect(ctx.navigate).toHaveBeenCalledWith("/e/new1");
  });

  it("sends the ref that came back through the sign-in link when creating an event (MKT-258)", async () => {
    const calls = fakeApi({
      "GET /api/me": { email: "g@example.com" },
      "GET /api/events": { events: [] },
      "POST /api/events": [201, { id: "new3", code: "XYZ" }],
    });
    const ctx = makeCtx("/?from=fb");
    await homeView(ctx);
    fill(ctx.root, "name", "Chili Night");
    submit(ctx.root.querySelector("form")!);
    await flush();
    expect(calls.at(-1)!.body).toMatchObject({ name: "Chili Night", ref: "fb" });
  });

  it("offers Pro as a free preview when it's on, and creates a pro event (SW-25)", async () => {
    const calls = fakeApi({
      "GET /api/me": { email: "g@example.com", proPreview: true },
      "GET /api/events": { events: [{ id: "p1", code: "P", name: "Judged Chili", date: null, status: "setup", kind: "pro", role: "creator" }] },
      "POST /api/events": [201, { id: "new2", code: "XYZ" }],
    });
    const ctx = makeCtx();
    await homeView(ctx);
    const kinds = [...ctx.root.querySelectorAll<HTMLInputElement>('input[name="kind"]')];
    expect(kinds.map((k) => [k.value, k.checked, k.disabled])).toEqual([["family", true, false], ["pro", false, false]]);
    expect(ctx.root.querySelector(".kind.soon")).toBeNull();
    expect(byText(ctx.root, ".kind", "Pro").querySelector(".badge")!.textContent).toBe("Free preview, for a limited time");
    // A pro event in the list is marked as one.
    expect(byText(ctx.root, ".events li", "Judged Chili").querySelector(".badge")!.textContent).toBe("Pro");
    kinds[1]!.checked = true;
    fill(ctx.root, "name", "Judged Chili 2");
    submit(ctx.root.querySelector("form")!);
    await flush();
    expect(calls.at(-1)!.body).toEqual({ name: "Judged Chili 2", date: "", kind: "pro" });
    expect(ctx.navigate).toHaveBeenCalledWith("/e/new2");
  });

  it("shows why creating failed", async () => {
    fakeApi({
      "GET /api/me": { email: "g@example.com" },
      "GET /api/events": { events: [] },
      "POST /api/events": [400, { error: "name is required" }],
    });
    const ctx = makeCtx();
    await homeView(ctx);
    submit(ctx.root.querySelector("form")!);
    await flush();
    expect(ctx.root.querySelector(".status")!.textContent).toBe("name is required");
  });

  it("logs out", async () => {
    const calls = fakeApi({ "GET /api/me": { email: "g@example.com" }, "GET /api/events": { events: [] }, "POST /api/auth/logout": { ok: true } });
    const ctx = makeCtx();
    await homeView(ctx);
    byText(ctx.root, "button", "Log out").click();
    await flush();
    expect(calls.at(-1)!.path).toBe("/api/auth/logout");
    expect(ctx.navigate).toHaveBeenCalledWith("/");
  });
});

describe("code lookup page", () => {
  it("goes straight to the vote page", async () => {
    const calls = fakeApi({ "GET /api/public/codes/K7%2FX": { id: "e1" } });
    const ctx = makeCtx();
    await codeView(ctx, "K7/X");
    expect(calls[0]!.path).toBe("/api/public/codes/K7%2FX");
    expect(ctx.navigate).toHaveBeenCalledWith("/v/e1");
  });

  it("explains an unknown code", async () => {
    fakeApi({});
    const ctx = makeCtx();
    await codeView(ctx, "NOPE");
    expect(ctx.root.querySelector("h1")!.textContent).toBe("No such code");
    expect(ctx.root.textContent).toContain("the code NOPE");
  });

  it("shows the server's message and the code box again when rate-limited", async () => {
    fakeApi({ "GET /api/public/codes/X": [429, { error: "Too many codes tried. Please wait a few minutes." }] });
    const ctx = makeCtx();
    await codeView(ctx, "X");
    expect(ctx.root.querySelector(".error")!.textContent).toBe("Too many codes tried. Please wait a few minutes.");
    expect(ctx.root.querySelector("input")).not.toBeNull();
    expect(ctx.navigate).not.toHaveBeenCalled();
  });

  it("lets other failures surface", async () => {
    fakeApi({ "GET /api/public/codes/X": [500, {}] });
    await expect(codeView(makeCtx(), "X")).rejects.toMatchObject({ status: 500 });
  });
});
