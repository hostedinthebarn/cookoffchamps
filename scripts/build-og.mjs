// Renders the landing pages' share images (SW-41) to PNG, from the SVGs build-help.mjs drew with
// src/landing/og.ts. Each PNG lands beside its page, e.g. public/welcome/og.png. Run by `npm run build`.
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const root = path.join(import.meta.dirname, "..");
const pub = path.join(root, "public");
const jobs = JSON.parse(fs.readFileSync(path.join(root, ".wrangler", "og-build.json"), "utf8"));
if (jobs.length === 0) throw new Error("no share images to draw: run build-help.mjs first");

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: "light" });
  for (const job of jobs) {
    const { out, svg } = job;
    const file = path.join(pub, out);
    if (!file.startsWith(pub + path.sep)) throw new Error(`share image outside public/: ${out}`);
    await page.setContent(`<!doctype html><html><body style="margin:0">${svg}</body></html>`, { waitUntil: "load" });
    // og.ts estimates glyph widths, but the real width depends on the fonts on this machine (DejaVu on
    // Linux, Helvetica on a Mac). Measure each line as rendered: shrink one that runs past the column,
    // and fail on one that would sit on the accent bar.
    const fitted = await page.$$eval(
      "svg text",
      (texts, { right, bottom }) =>
        texts.flatMap((t) => {
          const box = t.getBBox();
          if (box.y + box.height > bottom) throw new Error(`share image: "${t.textContent}" runs into the bar`);
          if (box.x + box.width <= right) return [];
          const size = Number(t.getAttribute("font-size"));
          const smaller = Math.floor((size * (right - box.x)) / box.width);
          t.setAttribute("font-size", String(smaller));
          return [`"${t.textContent}" ${size}px -> ${smaller}px`];
        }),
      { right: job.right, bottom: job.bottom },
    );
    for (const f of fitted) console.log(`share image ${out}: shrank ${f} to fit`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await page.locator("svg").screenshot({ path: file });
    console.log(`share image: ${out}`);
  }
} finally {
  await browser.close();
}
