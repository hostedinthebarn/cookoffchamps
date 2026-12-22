import { describe, expect, it } from "vitest";
import { en, es } from "../../src/landing/content";
import { footSize, headlineLines, OG_HEIGHT, OG_WIDTH, ogImageSvg, wrap } from "../../src/landing/og";
import { BRAND_COLORS, SITE_NAME, THEME_COLORS } from "../../src/site";

const svgDoc = (svg: string) => new DOMParser().parseFromString(svg, "image/svg+xml");
const lines = (svg: string) => [...svgDoc(svg).querySelectorAll("text")].map((t) => t.textContent);

describe("the landing share image (SW-41)", () => {
  it("wraps words greedily and gives an over-long word its own line", () => {
    expect(wrap("one two three four", 9)).toEqual(["one two", "three", "four"]);
    expect(wrap("  a   b  ", 9)).toEqual(["a b"]);
    expect(wrap("supercalifragilistic is long", 6)).toEqual(["supercalifragilistic", "is", "long"]);
    expect(wrap("", 9)).toEqual([]);
  });

  it("shrinks a headline until it fits 3 lines, and stops at the smallest size", () => {
    expect(headlineLines(en.headline)).toEqual({ size: 54, lines: expect.any(Array) });
    expect(headlineLines(en.headline).lines.length).toBeLessThanOrEqual(3);
    const es3 = headlineLines(es.headline);
    expect(es3.lines.length).toBeLessThanOrEqual(3);
    expect(es3.size).toBeLessThan(54);
    const long = headlineLines("word ".repeat(60));
    expect(long.size).toBe(40);
    expect(long.lines.length).toBeGreaterThan(3);
  });

  it("steps the footer down when it's long, and stops at the smallest size", () => {
    expect(footSize("short")).toBe(30);
    expect(footSize("x".repeat(50))).toBe(27);
    expect(footSize("x".repeat(500))).toBe(24);
  });

  it("draws the page's own words, name and colors, each language its own", () => {
    for (const c of [en, es]) {
      const svg = ogImageSvg(c, "data:image/svg+xml;base64,AA==");
      const doc = svgDoc(svg);
      const root = doc.documentElement;
      expect(root.getAttribute("width")).toBe(String(OG_WIDTH));
      expect(root.getAttribute("height")).toBe(String(OG_HEIGHT));
      expect(root.getAttribute("lang")).toBe(c.lang);
      expect(doc.querySelector("title")!.textContent).toBe(`${SITE_NAME}: ${c.headline}`);
      expect(doc.querySelector("image")!.getAttribute("href")).toBe("data:image/svg+xml;base64,AA==");
      const text = lines(svg);
      expect(text.at(-1)).toBe(`${SITE_NAME} · ${c.ogFoot}`);
      expect(text.join(" ")).toContain(`${c.headline} ${c.ogTagline}`);
      expect(svg).toContain(THEME_COLORS.light);
      for (const color of Object.values(BRAND_COLORS)) expect(svg).toContain(color);
    }
  });

  it("escapes the words it draws", () => {
    const svg = ogImageSvg({ ...en, headline: "Pie & <chili>", ogTagline: "a \"quote\"" }, "x\"y");
    expect(svgDoc(svg).querySelector("parsererror")).toBeNull();
    expect(lines(svg)[0]).toBe("Pie & <chili>");
  });

  it("keeps every baseline inside the image, above the bar", () => {
    for (const c of [en, es]) {
      const ys = [...svgDoc(ogImageSvg(c, "i")).querySelectorAll("text")].map((t) => Number(t.getAttribute("y")));
      expect(Math.min(...ys)).toBeGreaterThan(40);
      expect(Math.max(...ys)).toBeLessThan(OG_HEIGHT - 30);
    }
  });
});
