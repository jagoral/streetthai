import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import {
  askWriters,
  briefedItems,
  clearAnswered,
  missingTexts,
  readLibraryTexts,
  storeLibraryTexts,
  takeAnswers,
  UnknownItemError,
} from "../index.ts";
import {
  explain,
  fortyBaht,
  generated,
  generatedDish,
  marketDish,
  statementBrief,
  vendorReply,
} from "./builders.ts";

const folders: string[] = [];
const items = briefedItems({
  phrases: [statementBrief],
  prices: [fortyBaht],
  dishes: [marketDish],
  words: [],
});
const all = new Map(items.map(({ id }) => [id, []]));
const bad = generated({ line: explain(vendorReply.line) });
const missingParticle = "line: the line must end with *.";

afterEach(async () => {
  for (const folder of folders.splice(0)) await rm(folder, { recursive: true });
});

describe("the writer desk", () => {
  test("each item gets one request with its brief, and the rules of its kind once", async () => {
    const folder = await emptyFolder();
    expect(await askWriters({ folder, items }, all)).toEqual({
      asked: ["stop-here", "baht-40", "joke"],
      stuck: [],
    });
    expect((await readdir(join(folder, "rules"))).toSorted()).toEqual([
      "dish.md",
      "phrase.md",
      "price.md",
      "word.md",
    ]);
    const request = await read(folder, "requests/stop-here.md");
    expect(request).toContain(statementBrief.intent);
    expect(request).toContain("rules/phrase.md");
    expect(request).not.toContain("Earlier versions");
  });

  test("a good answer is accepted as it was written, and leaves the desk once it is stored", async () => {
    const folder = await emptyFolder();
    await askWriters({ folder, items }, all);
    await answer(folder, "stop-here", generated());
    const taken = await takeAnswers({ folder, items });
    expect(taken.accepted).toEqual(new Map([["stop-here", generated()]]));
    expect(existsSync(join(folder, "answers/stop-here.json"))).toBe(true);

    await clearAnswered(folder, taken.accepted.keys());
    expect(existsSync(join(folder, "answers/stop-here.json"))).toBe(false);
    expect(existsSync(join(folder, "requests/stop-here.md"))).toBe(false);
  });

  test("a bad answer is thrown away and asked for again with its problems", async () => {
    const folder = await emptyFolder();
    await askWriters({ folder, items }, all);
    await answer(folder, "stop-here", bad);
    const taken = await takeAnswers({ folder, items });
    expect(taken.accepted.size).toBe(0);
    expect(taken.rejected).toEqual(new Map([["stop-here", [missingParticle]]]));
    expect(existsSync(join(folder, "answers/stop-here.json"))).toBe(false);
    expect(await read(folder, "requests/stop-here.md")).toContain(missingParticle);
  });

  test("asking again keeps the problems of the earlier answers", async () => {
    const folder = await emptyFolder();
    await askWriters({ folder, items }, all);
    await fail(folder);
    await askWriters({ folder, items }, all);
    expect(await read(folder, "requests/stop-here.md")).toContain(missingParticle);
  });

  test("after three bad answers the item is stuck, until its brief changes", async () => {
    const folder = await emptyFolder();
    const wanted = new Map([["stop-here", []]]);
    await askWriters({ folder, items }, wanted);
    expect((await fail(folder)).asked).toEqual(["stop-here"]);
    expect((await fail(folder)).asked).toEqual(["stop-here"]);
    expect(await fail(folder)).toMatchObject({ asked: [], stuck: ["stop-here"] });
    expect(existsSync(join(folder, "requests/stop-here.md"))).toBe(false);
    expect(await askWriters({ folder, items }, wanted)).toEqual({
      asked: [],
      stuck: ["stop-here"],
    });

    const changed = briefedItems({
      phrases: [{ ...statementBrief, intent: "Ask the driver to stop." }],
      prices: [],
      dishes: [],
      words: [],
    });
    expect(await askWriters({ folder, items: changed }, wanted)).toEqual({
      asked: ["stop-here"],
      stuck: [],
    });
  });

  test("an answer to an earlier brief is never taken for the new one", async () => {
    const folder = await emptyFolder();
    const wanted = new Map([["stop-here", []]]);
    const changed = briefedItems({
      phrases: [{ ...statementBrief, intent: "Ask the driver to stop." }],
      prices: [],
      dishes: [],
      words: [],
    });
    await askWriters({ folder, items }, wanted);
    await answer(folder, "stop-here", generated());
    const taken = await takeAnswers({ folder, items: changed });
    expect(taken).toMatchObject({ unasked: ["stop-here"] });
    expect(taken.accepted.size).toBe(0);
    await askWriters({ folder, items: changed }, wanted);
    expect(existsSync(join(folder, "answers/stop-here.json"))).toBe(false);
  });

  test("an answer nobody asked for is left alone and named", async () => {
    const folder = await emptyFolder();
    await answer(folder, "stop-here", generated());
    await answer(folder, "unknown", generated());
    const taken = await takeAnswers({ folder, items });
    expect(taken).toMatchObject({ unasked: ["stop-here", "unknown"] });
    expect(taken.accepted.size).toBe(0);
  });
});

describe("the texts still to write", () => {
  const none = { texts: new Map<string, string>(), published: [], rewrite: [] };

  test("are the items without a text, and not those already published", () => {
    expect([...missingTexts(items, none).keys()]).toEqual(["stop-here", "baht-40", "joke"]);
    expect([...missingTexts(items, { ...none, published: ["baht-40"] }).keys()]).toEqual([
      "stop-here",
      "joke",
    ]);
    const texts = new Map([["joke", generatedDish()]]);
    expect([...missingTexts(items, { ...none, texts }).keys()]).toEqual(["stop-here", "baht-40"]);
  });

  test("include a stored text that fails today's checks, with its problems", () => {
    const texts = new Map([["stop-here", bad]]);
    expect(missingTexts(items, { ...none, texts }).get("stop-here")).toEqual([missingParticle]);
  });

  test("include an item somebody wants rewritten, and refuse one the library does not have", () => {
    const known = { ...none, published: ["stop-here", "baht-40", "joke"] };
    expect([...missingTexts(items, { ...known, rewrite: ["joke"] }).keys()]).toEqual(["joke"]);
    expect(() => missingTexts(items, { ...known, rewrite: ["jok"] })).toThrow(UnknownItemError);
  });
});

test("stored texts read back as they were written, beside the texts already there", async () => {
  const folder = await emptyFolder();
  await storeLibraryTexts(folder, "taxi", new Map([["stop-here", generated()]]));
  await storeLibraryTexts(folder, "taxi", new Map([["go", generated({ meaning: "Go." })]]));
  await storeLibraryTexts(folder, "food", new Map([["joke", generatedDish()]]));
  expect(await readLibraryTexts(folder)).toEqual(
    new Map([
      ["joke", generatedDish()],
      ["go", generated({ meaning: "Go." })],
      ["stop-here", generated()],
    ]),
  );
});

async function emptyFolder(): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), "writer-desk-"));
  folders.push(folder);
  return folder;
}

async function answer(folder: string, id: string, text: string): Promise<void> {
  await mkdir(join(folder, "answers"), { recursive: true });
  await writeFile(join(folder, "answers", `${id}.json`), text);
}

async function fail(folder: string) {
  await answer(folder, "stop-here", bad);
  return takeAnswers({ folder, items });
}

function read(folder: string, path: string): Promise<string> {
  return readFile(join(folder, path), "utf8");
}
