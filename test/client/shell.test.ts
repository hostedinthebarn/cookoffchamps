import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SHELL_FILES, fillTemplate, shellValues } from "../../src/shell";
import { BRAND_COLORS, FAVICON_PNG, FAVICON_SVG, ORIGIN, PARENT_SITE_NAME, PARENT_SITE_URL, SITE_NAME, SITE_SHORT_NAME, THEME_COLORS } from "../../src/site";

// SW-215: public/app.css, index.html, site.webmanifest and favicon.svg are built from src/shell/ and the
// values in src/site.ts. Changing a value there must change every file, so these use made-up values.

const SHELL = join(import.meta.dirname, "../../src/shell");
const read = (file: string) => readFileSync(join(SHELL, file), "utf8");
const other = {
  SITE_NAME: "Chili <Kings> & Co",
  SITE_SHORT_NAME: "Chili",
  PARENT_SITE_NAME: "Acme \"Ranch\"",
  PARENT_SITE_URL: "https://acme.example",
  ORIGIN: "https://chili.example",
  FAVICON_SVG: "/chili.svg",
  FAVICON_PNG: "/chili-32.png",
  THEME_LIGHT: "#010203",
  THEME_DARK: "#040506",
  BRAND_INK: "#070809",
  BRAND_MUTED: "#0a0b0c",
  BRAND_ACCENT: "#0d0e0f",
};

describe("app shell templates", () => {
  it("takes every value from src/site.ts", () => {
    expect(shellValues()).toEqual({
      SITE_NAME,
      SITE_SHORT_NAME,
      PARENT_SITE_NAME,
      PARENT_SITE_URL,
      ORIGIN,
      FAVICON_SVG,
      FAVICON_PNG,
      THEME_LIGHT: THEME_COLORS.light,
      THEME_DARK: THEME_COLORS.dark,
      BRAND_INK: BRAND_COLORS.ink,
      BRAND_MUTED: BRAND_COLORS.muted,
      BRAND_ACCENT: BRAND_COLORS.accent,
    });
  });

  it("fills every template with the real values and leaves no placeholder", () => {
    for (const file of SHELL_FILES) {
      const out = fillTemplate(file, read(file));
      expect(out, file).not.toContain("{{");
    }
    const html = fillTemplate("index.html", read("index.html"));
    expect(html).toContain(`<title>${SITE_NAME}</title>`);
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/" />`);
    expect(html).toContain(`<meta name="theme-color" content="${THEME_COLORS.dark}" media="(prefers-color-scheme: dark)" />`);
    expect(html).toContain(`<a href="${PARENT_SITE_URL}">${PARENT_SITE_NAME}</a>`);
    const manifest = JSON.parse(fillTemplate("site.webmanifest", read("site.webmanifest"))) as Record<string, string>;
    expect(manifest).toMatchObject({ name: SITE_NAME, short_name: SITE_SHORT_NAME, background_color: THEME_COLORS.light, theme_color: BRAND_COLORS.accent });
  });

  it("changes every file when only the values change", () => {
    const html = fillTemplate("index.html", read("index.html"), other);
    expect(html).toContain("<title>Chili &lt;Kings&gt; &amp; Co</title>");
    expect(html).toContain('<a href="https://acme.example">Acme &quot;Ranch&quot;</a>');
    expect(html).toContain('href="https://chili.example/"');
    expect(html).not.toContain(SITE_NAME);
    const css = fillTemplate("app.css", read("app.css"), other);
    expect(css).toContain("--bg: #010203;");
    expect(css).toContain("--bg: #040506;");
    expect(css).toContain("--ink: #070809;");
    expect(css).toContain("--accent: #0d0e0f;");
    expect(css).not.toContain(THEME_COLORS.light);
    const manifest = JSON.parse(fillTemplate("site.webmanifest", read("site.webmanifest"), other)) as Record<string, string>;
    expect(manifest).toMatchObject({ name: "Chili <Kings> & Co", short_name: "Chili", background_color: "#010203", theme_color: "#0d0e0f" });
    const svg = fillTemplate("favicon.svg", read("favicon.svg"), other);
    expect(svg).toContain("<title>Chili &lt;Kings&gt; &amp; Co</title>");
    expect(svg).toContain("#0d0e0f");
    expect(svg).not.toContain(BRAND_COLORS.accent);
  });

  it("fails on a placeholder with no value, or a file type it doesn't know", () => {
    expect(() => fillTemplate("index.html", "{{NOPE}}")).toThrow("no value for {{NOPE}}");
    expect(() => fillTemplate("notes.md", "x")).toThrow("no template type");
  });
});
