import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { textsFolder } from "./library.ts";
import { formatLibraryTexts, parseLibraryTexts, type LibraryTexts } from "./parse/library-texts.ts";

/**
 * Stores checked texts in the file of their Topic and leaves its other texts as they are. A text that
 * another file still has from before its phrase moved to this Topic leaves that file
 * last, so no text is lost when the command stops halfway.
 */
export async function storeLibraryTexts(
  root: string,
  topic: string,
  accepted: LibraryTexts,
): Promise<void> {
  const folder = join(root, textsFolder);
  const file = join(folder, `${topic}.json`);
  const stored = existsSync(file) ? parseLibraryTexts(await readFile(file, "utf8")) : [];
  await mkdir(folder, { recursive: true });
  await writeFile(file, formatLibraryTexts(new Map([...stored, ...accepted])));
  for (const name of await readdir(folder)) {
    if (!name.endsWith(".json") || name === `${topic}.json`) continue;
    const other = join(folder, name);
    const texts = parseLibraryTexts(await readFile(other, "utf8"));
    const kept = new Map([...texts].filter(([id]) => !accepted.has(id)));
    if (kept.size < texts.size) await writeFile(other, formatLibraryTexts(kept));
  }
}
