// The landing page's share image (SW-41), drawn from the same words as the page, one per language.
// scripts/build-og.mjs renders it to PNG at build time, so it can't drift from the copy.
// Words come from content.ts and every color and name from src/site.ts (Gary, 2026-12-22:
// "NEVER hard code anything that could be a variable").
import { escapeHtml } from "../help/render";
import { BRAND_COLORS, SITE_NAME, THEME_COLORS } from "../site";
import type { LandingContent } from "./content";

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

const BAR = 30; // the accent bar along the bottom
const ICON = { x: 40, y: 130, size: 384 };
const TEXT_X = 440;
/** The text column's right edge. scripts/build-og.mjs measures every rendered line against it. */
export const OG_TEXT_RIGHT = 1160;
/** The top of the accent bar: no text may reach below it. */
export const OG_TEXT_BOTTOM = 630 - 30;
const TEXT_RIGHT = OG_TEXT_RIGHT;
const HEADLINE_SIZES = [54, 46, 40];
const TAGLINE_SIZE = 27;
const FOOT_SIZES = [30, 27, 24];
const FONT = `"DejaVu Sans","Helvetica Neue",Arial,sans-serif`;

/** Greedy word wrap at most maxChars a line (a single longer word gets its own line). */
export function wrap(text: string, maxChars: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line && `${line} ${word}`.length > maxChars) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

/** About how many characters fit across the text column at a font size (average glyph width in em). */
function charsAt(size: number, bold: boolean): number {
  return Math.floor((TEXT_RIGHT - TEXT_X) / (size * (bold ? 0.6 : 0.52)));
}

/** The footer's size: the largest that fits the column (bold glyphs average about 0.5 em here), else the smallest. */
export function footSize(foot: string): number {
  return FOOT_SIZES.find((size) => foot.length * size * 0.5 <= TEXT_RIGHT - TEXT_X) ?? FOOT_SIZES[FOOT_SIZES.length - 1]!;
}

/** The headline at the largest size that fits in 3 lines. A headline too long for 3 lines at the smallest size fails the build. */
export function headlineLines(headline: string): { size: number; lines: string[] } {
  for (const size of HEADLINE_SIZES) {
    const lines = wrap(headline, charsAt(size, true));
    if (lines.length <= 3) return { size, lines };
  }
  const size = HEADLINE_SIZES[HEADLINE_SIZES.length - 1]!;
  throw new Error(`share image: the headline needs ${wrap(headline, charsAt(size, true)).length} lines at ${size}px; shorten it to fit 3`);
}

/** The 1200x630 share image as SVG. iconHref is the brand icon (favicon.svg, as a data URI at build time). */
export function ogImageSvg(content: LandingContent, iconHref: string): string {
  const head = headlineLines(content.headline);
  const headStep = Math.round(head.size * 1.39);
  const tag = wrap(content.ogTagline, charsAt(TAGLINE_SIZE, false));
  const tagStep = Math.round(TAGLINE_SIZE * 1.35);
  const gapToTag = 64;
  const gapToFoot = 58;
  // The text block's height from the first baseline to the last, centred in the space above the bar.
  const block = (head.lines.length - 1) * headStep + gapToTag + (tag.length - 1) * tagStep + gapToFoot;
  let y = Math.round((OG_HEIGHT - BAR - block) / 2 + head.size / 3);
  const text: string[] = [];
  const line = (s: string, size: number, color: string, bold: boolean) =>
    text.push(`<text x="${TEXT_X}" y="${y}" font-size="${size}"${bold ? ` font-weight="700"` : ""} fill="${color}">${escapeHtml(s)}</text>`);
  head.lines.forEach((s, i) => {
    if (i) y += headStep;
    line(s, head.size, BRAND_COLORS.ink, true);
  });
  y += gapToTag;
  tag.forEach((s, i) => {
    if (i) y += tagStep;
    line(s, TAGLINE_SIZE, BRAND_COLORS.muted, false);
  });
  y += gapToFoot;
  const foot = `${SITE_NAME} · ${content.ogFoot}`;
  line(foot, footSize(foot), BRAND_COLORS.accent, true);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}" lang="${escapeHtml(content.lang)}">`,
    `<title>${escapeHtml(`${SITE_NAME}: ${content.headline}`)}</title>`,
    `<style>text{font-family:${FONT}}</style>`,
    `<rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="${THEME_COLORS.light}"/>`,
    `<rect x="0" y="${OG_HEIGHT - BAR}" width="${OG_WIDTH}" height="${BAR}" fill="${BRAND_COLORS.accent}"/>`,
    `<image href="${escapeHtml(iconHref)}" x="${ICON.x}" y="${ICON.y}" width="${ICON.size}" height="${ICON.size}"/>`,
    ...text,
    `</svg>`,
  ].join("\n");
}
