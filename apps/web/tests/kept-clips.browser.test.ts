import { createClipsAhead } from "../src/audio/clips-ahead.ts";
import { afterEach, expect, test } from "vitest";
import { createKeptClips, type KeptClipsOptions } from "../src/audio/kept-clips.ts";

const address = "https://sound.example";
const names = new Set<string>();

afterEach(async () => {
  for (const name of names) {
    await new Promise((resolve) => {
      const deleting = indexedDB.deleteDatabase(name);
      deleting.addEventListener("success", resolve);
    });
  }
  names.clear();
});

test("a clip that loaded once is there without a network, also after the app was closed", async () => {
  const online = open("reload");
  expect(await bytesOf(await online.clips.load(urlOf("hello")))).toEqual([1, 1, 1, 1]);
  await stored(online, "hello");
  const flight = open("reload", { fetch: noNetwork });
  expect(await bytesOf(await flight.clips.load(urlOf("hello")))).toEqual([1, 1, 1, 1]);
  await expect(flight.clips.load(urlOf("thanks"))).rejects.toThrow("no network");
  expect(online.asked).toEqual([urlOf("hello")]);
});

test("a new recording has its own address, so the old one never plays for it", async () => {
  const app = open("new-recording", { fetch: answerWith((url) => [url.includes("new") ? 2 : 1]) });
  await app.clips.load(urlOf("hello-old"));
  await stored(app, "hello-old");
  expect(await bytesOf(await app.clips.load(urlOf("hello-new")))).toEqual([2]);
});

test("at the limit the clip that was not used for the longest time goes first", async () => {
  const app = open("limit", { limit: 12 });
  for (const name of ["one", "two", "three"]) {
    await app.clips.load(urlOf(name));
    await stored(app, name);
  }
  await app.clips.load(urlOf("one"));
  await app.clips.load(urlOf("four"));
  await stored(app, "four");
  expect(await keptNames("limit")).toEqual(["three", "one", "four"]);
  expect(await app.clips.find(urlOf("two"))).toBeUndefined();
});

test("the clips of the next talk go last, also those that came before somebody needed them", async () => {
  const app = open("needed", { limit: 12 });
  for (const name of ["one", "two", "three"]) {
    await app.clips.load(urlOf(name));
    await stored(app, name);
  }
  await createClipsAhead(app.clips).need([urlOf("one"), `${urlOf("five")}#quiet=0.1-0.2`]);
  for (const name of ["four", "five", "six", "seven"]) {
    await app.clips.load(urlOf(name));
    await stored(app, name);
  }
  expect(await keptNames("needed")).toEqual(["one", "five", "seven"]);
  await createClipsAhead(app.clips).need([]);
  await app.clips.load(urlOf("eight"));
  await stored(app, "eight");
  expect(await keptNames("needed")).toEqual(["five", "seven", "eight"]);
});

test("the phone knows which clips it has, and a broken database has none", async () => {
  const app = open("addresses");
  for (const name of ["one", "two"]) {
    await app.clips.load(urlOf(name));
    await stored(app, name);
  }
  expect(await createClipsAhead(app.clips).addresses()).toEqual(
    new Set([urlOf("one"), urlOf("two")]),
  );
  names.add("no-addresses");
  (await rawDatabase("no-addresses", 1)).close();
  const broken = open("no-addresses");
  expect(await createClipsAhead(broken.clips).addresses()).toEqual(new Set());
  await expect(createClipsAhead(broken.clips).need([urlOf("one")])).resolves.toBeUndefined();
});

test("two open tabs together stay under the limit", async () => {
  const tabs = [open("tabs", { limit: 20 }), open("tabs", { limit: 20 })];
  await Promise.all(
    tabs.flatMap(({ clips }, tab) =>
      Array.from({ length: 8 }, (_, index) => clips.load(urlOf(`${tab}-${index}`))),
    ),
  );
  await expect.poll(async () => await writtenIn("tabs")).toBe(16);
  expect(await keptNames("tabs")).toHaveLength(5);
  expect(await soundsIn("tabs")).toBe(5);
});

test("only whole recordings from our own address stay", async () => {
  const bad: readonly Response[] = [
    answer([1, 1], { status: 206 }),
    answer([1, 1], { type: "text/html" }),
    answer([1, 1], { length: 9 }),
    answer([]),
  ];
  for (const [index, response] of bad.entries()) {
    const app = open("whole", { fetch: async () => response });
    await app.clips.load(urlOf(`bad-${index}`));
  }
  const app = open("whole");
  await app.clips.load("https://other.example/hello.mp3");
  await app.clips.load(urlOf("good"));
  await stored(app, "good");
  expect(await keptNames("whole")).toEqual(["good"]);
});

test("an answer that says no, such as 404, rejects and stays nowhere", async () => {
  const app = open("missing", { fetch: async () => answer([1], { status: 404 }) });
  await expect(app.clips.load(urlOf("hello"))).rejects.toThrow("answered 404");
  expect(await app.clips.find(urlOf("hello"))).toBeUndefined();
});

test.each([
  { when: "the browser has little space left", freeSpace: async () => 50_000_000 },
  {
    when: "the browser refuses to store more",
    freeSpace: () => Promise.reject(new DOMException("full", "QuotaExceededError")),
  },
])("when $when, every clip goes and the next ones still load", async ({ freeSpace }) => {
  const before = open("space");
  await before.clips.load(urlOf("hello"));
  await stored(before, "hello");
  const short = open("space", { freeSpace });
  expect(await bytesOf(await short.clips.load(urlOf("thanks")))).toEqual([1, 1, 1, 1]);
  await expect.poll(() => keptNames("space")).toEqual([]);
  expect(await soundsIn("space")).toBe(0);
});

