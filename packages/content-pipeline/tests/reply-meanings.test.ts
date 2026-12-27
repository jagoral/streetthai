import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { parseStudioPack, type PhraseCard, type ReplyVariant } from "@streetthai/content";
import { afterAll, beforeEach, describe, expect, test } from "vitest";
import {
  aiApprovals,
  ApprovedLibrary,
  deskOfReplies,
  libraryFiles,
  libraryItems,
  refreshedPacks,
  repliesWithoutMeanings,
  replyHash,
  saidWords,
  storedMeanings,
  storeReplyMeanings,
  type Library,
  type ReplyMeanings,
} from "../index.ts";
import { topics as mapTopics } from "../library-map.ts";
import { textPack } from "./builders.ts";
import { committed } from "./committed-library.ts";
import { day, libraryOf, reviewed, settled } from "./library-builders.ts";

const stop = { soundSpelling: "jɔ̀ɔt", tone: "low", joinsNext: false } as const;
const start = libraryOf(withSpokenReplies(parseStudioPack(textPack())));
const round = { topicId: "draft", date: day };
const folders: string[] = [];
let folder = "";

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "replies-"));
  folders.push(folder);
});

afterAll(async () => {
  await Promise.all(folders.map((path) => rm(path, { recursive: true })));
});

describe("the Word Meanings of a reply", () => {
  test("reach both voices of a published card, and no other text or clip changes", () => {
    const [before] = start.published;
    const [after] = refreshedPacks({ ...start, replyMeanings: allMeanings(start) });
    const lines = firstPhrase(after).replyVariants.flatMap(({ lines: said }) => [
      said.male,
      said.female,
    ]);
    expect(lines).toHaveLength(4);
    for (const line of lines) expect(line.wordMeanings).toEqual(wordsOfFirst(start));
    expect(withoutAny(after)).toEqual(withoutAny(before));
  });

  test("leave the pack when the reply says something else", () => {
    const replyMeanings = allMeanings(start);
    const [withMeanings] = refreshedPacks({ ...start, replyMeanings });
    if (withMeanings === undefined) throw new TypeError("there is no pack");
    const changed = withCard(withMeanings, (card) => ({
      ...card,
      replyVariants: card.replyVariants.map((reply) => ({ ...reply, meaning: "At the shop?" })),
    }));
    const [pack] = refreshedPacks({ ...start, published: [changed], replyMeanings });
    expect(firstPhrase(pack).replyVariants[0]?.lines.male).not.toHaveProperty("wordMeanings");
  });

  test("keep the approval of the owner, of AI and the recording of a card", () => {
    const approved = settled(start);
    const [withMeanings] = refreshedPacks({ ...approved, replyMeanings: allMeanings(start) });
    if (withMeanings === undefined) throw new TypeError("there is no pack");
    const after = { ...approved, published: [withMeanings], replyMeanings: allMeanings(start) };
    expect(libraryItems(after).map(({ hash, state }) => [hash, state])).toEqual(
      libraryItems(approved).map(({ hash, state }) => [hash, state]),
    );
    expect(ApprovedLibrary.open(after).held).toEqual([]);
    const byAi = reviewed(start);
    expect(aiApprovals({ ...byAi, published: [withMeanings] }, day)).toEqual(
      aiApprovals(byAi, day),
    );
  });

  test.each<readonly [string, (card: PhraseCard) => PhraseCard]>([
    ["English", (card) => ({ ...card, meaning: "Stop there." })],
    ["tip", (card) => ({ ...card, tip: "Say it late." })],
    ["own Word Meanings", (card) => ({ ...card, lines: explained(card.lines) })],
    ["English of a reply", (card) => changeReply(card, (reply) => ({ ...reply, meaning: "No." }))],
    [
      "Thai of a reply",
      (card) => changeReply(card, (reply) => changeLine(reply, { thai: "จอตครับ" })),
    ],
    [
      "Sound Spelling of a reply",
      (card) =>
        changeReply(card, (reply) => {
          const [, polite] = reply.lines.male.syllables;
          if (polite === undefined) throw new TypeError("the reply has no polite word");
          return changeLine(reply, { syllables: [{ ...stop, tone: "high" }, polite] });
        }),
    ],
  ])("do not loosen an approval: a new %s still makes it invalid", (_part, change) => {
    const [pack] = start.published;
    if (pack === undefined) throw new TypeError("there is no pack");
    const approved = settled(start);
    const after = { ...approved, published: [withCard(pack, change)] };
    expect(libraryItems(approved).find(({ id }) => id === "stop-here")?.state).toBe("approved");
    expect(libraryItems(after).find(({ id }) => id === "stop-here")?.state).toBe("undecided");
    expect(ApprovedLibrary.open(after).held.map(({ id }) => id)).toEqual(["stop-here"]);
  });

  test("are forgotten with the last card that has the reply", () => {
    const stale = { thai: "จอด", wordMeanings: ["stop"], date: day };
    const all = allMeanings(start);
    expect(storedMeanings(start, { ...all, ["0".repeat(64)]: stale })).toEqual(all);
  });
});

