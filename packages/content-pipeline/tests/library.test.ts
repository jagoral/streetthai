import { existsSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createContentCatalog,
  parseStudioPack,
  thaiWords,
  type PhraseCard,
  type StudioPack,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { afterEach, describe, expect, test } from "vitest";
import {
  aiApprovals,
  ApprovedLibrary,
  askReviewer,
  beforeTheMap,
  cardLines,
  cardsOf,
  clearReviews,
  libraryItems,
  manifestOfMap,
  ManifestError,
  maxFailedReviews,
  missingFromNativeList,
  nativeDoubts,
  missingTexts,
  parseManifest,
  spotCheckOf,
  takeReviews,
  UnknownItemError,
  type Library,
  type NamedLine,
} from "../index.ts";
import { proposals, topics as mapTopics, verdicts, wordSets } from "../library-map.ts";
import { generated, generatedDish, textPack } from "./builders.ts";
import { committed } from "./committed-library.ts";
import {
  day,
  decided,
  fullScores,
  libraryOf,
  listed,
  read,
  reviewed,
  settled,
} from "./library-builders.ts";

/** What a Learner can open by its name and that is neither a Topic, a Scene nor a Word Set. */
const drills = ["Introduction: your first conversation", "Listen to prices", "Listen to answers"];

const pack = parseStudioPack(textPack());
const start = libraryOf(explainedPack());
const unpublished: Library = { ...start, published: [] };
const missingParticle = "line: the line must end with *.";
const folders: string[] = [];

afterEach(async () => {
  for (const folder of folders.splice(0)) await rm(folder, { recursive: true });
});

/**
 * Words a first reply of the first week may use before a card teaches them. The answer that the next
 * card teaches counts as met, because question and answer stand side by side.
 */
const wordsNeverTaughtFirst = {
  prices: ["ยี่สิบ", "สามสิบ", "บาท"],
  names: ["บี", "เชียงใหม่"],
  sameInEnglish: ["โอเค", "อ้าว", "ออนไลน์"],
  firstConversation: ["เช่นกัน"],
};

/** On this one card the reply is the word that was asked for, so it is new to the learner on purpose. */
const theWordThatWasAskedFor = { card: "how-do-you-say", word: "เพื่อน" };

describe("the committed library", () => {
  const library = committed;
  const items = libraryItems(library);

  test("has a brief for every published item, and a text that passes for every stored one", () => {
    const briefed = new Set(items.map(({ id }) => id));
    const published = library.published.flatMap(cardsOf).map(([id]) => id);
    expect(published.filter((id) => !briefed.has(id))).toEqual([]);
    expect(items.filter(({ textProblems }) => textProblems.length > 0)).toEqual([]);
  });

  test("passes the recording gate, which refuses a library that lost an item", () => {
    expect(ApprovedLibrary.open(library).hasApproved("introducing-yourself")).toBe(true);
  });

  test("has the AI approvals that today's rules would make", () => {
    const [{ date } = { date: day }] = Object.values(library.aiApprovals);
    expect(aiApprovals(library, date)).toEqual(library.aiApprovals);
  });

  test("has every item of the library map, as the map has it", () => {
    expect(library.manifest).toEqual(manifestOfMap(library.manifest));
    expect(items.length).toBeGreaterThan(300);
    expect(library.manifest.topics.filter(({ isTestOnly }) => isTestOnly)).toHaveLength(1);
  });

  test("ends every Word Set on the phrase the map gives it, with the note a Learner reads", () => {
    const sets = library.manifest.topics.flatMap(({ id, title, wordSet }) =>
      wordSet === undefined ? [] : [{ id, title, ...wordSet }],
    );
    const onTheMap = wordSets.map(({ id, title, note, endsOnPhraseId, freeBy }) => ({
      id,
      title,
      ...(note === undefined ? {} : { note }),
      endsOn: endsOnPhraseId,
      ...(freeBy === undefined ? {} : { access: "free" }),
    }));
    expect(sets).toEqual(onTheMap);
  });

  test("spells a Thai sound in the note of a Word Set as a card spells it", () => {
    const spoken = new Set(
      items.flatMap(({ card }) =>
        card === undefined
          ? []
          : cardLines(card).flatMap(({ line }) =>
              line.syllables.map(({ soundSpelling }) => soundSpelling),
            ),
      ),
    );
    const inNotes = wordSets.flatMap(({ note }) =>
      (note?.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []).filter((word) => /[^a-z]/u.test(word)),
    );
    expect(inNotes).toContain("yîi");
    expect(inNotes.filter((word) => !spoken.has(word))).toEqual([]);
  });

  test("places each phrase the map replaced right before its replacement, however often it is made", () => {
    const again = manifestOfMap(manifestOfMap(library.manifest));
    expect(again).toEqual(library.manifest);
    const scenes = library.manifest.topics.flatMap(({ about: said }) => said?.scenes ?? []);
    for (const verdict of verdicts) {
      if (verdict.verdict !== "replace") continue;
      const { phrases = [] } = scenes.find((one) => one.phrases.includes(verdict.id)) ?? {};
      expect(phrases[phrases.indexOf(verdict.id) + 1]).toBe(verdict.replacedBy);
    }
  });

  test("a replaced phrase the owner sees as wrong does not wait for its replacement", () => {
    const [first] = verdicts.filter(({ verdict }) => verdict === "replace");
    if (first?.verdict !== "replace") throw new TypeError("the map replaces no phrase");
    const manifest = manifestOfMap(library.manifest, [{ ...first, leavesAtOnce: true }]);
    const item = manifest.topics.flatMap(({ items: all }) => all).find(({ id }) => id === first.id);
    expect(item).toBeDefined();
    expect(item).not.toHaveProperty("replacedBy");
  });

  test("knows every item somebody proposes to hold or cut", () => {
    const ids = new Set(items.map(({ id }) => id));
    expect(proposals.map(({ id }) => id).filter((id) => !ids.has(id))).toEqual([]);
  });

  test("gives the word that makes a yes-or-no question one meaning", () => {
    const lines = items.flatMap(({ card }) =>
      card !== undefined && "lines" in card && !("amount" in card)
        ? [card.lines.male, card.lines.female].filter((line) => line !== undefined)
        : [],
    );
    const meanings = lines.flatMap((line) =>
      saidWords(line).flatMap(({ thai }, index) =>
        thai === "ไหม" && line.wordMeanings !== undefined ? [line.wordMeanings[index]] : [],
      ),
    );
    expect(meanings.length).toBeGreaterThan(40);
    expect(new Set(meanings)).toEqual(new Set(["yes or no?"]));
  });

  test("says each variant of a phrase as the phrase, polite word included, with one other word", () => {
    const written = new Map(
      items.map(({ id, card, topic: { id: topicId } }) => [
        `${topicId} ${id}`,
        card && spokenWords(card),
      ]),
    );
    const wrong = mapTopics.flatMap(({ id: topicId, scenes }) =>
      scenes
        .flatMap(({ phrases }) => phrases)
        .flatMap(({ id, variants = [] }) => {
          const phrase = written.get(`${topicId} ${id}`);
          return variants.filter((variant) => {
            const said = written.get(`${topicId} ${variant.id}`);
            return (
              phrase === undefined ||
              said?.length !== phrase.length ||
              said.some((words, voice) => !differInOneWord(words, phrase[voice] ?? []))
            );
          });
        }),
    );
    expect(wrong).toEqual([]);
  });

  test("has a complete list for the native speaker", () => {
    expect(missingFromNativeList(library)).toEqual([]);
  });

  test("the native speaker reads every line that a reader still doubts", () => {
    const { required } = library.nativeList;
    const onTheList = nativeDoubts.filter(({ id }) => required[id]?.includes("a reader's doubt"));
    expect(onTheList).toEqual(nativeDoubts);
  });

  test("the first reply of each phrase of the first week has only words the learner has met", () => {
    const [firstWords, people] = mapTopics;
    const days = [...(firstWords?.scenes ?? []), ...(people?.scenes.slice(0, 2) ?? [])];
    const cards = days.flatMap(({ phrases }) =>
      phrases.flatMap(({ id }) => {
        const card = items.find((item) => item.id === id)?.card;
        return card !== undefined && "replyVariants" in card ? [{ ...card, id }] : [];
      }),
    );
    const unknown = cards.flatMap(({ id, lines, replyVariants, meaning }, index) => {
      const met = new Set([
        ...Object.values(wordsNeverTaughtFirst).flat(),
        ...cards
          .slice(0, index)
          .flatMap((card) =>
            [card, ...card.replyVariants].flatMap((said) => wordsOf(said.lines.male)),
          ),
        ...wordsOf(lines.male),
        ...(id === theWordThatWasAskedFor.card ? [theWordThatWasAskedFor.word] : []),
        ...(cards[index + 1] === undefined
          ? []
          : wordsOf(cards[index + 1]?.lines.male ?? lines.male)),
      ]);
      const [first] = replyVariants;
      const words = first === undefined ? [] : wordsOf(first.lines.male);
      return words.filter((word) => !met.has(word)).map((word) => `${meaning} ${word}`);
    });
    expect(cards).toHaveLength(33);
    expect(unknown).toEqual([]);
  });

  test("splits and says one Thai word in one way on every card of the map", () => {
    const replaced = new Set(
      verdicts.filter(({ verdict }) => verdict === "replace").map(({ id }) => id),
    );
    const lines = items
      .filter(
        (item) =>
          (item.topic.id !== beforeTheMap || item.brief.kind === "price") && !replaced.has(item.id),
      )
      .flatMap(({ card }) => (card === undefined ? [] : cardLines(card)))
      .map(({ line }) => saidWords(line));
    const said = Map.groupBy(
      new Set(lines.flat().map(({ thai, sound }) => `${thai} ${sound}`)),
      (pair) => pair.split(" ").at(0),
    );
    said.delete("ๆ");
    const heOrMountain = ["เขา kǎo", "เขา káo"];
    const severalWays = [...said.values()].filter((ways) => ways.length > 1);
    expect(severalWays.map((ways) => ways.toSorted())).toEqual([heOrMountain.toSorted()]);
    const neighbours = lines.flatMap((line) =>
      line.flatMap((_, from) => [2, 3].map((length) => line.slice(from, from + length))),
    );
    const apart = neighbours
      .filter((run) => run.length > 1)
      .map((run) => run.map(({ thai }) => thai).join(""));
    expect([...new Set(apart)].filter((thai) => said.has(thai))).toEqual([]);
  });

  test("a pack shows a spot-check only while it is the pack that was heard", () => {
    for (const published of library.published) {
      expect(published.spotCheck).toEqual(spotCheckOf(published, library));
    }
  });
});

describe("the manifest", () => {
  const phrase = {
    kind: "phrase",
    id: "stop-here",
    situation: "In a taxi",
    intent: "Stop.",
    sentence: "statement",
    replies: 1,
  };
  const word = { ...phrase, kind: "word", id: "stop", replies: undefined };
  const price = { kind: "price", id: "baht-40", amount: 40, reading: "full", situation: "A stall" };

  test("reads a library, and lets a Build-up use words of another Topic", () => {
    const steps = [{ word: "stop" }, { word: "stop" }, { phrase: "stop-here" }];
    const topics = [topic("taxi", [phrase], [{ id: "build-stop", steps }]), topic("words", [word])];
    expect(parseManifest(JSON.stringify({ topics })).topics).toHaveLength(2);
  });

  test.each([
    ["an id used in two Topics", [topic("a", [phrase]), topic("b", [phrase])], "used twice"],
    ["a Topic that is there twice", [topic("a", []), topic("a", [])], "there twice"],
    [
      "a Build-up step nobody writes",
      [
        topic(
          "a",
          [phrase],
          [{ id: "b", steps: [{ word: "x" }, { word: "x" }, { phrase: "stop-here" }] }],
        ),
      ],
      "needs the word x",
    ],
    [
      "a price with another id",
      [topic("a", [{ ...price, id: "baht-50" }])],
      "must be called baht-40",
    ],
    ["Thai script", [topic("a", [{ ...phrase, intent: "จอด" }])], "no Thai script"],
    [
      "phrases without access and Scenes",
      [{ ...topic("a", [phrase]), about: undefined }],
      "phrases and no access",
    ],
    [
      "a phrase in no Scene",
      [{ ...topic("a", [phrase, { ...phrase, id: "go" }]), about: about({ phrases: ["go"] }) }],
      "stop-here is in no Scene of a",
    ],
    [
      "a Scene with a phrase of another Topic",
      [
        { ...topic("a", [phrase]), about: about({ phrases: ["stop-here", "go"] }) },
        topic("b", [{ ...phrase, id: "go" }]),
      ],
      "The Topic a has no phrase go",
    ],
    [
      "a fuller version of nothing",
      [
        {
          ...topic("a", [phrase]),
          about: { ...about({ phrases: ["stop-here"] }), fullerVersions: { "stop-here": "stop" } },
        },
      ],
      "stop-here is a fuller version of stop, which is no phrase",
    ],
    [
      "a fuller version of another Topic",
      [
        {
          ...topic("a", [phrase]),
          about: { ...about({ phrases: ["stop-here"] }), fullerVersions: { go: "stop-here" } },
        },
        topic("b", [{ ...phrase, id: "go" }]),
      ],
      "The Topic a has no phrase go, which it calls a fuller version",
    ],
    [
      "a phrase replaced by nothing",
      [topic("a", [{ ...phrase, replacedBy: "go" }])],
      "replaced by go, which is no phrase",
    ],
    [
      "a Word Set that ends on no phrase",
      [{ ...topic("fruit", [word]), wordSet: { endsOn: "stop" } }],
      "The Word Set fruit ends on stop, which is no phrase",
    ],
    [
      "a Word Set with a phrase in it",
      [{ ...topic("fruit", [word, phrase]), wordSet: { endsOn: "stop-here" } }],
      "The Word Set fruit holds more than words",
    ],
    ["a Cue beside replies", [topic("a", [{ ...phrase, cue: "Later" }])], "not both"],
  ])("refuses %s", (_name, topics, message) => {
    const text = JSON.stringify({ topics });
    expect(() => parseManifest(text)).toThrow(ManifestError);
    expect(() => parseManifest(text)).toThrow(message);
  });
});

describe("the texts still to write", () => {
  test("are the items without a text, and not those already published or stored", () => {
    expect([...missingTexts(unpublished).keys()]).toEqual([
      "stop-here",
      "baht-40",
      "politely",
      "joke",
    ]);
    expect([...missingTexts(start).keys()]).toEqual([]);
    const texts = new Map([["joke", generatedDish()]]);
    expect([...missingTexts({ ...unpublished, texts }).keys()]).not.toContain("joke");
  });

  test("include a stored text that fails today's checks, with its problems", () => {
    const texts = new Map([["stop-here", generated({ line: "จอด=jɔ̀ɔt:l=stop" })]]);
    expect(missingTexts({ ...start, texts }).get("stop-here")).toContain(missingParticle);
  });

  test("include what the reviewer failed, until it failed too often", () => {
    const weak = { ...fullScores, meaning: 0 };
    let library = reviewed(start, weak);
    expect(missingTexts(library).get("joke")).toEqual(["The blind reviewer failed it."]);
    for (let round = 1; round < maxFailedReviews; round += 1) library = reviewed(library, weak);
    expect(missingTexts(library).has("joke")).toBe(false);
  });

  test("include what the native speaker refused and what the owner wants changed", () => {
    const refused = read(listed(reviewed(start)), { refused: ["joke"] });
    expect(missingTexts(refused).get("joke")).toEqual(["The native speaker refused it."]);
    expect(missingTexts(decided(settled(start), "change", ["joke"])).get("joke")).toEqual([
      "The owner wants a change: As agreed.",
    ]);
  });

  test("leave out held and cut items", () => {
    const ready = reviewed(unpublished);
    expect([...missingTexts(decided(ready, "hold", ["joke"])).keys()]).not.toContain("joke");
  });

  test("include a published phrase of the map without Word Meanings, with the card as it is", () => {
    const bare = libraryOf(pack);
    const missing = missingTexts(bare);
    expect([...missing.keys()]).toEqual(["stop-here"]);
    expect(missing.get("stop-here")?.[0]).toContain("has no Word Meanings");
    expect(missing.get("stop-here")).toContain("Meaning: Please stop at the market.");
    const topics = bare.manifest.topics.map((each) => ({ ...each, id: beforeTheMap }));
    expect([...missingTexts({ ...bare, manifest: { topics } }).keys()]).toEqual([]);
  });

  test("include a published price without Word Meanings, with the price as it is", () => {
    const prices = pack.prices.map((item) => ({
      ...item,
      lines: Object.fromEntries(
        Object.entries(item.lines).map(([voice, { wordMeanings: _meanings, ...line }]) => [
          voice,
          line,
        ]),
      ),
    }));
    const reasons = missingTexts(libraryOf({ ...pack, prices })).get("baht-40");
    expect(reasons?.[0]).toContain("has no Word Meanings");
    expect(reasons).toContain("Meaning: 40 baht");
  });

  test("ask only for the change when the owner wants a published phrase changed", () => {
    const wanted = missingTexts(decided(settled(libraryOf(pack)), "change", ["stop-here"]));
    expect(wanted.get("stop-here")).toEqual(["The owner wants a change: As agreed."]);
  });

  test("include a published phrase the map changed, to be written anew", () => {
    const [card] = pack.phrases;
    const phrases = card === undefined ? [] : [{ ...card, id: "coming-down" }];
    const missing = missingTexts(libraryOf({ ...pack, phrases }));
    expect(missing.get("coming-down")).toEqual([
      "The published card says something else than this brief. Write a new one.",
    ]);
  });

  test("include an item somebody wants rewritten, and refuse one the library does not have", () => {
    expect([...missingTexts(start, ["joke"]).keys()]).toEqual(["joke"]);
    expect(() => missingTexts(start, ["jok"])).toThrow(UnknownItemError);
  });
});

describe("the blind reviewer's desk", () => {
  const answered = { line: "Stop at the market.", replies: [] };

  test("asks for a translation of the Thai alone, and shows the intent only after it", async () => {
    const folder = await emptyFolder();
    expect((await askReviewer(folder, start)).toTranslate).toHaveLength(4);
    const requests = await readdir(folder);
    for (const file of requests) {
      const request = await readFile(join(folder, file), "utf8");
      expect(file).toMatch(/^[0-9a-f]{16}\.translate\.md$/);
      for (const hint of ["stop-here", "Say it.", "Politely", "Joke", "market"]) {
        expect(request).not.toContain(hint);
      }
    }
    const name = nameOf("joke");
    await writeFile(join(folder, `${name}.translate.json`), JSON.stringify(answered));
    expect((await askReviewer(folder, start)).toScore).toEqual(["joke"]);
    const request = await readFile(join(folder, `${name}.score.md`), "utf8");
    expect(request).toContain("Joke");
    expect(request).toContain("A customer orders one portion");
    expect(request).toContain(answered.line);
  });

  test("shows the reviewer the Word Meanings of a line, once the Thai is translated", async () => {
    const folder = await emptyFolder();
    const wordMeanings = ["stop", "yes or no?"];
    const phrases = pack.phrases.map((card) => ({
      ...card,
      lines: { ...card.lines, male: { ...card.lines.male, wordMeanings } },
    }));
    const explained = libraryOf({ ...pack, phrases, prices: [], dishes: [], words: [] });
    await askReviewer(folder, explained);
    const [first = ""] = await readdir(folder);
    const name = first.replace(".translate.md", "");
    expect(await readFile(join(folder, first), "utf8")).not.toContain("yes or no?");
    const translated = { line: "Stop.", replies: ["By the market.", "Here?"] };
    await writeFile(join(folder, `${name}.translate.json`), JSON.stringify(translated));
    await askReviewer(folder, explained);
    const request = await readFile(join(folder, `${name}.score.md`), "utf8");
    expect(request).toContain("Word Meanings: stop · yes or no?");
  });

  test("tells the reviewer where a line is said, once the Thai is translated", async () => {
    const folder = await emptyFolder();
    const name = nameOf("baht-40");
    await writeFile(join(folder, `${name}.translate.json`), JSON.stringify(answered));
    await askReviewer(folder, start);
    const request = await readFile(join(folder, `${name}.score.md`), "utf8");
    expect(request).toContain("Where it is said: At a stall. A listening drill");
    expect(request).not.toContain("Word Meanings: ");
  });

  test("takes a finished review once, and clears the desk of it", async () => {
    const folder = await emptyFolder();
    const name = nameOf("joke");
    const scores = { scores: fullScores, problems: [], better: null };
    await writeFile(join(folder, `${name}.translate.json`), JSON.stringify(answered));
    await writeFile(join(folder, `${name}.score.json`), JSON.stringify(scores));
    const { reviews, taken, refused } = await takeReviews(folder, start, dateOf);
    expect(refused.size).toBe(0);
    expect(reviews["joke"]).toMatchObject([{ backTranslation: answered, date: day }]);
    await clearReviews(folder, taken);
    expect(await readdir(folder)).toEqual([]);
    expect((await askReviewer(folder, { ...start, reviews })).toTranslate).not.toContain("joke");
  });

  test("scores without a translation do not count, and a bad answer is thrown away", async () => {
    const folder = await emptyFolder();
    const name = nameOf("joke");
    const file = join(folder, `${name}.score.json`);
    await writeFile(file, JSON.stringify({ scores: fullScores, problems: [], better: null }));
    expect((await takeReviews(folder, start, dateOf)).taken).toEqual([]);
    await writeFile(join(folder, `${name}.translate.json`), JSON.stringify(answered));
    await writeFile(file, JSON.stringify({ scores: { meaning: 9 } }));
    const { taken, refused } = await takeReviews(folder, start, dateOf);
    expect(taken).toEqual([]);
    expect([...refused.keys()]).toEqual(["joke"]);
    expect(existsSync(file)).toBe(false);
  });
});

async function dateOf(): Promise<string> {
  return day;
}

function nameOf(id: string): string {
  return (
    libraryItems(start)
      .find((item) => item.id === id)
      ?.hash?.slice(0, 16) ?? ""
  );
}

interface BriefedItem extends Record<string, unknown> {
  readonly id: string;
  readonly kind: string;
}

/** A Topic whose phrases, if it has any, stand in one Scene. */
function topic(id: string, items: readonly BriefedItem[], buildUps: readonly object[] = []) {
  const phrases = items.filter(({ kind }) => kind === "phrase").map((item) => item.id);
  const [bestKnown] = phrases;
  return {
    id,
    title: "Topic",
    ...(bestKnown === undefined ? {} : { about: about({ phrases, bestKnown }) }),
    nativeReads: "sample",
    isTestOnly: false,
    items,
    buildUps,
  };
}

interface AboutParts {
  readonly phrases: readonly string[];
  readonly bestKnown?: string;
}

function about({ phrases, bestKnown = "stop-here" }: AboutParts) {
  return {
    access: "free",
    story: "A ride.",
    cultureNotes: [],
    scenes: [{ id: "ride", title: "A ride", phrases }],
    bestKnown,
  };
}

async function emptyFolder(): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), "library-"));
  folders.push(folder);
  return folder;
}

