import { escapeHtml, ORIGIN } from "../help/render";
import { PARENT_SITE_NAME, PARENT_SITE_URL, SITE_NAME, THEME_COLORS } from "../site";
import type { LandingContent } from "./content";

// The sales landing page (SW-41) is plain HTML written at build time, like the help and story pages, so
// search engines and link previews can read it. Everything from content.ts is escaped. The site's
// address comes from ORIGIN, never from a literal here (tests guard it).

/** The share image, 1200x630, rendered from scripts/og-landing.svg with `rsvg-convert -w 1200 -h 630`. */
export const OG_IMAGE = "/og-landing.png";

/** Every "<" is written as \u003c, so no text can close the script element or open a comment. */
function ld(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** schema.org SoftwareApplication and FAQPage, from the same words as the page. No price, rating or count is claimed. */
export function landingJsonLd(content: LandingContent): string {
  const url = `${ORIGIN}${content.path}`;
  return ld([
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      description: content.description,
      url,
      inLanguage: content.lang,
      applicationCategory: content.category,
      operatingSystem: "Any (web browser)",
      image: `${ORIGIN}${OG_IMAGE}`,
      publisher: { "@type": "Organization", name: PARENT_SITE_NAME, url: PARENT_SITE_URL },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      inLanguage: content.lang,
      mainEntity: content.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ]);
}

function videoBlock(content: LandingContent): string {
  const v = content.video;
  if (!v) return "";
  return `      <section class="landing-video" aria-label="${escapeHtml(v.title)}">
        <video controls preload="none" playsinline${v.poster ? ` poster="${escapeHtml(v.poster)}"` : ""} src="${escapeHtml(v.src)}"></video>
      </section>
`;
}

export function landingPage(content: LandingContent, versions: LandingContent[] = [content]): string {
  const url = `${ORIGIN}${content.path}`;
  const image = `${ORIGIN}${OG_IMAGE}`;
  const title = `${content.title} · ${SITE_NAME}`;
  const alternates = versions
    .map((v) => `    <link rel="alternate" hreflang="${escapeHtml(v.lang)}" href="${ORIGIN}${escapeHtml(v.path)}" />`)
    .concat(`    <link rel="alternate" hreflang="x-default" href="${ORIGIN}${escapeHtml(versions[0]!.path)}" />`)
    .join("\n");
  const switches = versions
    .filter((v) => v.lang !== content.lang)
    .map((v) => `<a class="lang" href="${escapeHtml(v.path)}" lang="${escapeHtml(v.lang)}" hreflang="${escapeHtml(v.lang)}">${escapeHtml(v.langName)}</a>`)
    .join(" ");
  return `<!doctype html>
<html lang="${escapeHtml(content.lang)}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(content.description)}" />
    <link rel="canonical" href="${escapeHtml(url)}" />
${alternates}
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />
    <meta property="og:locale" content="${content.lang === "es" ? "es_US" : "en_US"}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(content.description)}" />
    <meta property="og:url" content="${escapeHtml(url)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(content.description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />
    <meta name="theme-color" content="${THEME_COLORS.light}" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="${THEME_COLORS.dark}" media="(prefers-color-scheme: dark)" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="stylesheet" href="/app.css" />
    <script type="application/ld+json">${landingJsonLd(content)}</script>
  </head>
  <body class="help landing-page">
    <header class="masthead">
      <a class="brand" href="${escapeHtml(content.appHref)}"><img src="/favicon.svg" alt="" width="34" height="34" />${escapeHtml(SITE_NAME)}</a>
      ${switches}
    </header>
    <main>
      <section class="landing-hero">
        <h1>${escapeHtml(content.headline)}</h1>
        <p class="lede">${escapeHtml(content.lede)}</p>
        <p class="muted">${escapeHtml(content.costLine)}</p>
        <p class="hero-actions">
          <a class="button" href="${escapeHtml(content.startHref)}">${escapeHtml(content.startText)}</a>
          <a class="button secondary" href="${escapeHtml(content.voteHref)}">${escapeHtml(content.voteText)}</a>
        </p>
      </section>
${videoBlock(content)}      <section aria-labelledby="steps-title">
        <h2 id="steps-title">${escapeHtml(content.stepsTitle)}</h2>
        <ol class="landing-steps">
${content.steps.map((s) => `          <li><strong>${escapeHtml(s.title)}.</strong> ${escapeHtml(s.body)}</li>`).join("\n")}
        </ol>
      </section>
      <section aria-labelledby="who-title">
        <h2 id="who-title">${escapeHtml(content.whoTitle)}</h2>
${content.who.map((w) => `        <div class="card"><h3>${escapeHtml(w.title)}</h3><p>${escapeHtml(w.body)}</p></div>`).join("\n")}
        <p class="muted">${escapeHtml(content.paidLine)}</p>
      </section>
      <section aria-labelledby="faq-title">
        <h2 id="faq-title">${escapeHtml(content.faqTitle)}</h2>
${content.faqs.map((f) => `        <details class="faq card"><summary><h3>${escapeHtml(f.q)}</h3></summary><p>${escapeHtml(f.a)}</p></details>`).join("\n")}
        <p><a href="${escapeHtml(content.helpHref)}">${escapeHtml(content.helpLink)}</a></p>
      </section>
      <section class="card guide-cta" aria-labelledby="closing-title">
        <h2 id="closing-title">${escapeHtml(content.closingTitle)}</h2>
        <p>${escapeHtml(content.closingBody)}</p>
        <p><a class="button" href="${escapeHtml(content.startHref)}">${escapeHtml(content.startText)}</a></p>
      </section>
    </main>
    <footer class="site-footer">
      <a href="${escapeHtml(content.printablesHref)}">${escapeHtml(content.printablesLink)}</a> · <a href="${escapeHtml(content.helpHref)}">${escapeHtml(content.helpLink)}</a> · <a href="${escapeHtml(content.privacyHref)}">${escapeHtml(content.privacyLink)}</a> · ${escapeHtml(content.partOf)} <a href="${escapeHtml(PARENT_SITE_URL)}">${escapeHtml(PARENT_SITE_NAME)}</a>
    </footer>
  </body>
</html>
`;
}

/** Every language's landing page, for the sitemap. */
export function landingPaths(versions: LandingContent[]): string[] {
  return versions.map((v) => v.path);
}