test("a run that accepts nothing still drops the record of a reply no card has", async () => {
  const stale = { thai: "จอด", wordMeanings: ["stop"], date: day };
  const all = allMeanings(start);
  const library = { ...start, replyMeanings: { ...all, ["0".repeat(64)]: stale } };
  const file = join(folder, libraryFiles.replyMeanings);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(library.replyMeanings));
  await storeReplyMeanings(folder, library);
  expect(JSON.parse(await readFile(file, "utf8"))).toEqual(all);
});

test("a phrase the map replaces gets none, and keeps none", () => {
  const topics = start.manifest.topics.map((topic) => ({
    ...topic,
    items: topic.items.map((item) =>
      item.kind === "phrase" ? { ...item, replacedBy: "go-there" } : item,
    ),
  }));
  const leaving = { ...start, manifest: { topics }, replyMeanings: allMeanings(start) };
  expect(storedMeanings(leaving, {})).toEqual({});
  expect(repliesWithoutMeanings({ ...leaving, replyMeanings: {} }, "draft")).toEqual([]);
});

describe("the desk of the replies", () => {
  test("stores only what another reader called right, and asks for the rest again", async () => {
    const library = twoReplies(start);
    const [good, bad] = repliesWithoutMeanings(library, "draft");
    if (good === undefined || bad === undefined) throw new TypeError("two replies are open");
    expect(await deskOfReplies(folder, library, round)).toMatchObject({
      step: "write",
      waiting: 2,
    });
    const words = {
      [good.code]: good.words.map(() => "yes"),
      [bad.code]: bad.words.map(() => "no"),
    };
    await answer("words", words);
    expect(await deskOfReplies(folder, library, round)).toMatchObject({
      step: "check",
      waiting: 2,
    });
    expect(await readFile(join(folder, "draft.check.md"), "utf8")).toContain("= yes");

    await answer("words", { ...words, [good.code]: good.words.map(() => "changed later") });
    await answer("check", { [good.code]: "ok", [bad.code]: "The first word means market." });
    const taken = await deskOfReplies(folder, library, round);
    expect(taken).toMatchObject({ step: "write", waiting: 1, problems: [] });
    expect(Object.entries(taken.accepted)).toEqual([
      [good.hash, { thai: good.thai, wordMeanings: good.words.map(() => "yes"), date: day }],
    ]);
    const again = await readFile(join(folder, "draft.words.md"), "utf8");
    expect(again).toContain("The first word means market.");
    expect(again).not.toContain(good.code);
  });

  test("refuses a count that is wrong, Thai script, and a check with a gap", async () => {
    const [reply] = repliesWithoutMeanings(start, "draft");
    if (reply === undefined) throw new TypeError("a reply is open");
    await answer("words", { [reply.code]: [...reply.words.map(() => "yes"), "more"] });
    expect((await deskOfReplies(folder, start, round)).problems).toHaveLength(1);
    await answer("words", { [reply.code]: reply.words.map(() => "จอด") });
    expect((await deskOfReplies(folder, start, round)).problems.length).toBeGreaterThan(0);
    await answer("words", { [reply.code]: reply.words.map(() => "yes") });
    expect(await deskOfReplies(folder, start, round)).toMatchObject({ step: "check" });
    await answer("check", {});
    expect(await deskOfReplies(folder, start, round)).toMatchObject({
      step: "check",
      accepted: {},
      problems: [`${reply.code}: missing.`],
    });
  });

  test("has nothing to ask once every reply is explained", async () => {
    const library = { ...start, replyMeanings: allMeanings(start) };
    expect(await deskOfReplies(folder, library, round)).toMatchObject({ step: "done", waiting: 0 });
  });
});

