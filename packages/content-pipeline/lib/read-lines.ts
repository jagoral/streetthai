import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";

/**
 * The lines of a text file, or of one packed with gzip. The file is opened only when the first line is
 * asked for, because a reader that waits loses the lines it has already read.
 */
export async function* readLines(file: string): AsyncGenerator<string> {
  const content = createReadStream(file);
  if (!file.endsWith(".gz")) {
    yield* createInterface({ input: content });
    return;
  }
  const unpacked = createGunzip();
  const unpacking = pipeline(content, unpacked);
  unpacking.catch(() => undefined);
  yield* createInterface({ input: unpacked });
  await unpacking;
}
