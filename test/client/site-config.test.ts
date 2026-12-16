import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { CONTACT_EMAIL, ORIGIN, PARENT_SITE_HOST, PARENT_SITE_URL, PRIVACY_EMAIL, SITE_HOST, SITE_TIME_ZONE } from "../../src/site";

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
    return /\.(ts|js|mjs|css|html|json|svg|txt)$/.test(e.name) ? [p] : [];
  });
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
  };
}

/** Every (file, value) where a guarded value appears as a literal outside the config module. */
export function findLiterals(files: Record<string, string>, values: Record<string, string>): { file: string; value: string }[] {
  const hits: { file: string; value: string }[] = [];
  for (const [file, text] of Object.entries(files)) {
    if (file === CONFIG_MODULE) continue;
    for (const value of Object.values(values)) if (text.includes(value)) hits.push({ file, value });
  }
  return hits;
}

function readSrc(): Record<string, string> {
  return Object.fromEntries(sourceFiles(SRC).map((p) => [relative(ROOT, p), readFileSync(p, "utf8")]));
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
    const stale = KNOWN.filter((k) => !files[k.file]?.includes(k.value));
    expect(stale).toEqual([]);
  });

  it("catches a planted literal", () => {
    const planted = { "src/x.ts": `const u = "https://${SITE_HOST}/x";`, "src/y.ts": `const z = "${SITE_TIME_ZONE}";`, "src/site.ts": SITE_HOST };
    expect(findLiterals(planted, guardedValues(vars)).map((h) => h.file)).toEqual(["src/x.ts", "src/y.ts"]);
  });
});
