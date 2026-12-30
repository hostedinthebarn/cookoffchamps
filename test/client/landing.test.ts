import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ORIGIN, sitemap } from "../../src/help/render";
import { en, es } from "../../src/landing/content";
import { landingJsonLd, landingPage, landingPaths } from "../../src/landing/render";
import { SITE_NAME } from "../../src/site";

const versions = [en, es];
const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");
const meta = (doc: Document, sel: string) => doc.querySelector(sel)!.getAttribute("content");

describe("the sales landing page (SW-41)", () => {
  it("is published at /welcome/ and /es/bienvenido/", () => {
    expect(landingPaths(versions)).toEqual(["/welcome/", "/es/bienvenido/"]);
  });

  it("has the same headings and counts in both languages", () => {
    expect(es.steps).toHaveLength(en.steps.length);
    expect(es.who).toHaveLength(en.who.length);
    expect(es.faqs).toHaveLength(en.faqs.length);
  });

  it("has a search-friendly title and description", () => {
    for (const c of versions) {
      // As rendered: the page title gets " · " and the site name after it (render.ts).
      expect(`${c.title} · ${SITE_NAME}`.length).toBeLessThanOrEqual(75);
      expect(c.description.length).toBeLessThanOrEqual(215);
    }
  });

  it("names its canonical, its other language and the share tags", () => {
    const doc = parse(landingPage(en, versions));
    expect(doc.documentElement.lang).toBe("en");
    expect(doc.querySelector('link[rel="canonical"]')!.getAttribute("href")).toBe(`${ORIGIN}/welcome/`);
    expect(doc.querySelector('link[hreflang="es"]')!.getAttribute("href")).toBe(`${ORIGIN}/es/bienvenido/`);
    expect(doc.querySelector('link[hreflang="x-default"]')!.getAttribute("href")).toBe(`${ORIGIN}/welcome/`);
    expect(doc.querySelector("a.lang")!.getAttribute("href")).toBe("/es/bienvenido/");
    expect(meta(doc, 'meta[property="og:url"]')).toBe(`${ORIGIN}/welcome/`);
    expect(meta(doc, 'meta[property="og:image"]')).toBe(`${ORIGIN}${en.ogImage}`);
    expect(meta(doc, 'meta[property="og:image:width"]')).toBe("1200");
    expect(meta(doc, 'meta[name="twitter:card"]')).toBe("summary_large_image");
    expect(meta(doc, 'meta[name="twitter:image"]')).toBe(`${ORIGIN}${en.ogImage}`);
    expect(meta(doc, 'meta[property="og:locale"]')).toBe("en_US");
    expect(meta(parse(landingPage(es, versions)), 'meta[property="og:locale"]')).toBe("es_US");
    expect(parse(landingPage(es, versions)).documentElement.lang).toBe("es");
  });

  it("works on its own, with no other language", () => {
    expect(parse(landingPage(en)).querySelector("a.lang")).toBeNull();
  });

  it("has one h1 and sends visitors into the app", () => {
    const doc = parse(landingPage(en, versions));
    expect(doc.querySelectorAll("h1")).toHaveLength(1);
    expect(doc.querySelector("h1")!.textContent).toBe("Run your cookoff with voting on your guests' phones");
    const starts = [...doc.querySelectorAll("a.button")].filter((a) => a.getAttribute("href") === "/?ref=welcome#login");
    expect(starts).toHaveLength(2);
    expect(parse(landingPage(es, versions)).querySelector('a.button[href="/?ref=welcome&lang=es#login"]')).toBeTruthy();
  });

  it("makes SoftwareApplication and FAQPage data from the same words, without a price or a rating", () => {
    const raw = landingJsonLd(en);
    expect(raw).not.toContain("<");
    const [app, faq] = JSON.parse(raw);
    expect(app["@type"]).toBe("SoftwareApplication");
    expect(app.url).toBe(`${ORIGIN}/welcome/`);
    expect(app.image).toBe(`${ORIGIN}${en.ogImage}`);
    expect(app.offers).toBeUndefined();
    expect(app.aggregateRating).toBeUndefined();
    expect(faq["@type"]).toBe("FAQPage");
    expect(faq.mainEntity.map((q: { name: string }) => q.name)).toEqual(en.faqs.map((f) => f.q));
    const doc = parse(landingPage(en, versions));
    expect(JSON.parse(doc.querySelector('script[type="application/ld+json"]')!.textContent!)).toHaveLength(2);
  });

  it("escapes what the content says", () => {
    const html = landingPage({ ...en, headline: '<script>alert("x")</script>', faqs: [{ q: "a</script>", a: "b" }] });
    expect(html).not.toContain("<script>alert");
    expect(html.match(/<\/script>/g)).toHaveLength(1);
  });

  it("claims no event counts, prices or testimonials", () => {
    for (const c of versions) {
      const text = parse(landingPage(c, versions)).body.textContent!;
      expect(text).not.toMatch(/[$€£]\s?\d|\d+\s?(events|eventos|cookoffs|concursos)\b/i);
    }
  });

  it("draws no video until a file is configured (BLOG-30), then draws it", () => {
    expect(en.video).toBeNull();
    expect(parse(landingPage(en, versions)).querySelector("video")).toBeNull();
    const withVideo = { ...en, video: { src: "https://media.example.test/explainer.mp4", poster: "https://media.example.test/p.png", title: "Explainer" } };
    const v = parse(landingPage(withVideo)).querySelector("video")!;
    expect(v.getAttribute("src")).toBe("https://media.example.test/explainer.mp4");
    expect(v.getAttribute("poster")).toBe("https://media.example.test/p.png");
    const bare = parse(landingPage({ ...en, video: { src: "https://media.example.test/e.mp4", title: "E" } })).querySelector("video")!;
    expect(bare.hasAttribute("poster")).toBe(false);
  });

  it("is in the sitemap", () => {
    const xml = sitemap(landingPaths(versions));
    expect(xml).toContain(`<loc>${ORIGIN}/welcome/</loc>`);
    expect(xml).toContain(`<loc>${ORIGIN}/es/bienvenido/</loc>`);
  });

  it("gives each language its own share image, beside its page", () => {
    for (const c of [en, es]) expect(c.ogImage.startsWith(c.path)).toBe(true);
    expect(en.ogImage).not.toBe(es.ogImage);
  });

  it("keeps the site address out of its source: it comes from ORIGIN", () => {
    for (const f of ["src/landing/content.ts", "src/landing/render.ts"]) {
      expect(readFileSync(f, "utf8")).not.toContain("cookoffchamps.com");
    }
  });
});
