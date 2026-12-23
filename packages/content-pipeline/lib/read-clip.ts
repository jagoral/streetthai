import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** Thrown when a published clip cannot be downloaded. */
export class ClipDownloadError extends Error {
  constructor(url: string, status: number) {
    super(`${url} answered ${status}.`);
    this.name = "ClipDownloadError";
  }
}

/** Reads a published clip from its public URL, and a draft clip from `folder`. */
export function clipReader(
  folder: string,
  fetch: typeof globalThis.fetch,
): (url: string) => Promise<Uint8Array> {
  return async (url) => {
    if (!url.startsWith("https://")) return readFile(join(folder, url));
    const response = await fetch(url);
    if (!response.ok) throw new ClipDownloadError(url, response.status);
    return new Uint8Array(await response.arrayBuffer());
  };
}
