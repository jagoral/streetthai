import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Align } from "./adapters.ts";
import { parseAlignment } from "./parse/elevenlabs-responses.ts";

/** Keeps every alignment in `folder`, so a rerun never pays for the same clip and text again. */
export function createDraftAligner(folder: string, align: Align): Align {
  return async (thai, mp3) => {
    const name = createHash("sha256").update(mp3).update(thai).digest("hex").slice(0, 16);
    const file = join(folder, `${name}.json`);
    if (existsSync(file)) return parseAlignment(JSON.parse(await readFile(file, "utf8")));
    const characters = await align(thai, mp3);
    await mkdir(folder, { recursive: true });
    await writeFile(file, `${JSON.stringify({ thai, characters })}\n`);
    return characters;
  };
}
