// Loads src/site.ts for the build scripts, which are plain Node (SW-215): esbuild bundles it to
// .wrangler/ and the script imports the result, so the values are typed once, in src/site.ts.
import { build } from "esbuild";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.join(import.meta.dirname, "..");

/** Bundles one src/ module and returns its exports. */
export async function loadSource(entry, name) {
  const outfile = path.join(root, ".wrangler", `${name}.mjs`);
  await build({ entryPoints: [path.join(root, entry)], bundle: true, format: "esm", platform: "node", outfile, logLevel: "warning" });
  return import(`${pathToFileURL(outfile).href}?t=${Date.now()}`);
}

export const loadSite = () => loadSource("src/site.ts", "site-config");
