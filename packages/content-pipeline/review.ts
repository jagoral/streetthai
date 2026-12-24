import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { nativePage, ownerPage, readLibrary, repoRoot, workingCopy } from "./index.ts";
import { renderReviewPage } from "./page.ts";

const { values: options } = parseArgs({ options: { native: { type: "boolean", default: false } } });
const library = await readLibrary(workingCopy(repoRoot));
const page = options.native ? nativePage(library) : ownerPage(library);
const file = join(repoRoot, `.content-drafts/review/${page.reader}.html`);
await mkdir(dirname(file), { recursive: true });
await writeFile(file, renderReviewPage(page));
const count = page.topics.reduce((total, { items }) => total + items.length, 0);
console.log(`${count} items to read: ${file}`);
