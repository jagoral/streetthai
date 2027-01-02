/** The only address whose recordings stay on the device. */
export const soundAddress = "https://audio.streetthai.app";

/** Loads whole Audio Clips, and may keep them on the device for a time without a signal. */
export interface KeptClips {
  /** The clip from the device, or else from the network. Rejects when neither has it. */
  load(url: string, options?: RequestInit): Promise<Blob>;
  /** The clip if it is on the device. It asks no network, waits a moment at most and never rejects. */
  find(url: string): Promise<Blob | undefined>;
  /** Deletes a clip that does not play. */
  forget(url: string): Promise<void>;
  /** The addresses of all clips that are on the device. It never rejects. */
  addresses(): Promise<ReadonlySet<string>>;
  /**
   * These clips go last when the device needs room, also those that come later, because somebody will hear them without
   * a signal. Another list takes the place of this one. It never rejects.
   */
  need(urls: readonly string[]): Promise<void>;
}

export interface KeptClipsOptions {
  /** Only clips from this address stay. */
  readonly address: string;
  /** The most that all clips together take, in bytes. */
  readonly limit: number;
  /** Settles when the device had long enough to answer, and the network is asked. */
  readonly patience: () => Promise<void>;
  /** How many bytes the browser still has for the whole app. */
  readonly freeSpace: () => Promise<number>;
  readonly fetch?: (url: string, options?: RequestInit) => Promise<Response>;
  readonly databaseName?: string;
}

/** Keeps nothing: every clip comes from the network. */
export const networkClips: KeptClips = {
  load: async (url, options) => (await fetchClip(url, options, fetch)).blob(),
  find: async () => undefined,
  forget: async () => {},
  addresses: async () => new Set(),
  need: async () => {},
};

/**
 * Keeps every clip that the app loads from `address`, in a database of its own. What was not used for the
 * longest time goes first when `limit` is reached, and what is needed last. The database holds no times, only the order. When the
 * browser is short of space, all clips go, so that the app itself, the saves and the Pass can stay. Whatever
 * the database does, a clip still loads from the network, and nobody waits until it is written.
 */
export function createKeptClips({
  address,
  limit,
  patience,
  freeSpace,
  fetch: ask = (url, options) => fetch(url, options),
  databaseName = "streetthai-clips",
}: KeptClipsOptions): KeptClips {
  let opening: Promise<IDBDatabase> | undefined;
  let needed: ReadonlySet<string> | undefined;

  function open(): Promise<IDBDatabase> {
    opening ??= openDatabase(databaseName, () => (opening = undefined));
    return opening;
  }

  async function look(url: string): Promise<Blob | undefined> {
    try {
      const sounds = (await open()).transaction("sounds").objectStore("sounds");
      const bytes = await answerOf<ArrayBuffer | undefined>(sounds.get(keyOf(url)));
      return bytes instanceof ArrayBuffer ? new Blob([bytes], { type: "audio/mpeg" }) : undefined;
    } catch {
      return undefined;
    }
  }

  /** Makes a clip the last one to go. With `bytes` it is stored first, and the oldest make room for it. */
  async function use(clipUrl: string, bytes?: ArrayBuffer): Promise<void> {
    const url = keyOf(clipUrl);
    const change = (await open()).transaction(["sounds", "files"], "readwrite");
    const done = endOf(change);
    const sounds = change.objectStore("sounds");
    const files = change.objectStore("files");
    const reading = files.index("turn").openCursor();
    const others: KeptFile[] = [];
    let known: KeptFile | undefined;
    reading.addEventListener("success", () => {
      const cursor = reading.result;
      if (cursor !== null) {
        const file: KeptFile = cursor.value;
        if (file.url === url) known = file;
        else others.push(file);
        cursor.continue();
        return;
      }
      const size = bytes?.byteLength ?? known?.size;
      if (size === undefined) return;
      let all = others.reduce((sum, other) => sum + other.size, size);
      const isNeeded = needed?.has(url) ?? known?.isNeeded ?? false;
      for (const oldest of others.toSorted(neededLast)) {
        if (all <= limit) break;
        all -= oldest.size;
        sounds.delete(oldest.url);
        files.delete(oldest.url);
      }
      if (bytes !== undefined) sounds.put(bytes, url);
      const turn = Math.max(0, ...others.map((other) => other.turn)) + 1;
      files.put({ url, size, turn, ...(isNeeded && { isNeeded }) });
    });
    await done;
  }

  async function clear(): Promise<void> {
    const change = (await open()).transaction(["sounds", "files"], "readwrite");
    const done = endOf(change);
    change.objectStore("sounds").clear();
    change.objectStore("files").clear();
    await done;
  }

  async function keep(url: string, clip: Blob): Promise<void> {
    try {
      if ((await freeSpace()) < spaceForTheApp) await clear();
      else await use(url, await clip.arrayBuffer());
    } catch (error) {
      if (isFull(error)) await clear().catch(() => {});
    }
  }

  async function find(url: string): Promise<Blob | undefined> {
    return (await Promise.race([look(url), patience()])) ?? undefined;
  }

  return {
    async load(url, options) {
      const isOurs = new URL(url, address).origin === address;
      const kept = isOurs ? await find(url) : undefined;
      if (kept !== undefined) {
        void use(url).catch(() => {});
        return kept;
      }
      const response = await fetchClip(url, options, ask);
      const clip = await response.blob();
      if (isOurs && isWhole(response, clip)) void keep(url, clip);
      return clip;
    },
    find,
    async forget(url) {
      try {
        const change = (await open()).transaction(["sounds", "files"], "readwrite");
        const done = endOf(change);
        change.objectStore("sounds").delete(keyOf(url));
        change.objectStore("files").delete(keyOf(url));
        await done;
      } catch {
        return;
      }
    },
    async addresses() {
      try {
        const files = (await open()).transaction("files").objectStore("files");
        const urls = await answerOf(files.getAllKeys());
        return new Set(urls.filter((url) => typeof url === "string"));
      } catch {
        return new Set();
      }
    },
    async need(urls) {
      const now = new Set(urls.map(keyOf));
      needed = now;
      try {
        const change = (await open()).transaction("files", "readwrite");
        const done = endOf(change);
        const reading = change.objectStore("files").openCursor();
        reading.addEventListener("success", () => {
          const cursor = reading.result;
          if (cursor === null) return;
          const { isNeeded = false, ...file }: KeptFile = cursor.value;
          const isNow = now.has(file.url);
          if (isNow !== isNeeded) cursor.update({ ...file, ...(isNow && { isNeeded: true }) });
          cursor.continue();
        });
        await done;
      } catch {
        return;
      }
    },
  };
}

