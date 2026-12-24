import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Align } from "./adapters.ts";
import { parseAlignment } from "./parse/elevenlabs-responses.ts";

/**
 * Keeps every alignment in `folder`, so a rerun never pays for the same clip and text again. Two clips
 * that ask for the same one at once share the answer, so neither reads a file the other still writes.
 */
export function createDraftAligner(folder: string, align: Align): Align {
  const underWay = new Map<string, ReturnType<Align>>();

  async function readOrBuy(file: string, thai: string, mp3: Uint8Array): ReturnType<Align> {
    if (existsSync(file)) return parseAlignment(JSON.parse(await readFile(file, "utf8")));
    const characters = await align(thai, mp3);
    await mkdir(folder, { recursive: true });
    await writeFile(file, `${JSON.stringify({ thai, characters })}\n`);
    return characters;
  }

  return (thai, mp3) => {
    const name = createHash("sha256").update(mp3).update(thai).digest("hex").slice(0, 16);
    const file = join(folder, `${name}.json`);
    const asked = underWay.get(file) ?? readOrBuy(file, thai, mp3);
    underWay.set(file, asked);
    return asked.finally(() => underWay.delete(file));
  };
}
