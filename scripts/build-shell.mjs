// Writes the app shell's static files into public/ from the templates in src/shell/ (SW-215), so the brand
// name, parent brand and colors are typed once, in src/site.ts. Run first by `npm run build`, and before the
// tests by `pretest` and `precoverage` (the worker tests serve public/ and CI runs them before the build).
//   the four files named in SHELL_FILES (src/shell.ts)
import fs from "node:fs";
import path from "node:path";
import { loadSource } from "./site-config.mjs";

const root = path.join(import.meta.dirname, "..");
const { SHELL_FILES, fillTemplate } = await loadSource("src/shell.ts", "shell-build");
const from = path.join(root, "src", "shell");
const to = path.join(root, "public");
for (const file of SHELL_FILES) {
  fs.writeFileSync(path.join(to, file), fillTemplate(file, fs.readFileSync(path.join(from, file), "utf8")));
}
console.log(`app shell written: ${SHELL_FILES.join(", ")}`);