test("a database that is damaged costs nothing: the clip comes from the network", async () => {
  names.add("damaged");
  (await rawDatabase("damaged", 1)).close();
  const app = open("damaged");
  expect(await bytesOf(await app.clips.load(urlOf("hello")))).toEqual([1, 1, 1, 1]);
  expect(await app.clips.find(urlOf("hello"))).toBeUndefined();
});

test("a database that never answers holds a clip back only for the patience", async () => {
  names.add("stuck");
  const holding = await rawDatabase("stuck", 1);
  const waiting = indexedDB.open("stuck", 2);
  waiting.addEventListener("success", () => waiting.result.close());
  await new Promise((resolve) => waiting.addEventListener("blocked", resolve));
  const { promise, resolve } = Promise.withResolvers<void>();
  const app = open("stuck", { patience: () => promise });
  try {
    const loading = app.clips.load(urlOf("hello"));
    expect(app.asked).toEqual([]);
    resolve();
    expect(await bytesOf(await loading)).toEqual([1, 1, 1, 1]);
  } finally {
    holding.close();
  }
});

test("a clip with a part that must not sound is the same recording, kept once", async () => {
  const online = open("quiet");
  await online.clips.load(urlOf("hello"));
  await stored(online, "hello");
  const flight = open("quiet", { fetch: noNetwork });
  const quiet = `${urlOf("hello")}#quiet=0.1-0.2`;
  expect(await bytesOf(await flight.clips.load(quiet))).toEqual([1, 1, 1, 1]);
  expect(await soundsIn("quiet")).toBe(1);
  await flight.clips.forget(quiet);
  expect(await soundsIn("quiet")).toBe(0);
});

test("a clip that did not play is forgotten", async () => {
  const app = open("forget");
  await app.clips.load(urlOf("hello"));
  await stored(app, "hello");
  await app.clips.forget(urlOf("hello"));
  expect(await keptNames("forget")).toEqual([]);
  expect(await soundsIn("forget")).toBe(0);
});

interface OpenApp {
  readonly clips: ReturnType<typeof createKeptClips>;
  readonly asked: string[];
}

/** One open app or tab. The patience never ends by itself, so no test depends on time. */
function open(databaseName: string, options: Partial<KeptClipsOptions> = {}): OpenApp {
  names.add(databaseName);
  const asked: string[] = [];
  const ask = options.fetch ?? answerWith(() => [1, 1, 1, 1]);
  const clips = createKeptClips({
    address,
    limit: 1_000,
    patience: () => new Promise(() => {}),
    freeSpace: async () => 1_000_000_000,
    databaseName,
    ...options,
    fetch: (url, init) => {
      asked.push(url);
      return ask(url, init);
    },
  });
  return { clips, asked };
}

interface AnswerOptions {
  readonly status?: number;
  readonly type?: string;
  readonly length?: number;
}

function answer(
  bytes: readonly number[],
  { status = 200, type = "audio/mpeg", length = bytes.length }: AnswerOptions = {},
): Response {
  return new Response(new Uint8Array(bytes), {
    status,
    headers: { "content-type": type, "content-length": String(length) },
  });
}

function answerWith(bytes: (url: string) => readonly number[]) {
  return async (url: string) => answer(bytes(url));
}

async function noNetwork(): Promise<Response> {
  throw new TypeError("no network");
}

function urlOf(name: string): string {
  return `${address}/${name}.mp3`;
}

async function bytesOf(clip: Blob): Promise<number[]> {
  return [...new Uint8Array(await clip.arrayBuffer())];
}

async function stored({ clips }: OpenApp, name: string): Promise<void> {
  await expect.poll(() => clips.find(urlOf(name))).toBeDefined();
}

/** The names of the clips in a database, the one that goes first at the start. */
async function keptNames(name: string): Promise<string[]> {
  const files = await readAll<FileRow>(name, (change) =>
    change.objectStore("files").index("turn").getAll(),
  );
  return files.map(({ url }) => url.slice(address.length + 1, -4));
}

async function soundsIn(name: string): Promise<number> {
  return (await readAll(name, (change) => change.objectStore("sounds").getAll())).length;
}

/** How many clips were written in all, which the order of the newest one tells. */
async function writtenIn(name: string): Promise<number> {
  const files = await readAll<FileRow>(name, (change) => change.objectStore("files").getAll());
  return Math.max(0, ...files.map(({ turn }) => turn));
}

interface FileRow {
  readonly url: string;
  readonly turn: number;
}

async function readAll<Row>(
  name: string,
  ask: (change: IDBTransaction) => IDBRequest<Row[]>,
): Promise<Row[]> {
  const database = await rawDatabase(name);
  try {
    const asking = ask(database.transaction(["sounds", "files"]));
    return await new Promise((resolve, reject) => {
      asking.addEventListener("success", () => resolve(asking.result));
      asking.addEventListener("error", () => reject(asking.error));
    });
  } finally {
    database.close();
  }
}

function rawDatabase(name: string, version?: number): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open(name, version);
    opening.addEventListener("success", () => resolve(opening.result));
    opening.addEventListener("error", () => reject(opening.error));
  });
}
