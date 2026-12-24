import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import {
  BRAND_COLORS,
  CONTACT_EMAIL,
  FAVICON_PNG,
  FAVICON_SVG,
  ORIGIN,
  PARENT_SITE_HOST,
  PARENT_SITE_NAME,
  PARENT_SITE_URL,
  PRIVACY_EMAIL,
  SITE_HOST,
  SITE_NAME,
  SITE_TIME_ZONE,
  THEME_COLORS,
} from "../../src/site";

// SW-158 (Gary, 2026-11-28: "we NEVER want to hard code things like that"). The site's own
// values (domain, parent site, time zone, public keys) live in src/site.ts and wrangler.jsonc.
// This fails if one shows up as a literal anywhere else in src/, so the next page or feature
// reads it from config instead of copying it.

const ROOT = join(import.meta.dirname, "../..");
const SRC = join(ROOT, "src");
/** The only file in src/ allowed to hold the values. */
const CONFIG_MODULE = "src/site.ts";

/** wrangler.jsonc without its // comments (a // inside a string, like https://, is kept). */
function readWranglerVars(): Record<string, string> {
  const text = readFileSync(join(ROOT, "wrangler.jsonc"), "utf8")
    .split("\n")
    .filter((line) => !/^\s*\/\//.test(line))
    .join("\n");
  return (JSON.parse(text) as { vars: Record<string, string> }).vars;
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return sourceFiles(p);
    return /\.(ts|js|mjs|css|html|json|svg|txt|webmanifest)$/.test(e.name) ? [p] : [];
  });
}

/** The files the build and the page shell are made from outside src/: scripts, and the source files tracked in public/ (the built pages there are output, not source). */
function trackedSources(): string[] {
  const listed = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "scripts", "public"], { cwd: ROOT, encoding: "utf8" }).split("\n");
  return listed.filter((f) => /\.(js|mjs|css|html|json|svg|txt|webmanifest|sh)$/.test(f));
}

/** What is left over, each entry a file and value, with the task that will remove it. A file that no longer holds its value must be deleted from here: the list only shrinks. Never add to it to pass a new literal. */
export const KNOWN: { file: string; value: string; task: string }[] = [];

/** The guarded values, read from config, never typed here. */
export function guardedValues(vars: Record<string, string> = readWranglerVars()): Record<string, string> {
  return {
    "site host": new URL(vars.APP_ORIGIN!).host,
    "parent site host": PARENT_SITE_HOST,
    "time zone": SITE_TIME_ZONE,
    "Turnstile site key": vars.TURNSTILE_SITE_KEY!,
    // SW-215: the brand and the theme, so a page, string or script can't carry its own copy.
    "site name": SITE_NAME,
    "parent site name": PARENT_SITE_NAME,
    "favicon path": FAVICON_SVG,
    "favicon PNG path": FAVICON_PNG,
    "light theme color": THEME_COLORS.light,
    "dark theme color": THEME_COLORS.dark,
    "ink color": BRAND_COLORS.ink,
    "muted color": BRAND_COLORS.muted,
    "accent color": BRAND_COLORS.accent,
  };
}

/** Every (file, value) where a guarded value appears as a literal outside the config module. */
export function findLiterals(files: Record<string, string>, values: Record<string, string>): { file: string; value: string }[] {
  const hits: { file: string; value: string }[] = [];
  for (const [file, text] of Object.entries(files)) {
    if (file === CONFIG_MODULE) continue;
    // Case-insensitive, so #FFFAF3 counts as #fffaf3.
    const lower = text.toLowerCase();
    for (const value of Object.values(values)) if (lower.includes(value.toLowerCase())) hits.push({ file, value });
  }
  return hits;
}

function readSrc(): Record<string, string> {
  const paths = [...sourceFiles(SRC), ...trackedSources().map((f) => join(ROOT, f))];
  return Object.fromEntries(paths.map((p) => [relative(ROOT, p), readFileSync(p, "utf8")]));
}

describe("site config", () => {
  const vars = readWranglerVars();

  it("keeps wrangler.jsonc and src/site.ts in agreement", () => {
    expect(vars.APP_ORIGIN).toBe(ORIGIN);
    expect(vars.EMAIL_FROM!.endsWith(`@${SITE_HOST}`)).toBe(true);
    expect(PRIVACY_EMAIL).toBe(`privacy@${SITE_HOST}`);
    expect(CONTACT_EMAIL.endsWith(`@${SITE_HOST}`)).toBe(true);
    expect(PARENT_SITE_URL.startsWith("https://")).toBe(true);
  });

  it("has no deployment value as a literal outside the config module", () => {
    const hits = findLiterals(readSrc(), guardedValues(vars)).filter(
      (h) => !KNOWN.some((k) => k.file === h.file && k.value === h.value),
    );
    expect(hits).toEqual([]);
  });

  it("has no stale entry in KNOWN", () => {
    const files = readSrc();
    const stale = KNOWN.filter((k) => !files[k.file]?.toLowerCase().includes(k.value.toLowerCase()));
    expect(stale).toEqual([]);
  });

  it("catches a planted literal", () => {
    const planted = { "src/x.ts": `const u = "https://${SITE_HOST}/x";`, "src/y.ts": `const z = "${SITE_TIME_ZONE}";`, "src/site.ts": SITE_HOST };
    expect(findLiterals(planted, guardedValues(vars)).map((h) => h.file)).toEqual(["src/x.ts", "src/y.ts"]);
  });

  it("catches the brand and the theme colors, in any case, in a script or a page (SW-215)", () => {
    const planted = {
      "src/a.ts": `h1("${SITE_NAME}")`,
      "src/b.ts": `by ${PARENT_SITE_NAME}`,
      "src/c.css": `--bg: ${THEME_COLORS.light.toUpperCase()};`,
      "scripts/d.mjs": `const c = "${THEME_COLORS.dark}";`,
      "public/e.html": `<b style="color:${BRAND_COLORS.accent}">`,
      "src/site.ts": `${SITE_NAME} ${THEME_COLORS.light}`,
    };
    expect(findLiterals(planted, guardedValues(vars)).map((h) => h.file)).toEqual(["src/a.ts", "src/b.ts", "src/c.css", "scripts/d.mjs", "public/e.html"]);
  });

  it("scans the scripts and the tracked public/ sources too", () => {
    const files = Object.keys(readSrc());
    expect(files).toContain("scripts/build-shell.mjs");
    expect(files).toContain("public/signin.js");
    expect(files).not.toContain("public/index.html"); // built from src/shell/ by scripts/build-shell.mjs
  });
});
