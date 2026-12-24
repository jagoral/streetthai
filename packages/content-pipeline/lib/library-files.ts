import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { formatLibraryTexts, parseLibraryTexts, type LibraryTexts } from "./parse/library-texts.ts";

/** Reads the checked texts of every Topic in `folder`. */
export async function readLibraryTexts(folder: string): Promise<LibraryTexts> {
  const texts = join(folder, "texts");
  if (!existsSync(texts)) return new Map();
  const files = (await readdir(texts)).filter((file) => file.endsWith(".json")).toSorted();
  const topics = await Promise.all(
    files.map(async (file) => parseLibraryTexts(await readFile(join(texts, file), "utf8"))),
  );
  return new Map(topics.flatMap((topic) => [...topic]));
}

/** Stores checked texts in the file of their Topic and leaves its other texts as they are. */
export async function storeLibraryTexts(
  folder: string,
  topic: string,
  accepted: LibraryTexts,
): Promise<void> {
  const file = join(folder, "texts", `${topic}.json`);
  const stored = existsSync(file) ? parseLibraryTexts(await readFile(file, "utf8")) : [];
  await mkdir(join(folder, "texts"), { recursive: true });
  await writeFile(file, formatLibraryTexts(new Map([...stored, ...accepted])));
}
