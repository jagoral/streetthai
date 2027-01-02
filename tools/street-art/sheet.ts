import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { allDrawings, type Drawing } from "./drawings.ts";
import { appFiles } from "./export.ts";

const words = process.argv.slice(2);
const all = await allDrawings();
const files = await appFiles(all);
const drawings = all.filter(
  ({ file }) => words.length === 0 || words.some((word) => file.includes(word)),
);

const sheet = `<!doctype html><meta charset="utf-8"><title>Street pictures</title><style>
${files.get("themes.css")}
body { margin: 0; font: 400 16px/1.4 "Schibsted Grotesk", sans-serif; }
section { display: flex; flex-wrap: wrap; align-items: end; gap: 16px; padding: 24px; }
.light { background: #f9f7f7; color: #112d4e; }
.dark { background: #060607; color: #f1f1f3; }
figure { margin: 0; }
figcaption { font-size: 12px; }
svg { display: block; }
div { display: grid; }
div > svg { grid-area: 1 / 1; }
</style>${["light", "dark"].map((theme) => `<section class="${theme}">${drawings.map(figure).join("")}</section>`).join("")}`;

const target = join(import.meta.dirname, "sheet.html");
writeFileSync(target, sheet);
console.log(`${drawings.length} drawings in ${target}`);

function figure({ file, over, size }: Drawing): string {
  const shown = over === undefined ? [file] : [over, file];
  const inPage = shown.map((name) => drawn(name, size)).join("");
  return `<figure><div>${inPage}</div><figcaption>${file}</figcaption></figure>`;
}

function drawn(file: string, { width, height }: Drawing["size"]): string | undefined {
  return files
    .get(`${file}.svg`)
    ?.replace("<svg ", `<svg width="${width}" height="${height}" `)
    .replace("<symbol ", "<svg ")
    .replace("</symbol>", "</svg>");
}
