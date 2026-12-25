/** One file of a pack: its type, and its text, or its bytes in Base64 when it is not text. */
export interface PackedFile {
  readonly type: string;
  readonly text?: string;
  readonly base64?: string;
}

/** A pack holds the files of many addresses. Each one is named by the key that Workbox stores it under. */
export interface Pack {
  readonly address: string;
  readonly keys: readonly string[];
}

export interface PackStore {
  readonly packs: readonly Pack[];
  readonly cache: Pick<Cache, "keys" | "put">;
  readonly origin: string;
  readonly fetch: (address: string, init: RequestInit) => Promise<Response>;
}

/**
 * Stores every file of this version, or rejects, so a version is complete or never starts. It loads only
 * what the phone lacks, so an install that lost the signal goes on where it stopped. A pack of which the
 * phone has half or more is not loaded again: its new files come one by one, which keeps an update small.
 */
export async function storePacks({ packs, cache, origin, fetch }: PackStore): Promise<void> {
  const stored = new Set((await cache.keys()).map(({ url }) => url));
  const put = (key: string, response: Response) => cache.put(new URL(key, origin).href, response);
  const storeFile = async (key: string) => put(key, whole(key, await fetch(`/${key}`, {})));
  const storePack = async (address: string, missing: readonly string[]) => {
    const response = whole(address, await fetch(address, { cache: "no-store" }));
    const files: Readonly<Record<string, PackedFile>> = await response.json();
    await Promise.all(
      missing.map((key) => {
        const file = files[key];
        if (file === undefined) throw new StoreError(address, `lacks ${key}`);
        return put(key, responseOf(file));
      }),
    );
  };
  const waiting = packs
    .flatMap(({ address, keys }) => {
      const missing = keys.filter((key) => !stored.has(new URL(key, origin).href));
      if (missing.length === 0) return [];
      return missing.length * 2 <= keys.length && missing.every(isNamedByContent)
        ? missing.map((key) => () => storeFile(key))
        : [() => storePack(address, missing)];
    })
    .values();
  const storeWaiting = async () => {
    for (const store of waiting) await store();
  };
  await Promise.all(Array.from({ length: atOnce }, storeWaiting));
}

/** Chromium gives an installing worker no more requests, and a cheap phone has room for this many packs. */
const atOnce = 3;

class StoreError extends Error {
  constructor(address: string, reason: string) {
    super(`${address} ${reason}`);
    this.name = "StoreError";
  }
}

/** The name of such a file has a hash, so its address never gives an older version of it. */
function isNamedByContent(key: string): boolean {
  return key.startsWith("assets/");
}

/** A server that no longer has a file may lead to a page instead. */
function whole(address: string, response: Response): Response {
  if (response.ok && !response.redirected) return response;
  throw new StoreError(address, `answered ${response.status}`);
}

function responseOf({ type, text, base64 }: PackedFile): Response {
  const body =
    base64 === undefined ? text : Uint8Array.from(atob(base64), (byte) => byte.charCodeAt(0));
  return new Response(body ?? "", { headers: { "content-type": type } });
}