/** Loads a clip from the network. */
export async function fetchClip(
  url: string,
  options: RequestInit | undefined,
  ask: (url: string, options?: RequestInit) => Promise<Response>,
): Promise<Response> {
  const response = await ask(url, options);
  if (!response.ok) throw new ClipLoadError(url, response.status);
  return response;
}

/** With less free space than this, in bytes, the clips leave it to the rest of the app. */
const spaceForTheApp = 100_000_000;

/** What the browser has left for the app. A browser that does not say has enough. */
export async function browserFreeSpace(): Promise<number> {
  const { quota = Infinity, usage = 0 } = (await navigator.storage?.estimate?.()) ?? {};
  return quota - usage;
}

/** One recording is kept once: what stands after `#`, such as a part that must not sound, is not its address. */
function keyOf(url: string): string {
  return url.replace(/#.*$/u, "");
}

interface KeptFile {
  readonly url: string;
  readonly size: number;
  /** The place in the order of use. The smallest goes first. */
  readonly turn: number;
  readonly isNeeded?: boolean;
}

function neededLast(one: KeptFile, other: KeptFile): number {
  return Number(one.isNeeded ?? false) - Number(other.isNeeded ?? false);
}

class ClipLoadError extends Error {
  constructor(url: string, status: number) {
    super(`The clip ${url} answered ${status}.`);
    this.name = "ClipLoadError";
  }
}

function isFull(error: unknown): boolean {
  const cause = error instanceof KeptClipsError ? error.cause : error;
  return cause instanceof DOMException && cause.name === "QuotaExceededError";
}

/** A part of a clip, an empty one and a page that says something else never stay on the device. */
function isWhole({ status, headers }: Response, clip: Blob): boolean {
  const length = headers.get("content-length");
  return (
    status === 200 &&
    clip.size > 0 &&
    headers.get("content-type")?.startsWith("audio/") === true &&
    (length === null || Number(length) === clip.size)
  );
}

class KeptClipsError extends Error {
  constructor(cause: DOMException | null) {
    super("The database of the clips failed.", { cause });
    this.name = "KeptClipsError";
  }
}

async function openDatabase(name: string, onClose: () => void): Promise<IDBDatabase> {
  const opening = indexedDB.open(name, 1);
  opening.addEventListener("upgradeneeded", () => {
    opening.result.createObjectStore("sounds");
    opening.result.createObjectStore("files", { keyPath: "url" }).createIndex("turn", "turn");
  });
  const database = await answerOf(opening);
  database.addEventListener("close", onClose);
  database.addEventListener("versionchange", () => {
    database.close();
    onClose();
  });
  return database;
}

function answerOf<Value>(asking: IDBRequest<Value>): Promise<Value> {
  return new Promise((resolve, reject) => {
    asking.addEventListener("success", () => resolve(asking.result));
    asking.addEventListener("error", () => reject(new KeptClipsError(asking.error)));
  });
}

function endOf(change: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    change.addEventListener("complete", () => resolve());
    change.addEventListener("abort", () => reject(new KeptClipsError(change.error)));
  });
}