test("every reply that Learners get has its Word Meanings, before it is recorded", () => {
  const open = mapTopics.flatMap(({ id }) =>
    repliesWithoutMeanings(committed, id).map(
      ({ learnerSays, meaning }) => `${id}: ${learnerSays} ${meaning}`,
    ),
  );
  expect(open, "Run content:replies for these Topics").toEqual([]);
});

test("the committed Word Meanings of replies belong to a card, and fit its words", () => {
  expect(storedMeanings(committed, {})).toEqual(committed.replyMeanings);
  const replies = refreshedPacks(committed).flatMap(({ phrases }) =>
    phrases.flatMap(({ replyVariants }) => replyVariants.map(({ lines }) => lines.male)),
  );
  const askWords = replies.flatMap((line) =>
    saidWords(line).flatMap(({ thai }, index) =>
      thai === "ไหม" && line.wordMeanings !== undefined ? [line.wordMeanings[index]] : [],
    ),
  );
  expect(askWords.filter((meaning) => meaning !== "yes or no?")).toEqual([]);
});

async function answer(kind: "words" | "check", value: object): Promise<void> {
  await writeFile(join(folder, `draft.${kind}.json`), JSON.stringify(value));
}

type Pack = Library["published"][number];

function firstPhrase(pack: Pack | undefined): PhraseCard {
  const [card] = pack?.phrases ?? [];
  if (card === undefined) throw new TypeError("the pack has no phrase");
  return card;
}

function wordsOfFirst(library: Library): readonly string[] {
  const [reply] = repliesWithoutMeanings(library, "draft");
  return (reply?.words ?? []).map((_, index) => `word ${index}`);
}

function allMeanings(library: Library): ReplyMeanings {
  return Object.fromEntries(
    repliesWithoutMeanings(library, "draft").map(({ hash, thai }) => [
      hash,
      { thai, wordMeanings: wordsOfFirst(library), date: day },
    ]),
  );
}

function withoutAny(pack: Pack | undefined): object {
  return JSON.parse(
    JSON.stringify(pack, (key, value: unknown) => (key === "wordMeanings" ? undefined : value)),
  );
}

function withCard(pack: Pack, change: (card: PhraseCard) => PhraseCard): Pack {
  return { ...pack, phrases: pack.phrases.map(change) };
}

function withSpokenReplies(pack: Pack): Pack {
  return withCard(pack, (card) => ({
    ...card,
    replyVariants: card.replyVariants.map((reply) => {
      const { male, female } = reply.lines;
      const lines = {
        male: { ...male, thai: `จอด${male.thai}`, syllables: [stop, ...male.syllables] },
        female: { ...female, thai: `จอด${female.thai}`, syllables: [stop, ...female.syllables] },
      };
      return { ...reply, lines };
    }),
  }));
}

function twoReplies(library: Library): Library {
  return {
    ...library,
    published: library.published.map((pack) =>
      withCard(pack, (card) => changeReply(card, (reply) => ({ ...reply, meaning: "Here?" }))),
    ),
  };
}

function changeReply(card: PhraseCard, change: (reply: ReplyVariant) => ReplyVariant): PhraseCard {
  const [first, ...rest] = card.replyVariants;
  if (first === undefined) throw new TypeError("the card has no reply");
  return { ...card, replyVariants: [change(first), ...rest] };
}

function changeLine(
  reply: ReplyVariant,
  change: Partial<ReplyVariant["lines"]["male"]>,
): ReplyVariant {
  return { ...reply, lines: { ...reply.lines, male: { ...reply.lines.male, ...change } } };
}

function explained(lines: PhraseCard["lines"]): PhraseCard["lines"] {
  return { ...lines, male: { ...lines.male, wordMeanings: ["other"] } };
}

test("a reply is the same whoever says it before, and another one in other English", () => {
  const [one, two] = firstPhrase(start.published[0]).replyVariants;
  if (one === undefined || two === undefined) throw new TypeError("two replies are there");
  expect(replyHash(one)).toBe(replyHash(two));
  expect(replyHash({ ...one, meaning: "No." })).not.toBe(replyHash(one));
});
