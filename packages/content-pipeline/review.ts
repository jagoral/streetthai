import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { nativePage, ownerPage, readLibrary, repoRoot, workingCopy } from "./index.ts";
import { renderNativePage, renderReviewPage } from "./page.ts";

const { values: options } = parseArgs({ options: { native: { type: "boolean", default: false } } });
const library = await readLibrary(workingCopy(repoRoot));
const [name, html, topics] = options.native
  ? await nativeFile()
  : (["owner", renderReviewPage(ownerPage(library)), ownerPage(library).topics] as const);
const file = join(repoRoot, `.content-drafts/review/${name}.html`);
await mkdir(dirname(file), { recursive: true });
await writeFile(file, html);
const count = topics.reduce((total, { items }) => total + items.length, 0);
console.log(`${count} items to read: ${file}`);

async function nativeFile() {
  const page = nativePage(library);
  return ["thai-review", renderNativePage(page, await fontCss()), page.topics] as const;
}

/** The fonts of the app, inside the page, because the computer of the native speaker may lack them. */
async function fontCss(): Promise<string> {
  const web = createRequire(join(repoRoot, "apps/web/package.json"));
  const latin = web.resolve("@fontsource/noto-sans/files/noto-sans-latin-600-normal.woff2");
  const own = join(repoRoot, "apps/web/src/fonts");
  const looped = "@fontsource/noto-sans-thai-looped/files/noto-sans-thai-looped-thai";
  const faces = [
    ["Noto Sans", 600, latin, "U+0000-00FF,U+2000-206F"],
    [
      "Noto Sans",
      600,
      join(own, "noto-sans-caron-letters-600-normal.woff2"),
      "U+011B,U+01CE,U+01D0,U+01D2,U+01D4",
    ],
    [
      "Noto Sans",
      600,
      join(own, "noto-sans-sound-spelling-600-normal.woff2"),
      "U+0254,U+0259,U+025B,U+0289,U+0300-0302,U+030C",
    ],
    [
      "Noto Sans Thai Looped",
      400,
      web.resolve(`${looped}-400-normal.woff2`),
      "U+0E01-0E5B,U+200C-200D,U+25CC",
    ],
    [
      "Noto Sans Thai Looped",
      500,
      web.resolve(`${looped}-500-normal.woff2`),
      "U+0E01-0E5B,U+200C-200D,U+25CC",
    ],
  ] as const;
  const rules = faces.map(async ([family, weight, path, range]) => {
    const data = await readFile(path, "base64");
    return `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${data}) format("woff2");unicode-range:${range}}`;
  });
  return (await Promise.all(rules)).join("");
}
