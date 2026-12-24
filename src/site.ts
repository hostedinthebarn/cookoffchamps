// The one place the site's own values live in code (SW-158; Gary, 2026-11-28: "we NEVER want to
// hard code things like that"). Every page, email and date check reads them from here, and
// test/client/site-config.test.ts fails if one of them appears as a literal anywhere else in src/.
//
// The Worker's deployment values (APP_ORIGIN, EMAIL_FROM) stay in wrangler.jsonc, because the
// Worker reads them from its env; the build, which has no env, reads these. The same test
// checks that the two agree, so they can't drift.

/** The public origin, with no trailing slash. */
export const ORIGIN = "https://cookoffchamps.com";

/** The bare host, derived from the origin: for copy such as "go to {host}" and email addresses. */
export const SITE_HOST = new URL(ORIGIN).host;

/** The parent brand's site, linked from every public page footer. */
export const PARENT_SITE_URL = "https://hostedinthebarn.com";
export const PARENT_SITE_HOST = new URL(PARENT_SITE_URL).host;

/** Where privacy questions go (the privacy page and the help answers). */
export const PRIVACY_EMAIL = `privacy@${SITE_HOST}`;

/** The builder's mailbox, named on the privacy page. */
export const CONTACT_EMAIL = `gary@${SITE_HOST}`;

/** The zone the publish-date gate counts days in (SW-124). */
export const SITE_TIME_ZONE = "America/Chicago";

/** The product's name: page titles, the header brand, Open Graph and JSON-LD (Gary, 2026-12-22: "NEVER
 * hard code anything that could be a variable"). */
export const SITE_NAME = "Cookoff Champs";

/** The short name under the home-screen icon (site.webmanifest short_name). */
export const SITE_SHORT_NAME = "Cookoff";

/** The parent brand's name, beside PARENT_SITE_URL in footers and as the JSON-LD publisher. */
export const PARENT_SITE_NAME = "Hosted in the Barn";

/** The browser chrome color for each scheme (the page background in public/app.css). */
export const THEME_COLORS = { light: "#fffaf3", dark: "#1a1310" } as const;

/** The brand's text and accent colors (public/app.css --ink, --muted, --accent), for images drawn in code,
 * such as the share image. The build writes them into app.css, the page shell, the manifest and the icon
 * (src/shell.ts, scripts/build-shell.mjs), so this is the only place they are typed (SW-215). */
export const BRAND_COLORS = { ink: "#2b1d14", muted: "#6b5544", accent: "#c2410c" } as const;

/** The icon files the pages link to, as site paths. The build writes the files themselves: favicon.svg from
 * src/shell/favicon.svg, and the PNGs with scripts/make-icons.mjs. */
export const FAVICON_SVG = "/favicon.svg";
export const FAVICON_PNG = "/favicon-32.png";
