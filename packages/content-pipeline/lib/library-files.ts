import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { textsFolder } from "./library.ts";
import { formatLibraryTexts, parseLibraryTexts, type LibraryTexts } from "./parse/library-texts.ts";

/** Stores checked texts in the file of their Topic and leaves its other texts as they are. */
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
}
