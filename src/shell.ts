// The static files the app shell is built from (SW-215): public/app.css, index.html, site.webmanifest and
// favicon.svg are written at build time from the templates in src/shell/, so the brand name, parent brand,
// origin and colors are typed once, in src/site.ts. A template names a value as {{NAME}}.
import { FAVICON_PNG, FAVICON_SVG, ORIGIN, PARENT_SITE_NAME, PARENT_SITE_URL, BRAND_COLORS, SITE_NAME, SITE_SHORT_NAME, THEME_COLORS } from "./site";

/** The template files, from src/shell/ to public/. */
export const SHELL_FILES = ["app.css", "index.html", "site.webmanifest", "favicon.svg"] as const;

/** Every value a template may name. */
export function shellValues(): Record<string, string> {
  return {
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
  };
}

const ESCAPERS: Record<string, (s: string) => string> = {
  ".css": (s) => s,
  ".html": (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
  ".svg": (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"),
  ".webmanifest": (s) => JSON.stringify(s).slice(1, -1),
};

/** Fills the {{NAME}} placeholders of one template, escaping each value for the file's type. A placeholder with no value is an error, so a typo can't ship. */
export function fillTemplate(file: string, text: string, values: Record<string, string> = shellValues()): string {
  const escape = ESCAPERS[file.slice(file.lastIndexOf("."))];
  if (!escape) throw new Error(`no template type for ${file}`);
  return text.replace(/\{\{([A-Z_]+)\}\}/g, (_, name: string) => {
    const value = values[name];
    if (value === undefined) throw new Error(`${file}: no value for {{${name}}}`);
    return escape(value);
  });
}