/** The pack with a Word Meaning for every word of its phrases, as the library writes them today. */
function explainedPack(): StudioPack {
  return {
    ...pack,
    phrases: pack.phrases.map((card) => ({
      ...card,
      lines: { male: explainedLine(card.lines.male), female: explainedLine(card.lines.female) },
    })),
  };
}

function explainedLine(line: PhraseCard["lines"]["male"]): PhraseCard["lines"]["male"] {
  const words = line.syllables.filter(({ joinsNext }) => !joinsNext);
  return { ...line, wordMeanings: words.slice(1).map(() => "word") };
}

/** The words of the line itself, in both voices, without the replies. */
function spokenWords(card: Parameters<typeof cardLines>[0]): readonly (readonly string[])[] {
  return "lines" in card && !("amount" in card)
    ? [card.lines.male, card.lines.female]
        .filter((line) => line !== undefined)
        .map((line) => saidWords(line).map(({ thai }) => thai))
    : [];
}

function differInOneWord(words: readonly string[], others: readonly string[]): boolean {
  return (
    words.length === others.length &&
    words.filter((word, index) => word !== others[index]).length === 1
  );
}

interface SaidWord {
  readonly thai: string;
  readonly sound: string;
}

/** The words of a line without its spaces, each with its Sound Spelling. */
function saidWords(line: NamedLine["line"]): readonly SaidWord[] {
  let next = 0;
  return thaiWords(line).map((pieces) => {
    const from = next;
    next = line.syllables.findIndex(({ joinsNext }, index) => index >= from && !joinsNext) + 1;
    const sound = line.syllables.slice(from, next).map(({ soundSpelling }) => soundSpelling);
    return { thai: pieces.join("").trim(), sound: sound.join("-") };
  });
}

