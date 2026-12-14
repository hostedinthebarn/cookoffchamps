import { describe, expect, it } from "vitest";
import { en as helpEn } from "../../src/help/content";
import { es as helpEs } from "../../src/help/content-es";
import { helpPage, ORIGIN, sitemap } from "../../src/help/render";
import { en, es, PRIVACY_EMAIL } from "../../src/privacy/content";
import { privacyFooterLink, privacyPage } from "../../src/privacy/render";

const versions = [en, es];
const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");

describe("the privacy page", () => {
  it("has the same sections in both languages", () => {
    expect(es.sections.map((s) => s.id)).toEqual(en.sections.map((s) => s.id));
    for (const c of versions) expect(c.sections.length).toBeGreaterThan(5);
  });

  it("is titled, canonical and linked to its other language", () => {
    const doc = parse(privacyPage(en, versions));
    expect(doc.documentElement.lang).toBe("en");
    expect(doc.title).toBe("Privacy Policy · Cookoff Champs");
    expect(doc.querySelector('link[rel="canonical"]')!.getAttribute("href")).toBe(`${ORIGIN}/privacy/`);
    expect(doc.querySelector('link[hreflang="es"]')!.getAttribute("href")).toBe(`${ORIGIN}/es/privacidad/`);
    expect(doc.querySelector('link[hreflang="x-default"]')!.getAttribute("href")).toBe(`${ORIGIN}/privacy/`);
    expect(doc.querySelector("a.lang")!.getAttribute("href")).toBe("/es/privacidad/");
    expect(parse(privacyPage(es, versions)).documentElement.lang).toBe("es");
  });

  it("works on its own, with no other language", () => {
    expect(parse(privacyPage(en)).querySelector("a.lang")).toBeNull();
  });

  it("states the facts the code backs up, in both languages", () => {
    for (const c of versions) {
      const text = parse(privacyPage(c, versions)).body.textContent!;
      expect(text).toContain(PRIVACY_EMAIL);
      expect(text).toContain("Hosted in the Barn");
      expect(text).toContain("localStorage");
      expect(text).toContain("Resend");
      expect(text).toContain("Cloudflare");
      expect(text).toContain("secret");
      expect(text).toContain("Pinterest"); // our own social accounts' analytics (BIZ-61)
      expect(text).toContain("Anthropic"); // Cindy's replies to comments and DMs (BIZ-112)
      expect(text).toContain("Cindy");
      expect(text).toContain("Google"); // Gary's feedback email goes through Google
      expect(text).toContain("gary@cookoffchamps.com");
      expect(text).toMatch(/30 (days|días)/);
    }
  });

  it("says Anthropic handles social messages only for us, in both languages (BIZ-177)", () => {
    for (const [c, line, note] of [
      [en, "It handles them only for us, not for its own purposes.", "2026-12-07: Said that Anthropic handles social media messages only for us."],
      [es, "Lo hace solo para nosotros, no para sus propios fines.", "2026-12-07: Aclaramos que Anthropic trata los mensajes de redes sociales solo para nosotros."],
    ] as const) {
      const text = parse(privacyPage(c, versions)).body.textContent!;
      expect(text).toContain(line);
      expect(text).toContain(note);
    }
  });

  it("says social comments and YouTube are kept up to 30 days, in both languages (BIZ-239)", () => {
    for (const [c, kept, within, note] of [
      [en, "YouTube comments: up to 30 days.", "within 30 days", "2026-12-14: Social media comments and messages, YouTube included, are kept up to 30 days."],
      [es, "Comentarios de YouTube: hasta 30 días.", "en un plazo de 30 días", "2026-12-14: Los comentarios y mensajes de redes sociales, incluidos los de YouTube, se guardan hasta 30 días."],
    ] as const) {
      const text = parse(privacyPage(c, versions)).body.textContent!;
      expect(text).toContain(kept);
      expect(text).toContain(within);
      expect(text).toContain(note);
    }
  });

  it("tells people about the heard_from answer, in both languages, and doesn't call it anonymous (MKT-149)", () => {
    for (const [c, kept, keep, note] of [
      [en, "How you heard about us", "how-you-heard answers", "2026-12-07: Organizers can now tell us"],
      [es, "Cómo supiste de nosotros", "respuestas sobre cómo supiste de nosotros", "2026-12-07: Quien organiza ahora puede decirnos"],
    ] as const) {
      const text = parse(privacyPage(c, versions)).body.textContent!;
      expect(text).toContain(kept);
      expect(text).toContain(keep);
      expect(text).toContain(note);
      expect(text.toLowerCase()).not.toMatch(/anonym|anónim/);
      expect(c.updated).toBe("2026-12-14");
    }
    // The Spanish uses the app's own word for the reveal and the answer buttons.
    const esText = es.sections.flatMap((s) => s.body).join(" ");
    expect(esText).toContain("anunciar a los ganadores");
    expect(esText).toContain("una amistad");
    expect(esText).not.toContain("revelación");
  });

  it("is dated", () => {
    const time = parse(privacyPage(en)).querySelector("time")!;
    expect(time.getAttribute("datetime")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("escapes what it prints", () => {
    const html = privacyPage({ ...en, title: "<b>x</b>", sections: [{ id: "a", title: "<i>", body: ["<script>"] }] });
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>x</b>");
  });

  it("is in the sitemap and in the footer links", () => {
    const xml = sitemap();
    expect(xml).toContain(`${ORIGIN}/privacy/`);
    expect(xml).toContain(`${ORIGIN}/es/privacidad/`);
    expect(privacyFooterLink("en")).toBe('<a href="/privacy/">Privacy Policy</a>');
    expect(privacyFooterLink("es")).toBe('<a href="/es/privacidad/">Política de privacidad</a>');
  });
});

describe("the Q&A and the privacy page agree", () => {
  const answers = (c: typeof helpEn) =>
    c.sections.find((s) => s.id === "privacy")!.questions.map((q) => [q.id, q.a.filter((b): b is string => typeof b === "string").join(" ")] as const);

  it("links to the privacy page from the Privacy section and the footer", () => {
    for (const [c, href] of [[helpEn, "/privacy/"], [helpEs, "/es/privacidad/"]] as const) {
      const doc = parse(helpPage(c));
      expect(doc.querySelector(`#privacy-title ~ p a`)!.getAttribute("href")).toBe(href);
      expect(doc.querySelector(`.site-footer a[href="${href}"]`)).not.toBeNull();
      expect(doc.querySelector(`#guests-title ~ p a[href="${href}"]`)).toBeNull(); // only the Privacy section
    }
  });

  it("has the corrected answers and no more 'no analytics' claim", () => {
    const en = Object.fromEntries(answers(helpEn));
    expect(en["tracking"]).toContain("Cloudflare Web Analytics");
    expect(en["tracking"]).not.toMatch(/no analytics/i);
    expect(en["tracking"]).toContain("static.cloudflareinsights.com"); // PECR objection route (BIZ-71)
    expect(en["ip-addresses"]).toContain("without a secret key that only the app holds");
    expect(en["cook-data"]).toContain(PRIVACY_EMAIL);
    expect(en["other-handlers"]).toContain("Resend");
    const es = Object.fromEntries(answers(helpEs));
    expect(es["tracking"]).toContain("Cloudflare Web Analytics");
    expect(es["tracking"]).toContain("static.cloudflareinsights.com");
    expect(es["ip-addresses"]).toContain("clave secreta que solo tiene la app");
    expect(es["cook-data"]).toContain(PRIVACY_EMAIL);
    expect(es["other-handlers"]).toContain("Resend");
  });
});