function wordsOf(line: Pick<PhraseCard["lines"]["male"], "thai" | "syllables">): readonly string[] {
  return saidWords(line).map(({ thai }) => thai);
}

test("a tip, a note or a story sends nobody to a Word Set, Topic or phrase that the app does not have", () => {
  const { topics, wordSets: published } = createContentCatalog("user-testing", committedLibrary);
  const names = new Set([
    ...drills,
    ...published.map(({ title }) => title),
    ...topics.map(({ title }) => title),
    ...topics.flatMap(({ scenes }) => scenes.map(({ title }) => title)),
    ...topics.flatMap(({ scenes }) =>
      scenes.flatMap((scene) => scene.phrases.map((one) => one.meaning)),
    ),
  ]);
  const cards = libraryItems(committed).flatMap(({ card }) =>
    card !== undefined && "tip" in card ? [card.tip] : [],
  );
  const texts = [
    ...cards,
    ...mapTopics.map(({ story }) => story),
    ...wordSets.flatMap(({ note }) => note ?? []),
  ];
  expect(cards.length).toBeGreaterThan(400);
  expect(namesIn("Months stand in the Word Set Months.")).toEqual(["Months"]);
  expect(texts.flatMap(namesIn).filter((name) => !names.has(name))).toEqual([]);
});

/** The names that a text sends a Learner to: after "Word Set" or "Topic", or in curly quotes. */
function namesIn(text: string): readonly string[] {
  return [
    ...text.matchAll(/(?:Word Set|Topic|Scene) (\p{Lu}[^.,”]*)/gu),
    ...text.matchAll(/“(\p{Lu}[^”?]+)”/gu),
  ].flatMap(([, name]) => name ?? []);
}
