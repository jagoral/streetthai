import { describe, expect, test } from "vitest";
import coreWords from "../../../src/content/fixtures/core-words.json" with { type: "json" };
import talkOnlyLines from "../../../src/content/fixtures/talk-only-lines.json" with { type: "json" };
import { committedLibrary } from "../committed.ts";
import {
  createContentCatalog,
  libraryFrom,
  parseStudioPack,
  voices,
  type DayPicture,
  type PackLibrary,
} from "../index.ts";
import {
  dayAnswerIds,
  linesToRecord,
  nearLineIds,
  talkLineMeanings,
  talkLinesOf,
} from "../talk-lines.ts";
import { hobbyUses, verbUses } from "../verb-lines.ts";
import { femaleStatementLine, maleLine, pack, phraseCard } from "./builders.ts";

const packs = await Promise.all(
  committedLibrary.entries.map(async ({ load }) => parseStudioPack(await load())),
);
const corePack = parseStudioPack(coreWords);
const talkOnlyPack = parseStudioPack(talkOnlyLines);
const catalog = createContentCatalog("user-testing", committedLibrary);
const withCore = createContentCatalog("user-testing", libraryFrom([...packs, corePack]));
const withTalkOnly = createContentCatalog("user-testing", libraryFrom([...packs, talkOnlyPack]));

describe("a line by its id", () => {
  test("gives the first talk to a Learner who says kâ, and each person their own voice", async () => {
    const script = [
      ["ploy", "hello#1"],
      ["you", "hello"],
      ["ploy", "im-good#2"],
      ["you", "there-yet#1"],
      ["you", "and-you"],
      ["ploy", "eaten-already"],
      ["ploy", "yes-please#2"],
      ["you", "thank-you"],
    ] as const;
    const { find } = await catalog.loadTalkLines(script.map(([, id]) => id));
    const said = script.map(([, id]) => find(id, "female"));
    expect(said.map((line) => line?.meaning)).toEqual([
      "Hello!",
      "Hello!",
      "Have you eaten yet?",
      "Not yet.",
      "And you?",
      "I've eaten already.",
      "Here you are.",
      "Thank you.",
    ]);
    expect(said.map((line) => line?.spoken.particle)).toEqual([
      "kâ",
      "kâ",
      "ká",
      "kâ",
      "ká",
      "kâ",
      "kâ",
      "kâ",
    ]);
  });

  test("gives Golf's line in the man's voice, with its sounds, the meaning of each word and the timed clip", async () => {
    const { find } = await catalog.loadTalkLines(["where-off-to"]);
    const line = find("where-off-to", "male");
    expect(line).toMatchObject({
      id: "where-off-to",
      meaning: "Where are you off to?",
      voice: "male",
      access: "free",
      spoken: { thai: "ไปไหนครับ", particle: "kráp", wordMeanings: ["go", "where"] },
    });
    expect(line?.spoken.syllables.map(({ soundSpelling }) => soundSpelling)).toEqual([
      "bpai",
      "nǎi",
      "kráp",
    ]);
    expect(line?.spoken.clip.timing?.starts).toHaveLength(3);
  });

  test.each([
    ["a phrase of a paid Topic", "lets-go-eat", "Let's go eat!", "pass"],
    ["a reply of a free Topic", "eaten-yet#2", "Not yet. Have you?", "free"],
    ["a word of a paid Word Set", "word-taxi", "taxi", "pass"],
    ["a word of a free Word Set", "word-fried-rice", "fried rice", "free"],
    ["a word of a Topic", "build-go", "go", "free"],
    ["a use of a hobby, as its Word Set", "hobby-like-swimming", "I like swimming.", "pass"],
    ["a use of a verb, as its Word Set", "use-just-woke-up", "I've just woken up", "free"],
    ["a short order", "order-khao-man-gai", "Khao man gai", "free"],
    ["a dish", "dish-moo-ping", "Moo ping", "free"],
    ["a price", "baht-15", "15 baht", "free"],
  ])("finds %s", async (_kind, id, meaning, access) => {
    const { find } = await catalog.loadTalkLines([id]);
    for (const voice of voices) expect(find(id, voice)).toMatchObject({ id, meaning, access });
  });

  test.each([
    ["a phrase that no talk names", "less-oil", "A bit less oil, please."],
    ["its reply", "less-oil#2", "This one's already made."],
    ["a word of a Word Set that no talk names", "word-elephant", "elephant"],
    ["a use that no talk names", "use-long-wait", "Is it a long wait?"],
  ])("finds %s in its own pack", async (_kind, id, meaning) => {
    const { find } = await catalog.loadTalkLines([id]);
    expect(find(id, "male")?.meaning).toBe(meaning);
  });

  test("answers with nothing for a line that is gone, a reply that a phrase does not have and a line to record", async () => {
    const ids = ["a-line-of-last-year", "hello#3", "want-it-spicy"];
    const { find } = await catalog.loadTalkLines(ids);
    expect(ids.map((id) => find(id, "female"))).toEqual([undefined, undefined, undefined]);
  });

  test("answers with nothing for the voice that did not record it, and with the line for the other", async () => {
    const line = catalogOf([
      phraseCard({ id: "pull-over", lines: { male: spoken.male, female: femaleStatementLine } }),
    ]);
    const { find } = await line.loadTalkLines(["pull-over"]);
    expect([find("pull-over", "male")?.id, find("pull-over", "female")]).toEqual([
      "pull-over",
      undefined,
    ]);
  });

  test("gives the first of several lines that can be played, so a script can name a better one before it exists", async () => {
    const ids = ["core-hungry-already", "ive-eaten", "not-yet-hungry", "hello"];
    const before = await catalog.loadTalkLines(ids);
    const after = await withCore.loadTalkLines(ids);
    expect(before.find(ids, "male")?.id).toBe("not-yet-hungry");
    expect(after.find(ids, "male")?.id).toBe("core-hungry-already");
    expect(before.find([], "male")).toBeUndefined();
  });

  test("refuses an id that no talk names and nobody asked for, so it never passes for a line that is gone", async () => {
    const { find } = await catalog.loadTalkLines(["hello"]);
    expect(find("thank-you", "female")?.meaning).toBe("Thank you.");
    expect(() => find("less-oil", "female")).toThrow(
      expect.objectContaining({ name: "UnnamedLineError" }),
    );
  });

  test("tells for which ids it can be asked", async () => {
    const lines = await catalog.loadTalkLines(["core-where-is-the-toilet"]);
    expect(["hello", "core-where-is-the-toilet", "nobody-looked"].map(lines.has)).toEqual([
      true,
      true,
      false,
    ]);
  });

  test("labels each line of a verb or a hobby as the Word Set that shows it", async () => {
    const { wordSets } = await catalog.loadLists();
    const shown = Object.entries({ ...verbUses, ...hobbyUses }).flatMap(([word, uses]) => {
      const access = wordSets.find(({ words }) => words.some(({ id }) => id === word))?.access;
      return uses.flatMap((use) => ("line" in use ? [{ id: use.line, access }] : []));
    });
    expect(shown.length).toBeGreaterThan(50);
    const { find } = await catalog.loadTalkLines(shown.map(({ id }) => id));
    expect(shown.filter(({ id, access }) => find(id, "male")?.access !== access)).toEqual([]);
  });

  test("shows a placeholder only to an internal build, and nothing to a live one", async () => {
    const card = phraseCard({ status: "placeholder", lines: spoken });
    const meaningIn = async (mode: "internal" | "user-testing") =>
      (await catalogOf([card], mode).loadTalkLines(["pull-over"])).find("pull-over", "male")?.id;
    expect([await meaningIn("internal"), await meaningIn("user-testing")]).toEqual([
      "pull-over",
      undefined,
    ]);
    const live = createContentCatalog("live", committedLibrary);
    expect((await live.loadTalkLines(["hello"])).find("hello", "male")).toBeUndefined();
  });
});

describe("what a talk loads", () => {
  test("is one file for the lines that the talks, the days and the dishes name, and no pack", async () => {
    const { library, loaded } = watched(committedLibrary);
    const { find, dayAnswers } = await createContentCatalog("user-testing", library).loadTalkLines(
      Object.keys(talkLineMeanings),
    );
    expect(find("lets-go-eat", "female")?.meaning).toBe("Let's go eat!");
    expect(dayAnswers("sea", "male").length).toBeGreaterThan(0);
    expect(loaded).toEqual([]);
  });

  test("is no more with a larger library", async () => {
    const more = Array.from({ length: 200 }, (_, index) => phraseCard({ id: `more-${index}` }));
    const larger = [
      ...packs,
      parseStudioPack(pack({ id: "more", phrases: more, prices: [], dishes: [] })),
    ];
    expect(talkLinesOf(larger)).toEqual(talkLinesOf(packs));
  });

  test("goes on without a line whose pack does not load, and finds it at the next call", async () => {
    let isOffline = true;
    const weak = createContentCatalog("user-testing", {
      ...committedLibrary,
      entries: committedLibrary.entries.map(({ id, load }) => ({
        id,
        load: () => (isOffline ? Promise.reject(new TypeError("Failed to fetch")) : load()),
      })),
    });
    const ids = ["hello", "less-oil"];
    const first = await weak.loadTalkLines(ids);
    expect(ids.map((id) => first.find(id, "male")?.id)).toEqual(["hello", undefined]);
    isOffline = false;
    const second = await weak.loadTalkLines(ids);
    expect(ids.map((id) => second.find(id, "male")?.id)).toEqual(ids);
  });

  test("fails as a whole when the file of the talks does not load, and asks again the next time", async () => {
    let isOffline = true;
    const weak = createContentCatalog("user-testing", {
      ...committedLibrary,
      loadTalkLines: () =>
        isOffline
          ? Promise.reject(new TypeError("Failed to fetch"))
          : committedLibrary.loadTalkLines(),
    });
    await expect(weak.loadTalkLines(["hello"])).rejects.toThrow("Failed to fetch");
    isOffline = false;
    expect((await weak.loadTalkLines(["hello"])).find("hello", "male")?.id).toBe("hello");
  });
});

describe("the core lines", () => {
  test("are there as soon as their pack is, without a label of free or Pass", async () => {
    const ids = ["core-hungry-already", "core-delicious-but-spicy", "word-motorbike"];
    const before = await catalog.loadTalkLines(ids);
    const after = await withCore.loadTalkLines(ids);
    expect(ids.map((id) => before.find(id, "female"))).toEqual(ids.map(() => undefined));
    expect(ids.map((id) => after.find(id, "female")?.meaning)).toEqual([
      "I'm hungry now",
      "It's delicious but spicy",
      "motorbike, scooter",
    ]);
    expect(ids.map((id) => after.find(id, "male")?.access)).toEqual(["core", "core", "core"]);
  });

  test("are found in their pack when no talk names them", async () => {
    expect(Object.keys(talkLineMeanings)).not.toContain("core-thai-is-difficult");
    const { library, loaded } = watched(libraryFrom([...packs, corePack]));
    const { loadTalkLines } = createContentCatalog("user-testing", library);
    const { find } = await loadTalkLines(["core-thai-is-difficult"]);
    expect(find("core-thai-is-difficult", "male")).toMatchObject({
      meaning: "Thai is difficult",
      access: "core",
    });
    expect(loaded).toEqual(["core-words"]);
  });
});

describe("the lines that were recorded only for the talks", () => {
  const ids = talkOnlyPack.words.map(({ id }) => id);

  test("are found by the ids of the list to record as soon as their pack is there, with a label of their own", async () => {
    const before = await catalog.loadTalkLines(Object.keys(linesToRecord));
    const after = await withTalkOnly.loadTalkLines(Object.keys(linesToRecord));
    expect(ids).toContain("want-it-spicy");
    expect(ids.map((id) => before.find(id, "female"))).toEqual(ids.map(() => undefined));
    const found = ids.map((id) => after.find(id, "female") ?? after.find(id, "male"));
    expect(found.map((line) => [line?.id, line?.meaning])).toEqual(
      Object.entries(linesToRecord).filter(([id]) => ids.includes(id)),
    );
    expect(new Set(found.map((line) => line?.access))).toEqual(new Set(["talk"]));
  });

  test("have the voice of the person who says them, and no other", async () => {
    const { find } = await withTalkOnly.loadTalkLines(ids);
    const voicesOf = (id: string) => voices.filter((voice) => find(id, voice) !== undefined);
    expect(ids.map((id) => [id, voicesOf(id)])).toEqual([
      ["where-were-you-today", ["male", "female"]],
      ["went-to-work", ["male", "female"]],
      ["they-said-eaten", ["male", "female"]],
      ["want-it-spicy", ["female"]],
      ["this-is-bank", ["male"]],
      ["each-fifteen-baht", ["female"]],
    ]);
  });

  test("take the place of the line that stands in for them, as soon as their pack is there", async () => {
    const price = ["each-fifteen-baht", "baht-15"];
    const before = await catalog.loadTalkLines(price);
    const after = await withTalkOnly.loadTalkLines(price);
    expect(before.find(price, "female")?.id).toBe("baht-15");
    expect(after.find(price, "female")?.id).toBe("each-fifteen-baht");
    expect(after.find(price, "male")?.id).toBe("baht-15");
  });

  test("are in no Topic, Word Set, list or count, where somebody would meet them or choose a voice", async () => {
    const shown = async (of: typeof catalog) => ({
      topics: of.topics,
      phrases: of.phrases,
      wordSets: of.wordSets,
      dishCount: of.dishCount,
      priceCount: of.priceCount,
      lists: await of.loadLists(),
      ownTopic: await of.loadTopic("talk-only-lines"),
      ownWordSet: await of.loadWordSet("talk-only-lines"),
      cards: await Promise.all(ids.map((id) => of.getPhrase(id))),
      meanings: ids.map((id) => of.wordMeaning(id)),
    });
    expect(await shown(withTalkOnly)).toEqual(await shown(catalog));
  });
});

describe("the lines of the talks", () => {
  test("are made from the packs, so run content:topics after a change to one", async () => {
    expect(await committedLibrary.loadTalkLines()).toEqual(talkLinesOf(packs));
  });

  test("still mean what the talks say with them, also those that are only a place among the replies", async () => {
    const meanings = await meaningsOf(Object.keys(talkLineMeanings));
    const changed = Object.entries(talkLineMeanings).filter(
      ([id, meaning]) => meanings.has(id) && meanings.get(id) !== meaning,
    );
    expect(changed).toEqual([]);
  });

  test("that nobody has recorded are on a list of their own", () => {
    const ids = Object.keys(linesToRecord);
    expect(ids.filter((id) => id in talkLineMeanings)).toEqual([]);
    expect(ids.filter((id) => packs.some((one) => holds(one, id)))).toEqual([]);
  });
});

describe("near lines", () => {
  test("give three wrong voices for a line, each with the place where it sounds different", async () => {
    const { nearLines } = await withCore.loadTalkLines(["core-really-is-delicious"]);
    const near = nearLines("core-really-is-delicious", "female").slice(0, 3);
    expect(near.map(({ meaning, differsAt }) => [meaning, differsAt])).toEqual([
      ["Everything's good!", "end"],
      ["Was it good?", "end"],
      ["You are, really!", "both-ends"],
    ]);
    expect(near.map(({ voice }) => voice)).toEqual(["female", "female", "female"]);
  });

  test.each([
    ["at the start", "live-here", "eat-here", "start"],
    ["in the middle", "when-next-one#1", "are-we-going-now#2", "middle"],
    ["at the end", "no-bag", "no-rice", "end"],
    ["around a word", "take-two", "have-any-children#1", "both-ends"],
    ["at the start, when only the polite word is the same", "im-bored", "im-sleepy", "start"],
  ])("say that a line differs %s", async (_place, id, other, differsAt) => {
    const { nearLines } = await catalog.loadTalkLines([id]);
    expect(nearLines(id, "male").find((near) => near.id === other)?.differsAt).toBe(differsAt);
  });

  test("are at least three published ones wherever they are chosen one by one", async () => {
    const meanings = await meaningsOf(Object.keys(talkLineMeanings));
    const few = Object.entries(nearLineIds).filter(
      ([, near]) => near.filter((id) => meanings.has(id)).length < 3,
    );
    expect(few).toEqual([]);
  });

  test("are about as long as the line, and mean something else", async () => {
    const ids = Object.keys(nearLineIds);
    const { find, nearLines } = await catalog.loadTalkLines(ids);
    const odd = ids.flatMap((id) => {
      const line = find(id, "female");
      if (line === undefined) return [];
      return nearLines(id, "female")
        .filter(
          (near) =>
            near.meaning === line.meaning ||
            near.spoken.thai === line.spoken.thai ||
            Math.abs(near.spoken.syllables.length - line.spoken.syllables.length) > 2,
        )
        .map((near) => [id, near.id]);
    });
    expect(odd).toEqual([
      ["my-birthday-in-may", "when-is-your-birthday"],
      ["my-birthday-in-may", "happy-birthday"],
      ["my-birthday-in-may", "staying-another-month"],
    ]);
  });

  test("come from the lines at hand for a phrase that no talk names", async () => {
    const ids = catalog.topics.map(({ bestKnown }) => bestKnown.id);
    const { find, nearLines } = await catalog.loadTalkLines(ids);
    for (const id of ids) {
      const near = nearLines(id, "male");
      expect(near.length).toBeGreaterThanOrEqual(3);
      expect(near.map(({ meaning }) => meaning)).not.toContain(find(id, "male")?.meaning);
    }
  });

  test("leave out a line that holds the whole other one, and an answer that means nothing alone", async () => {
    const { nearLines } = await catalog.loadTalkLines([
      "think-so-too",
      "im-happy#1",
      "delicious#1",
    ]);
    const near = nearLines("think-so-too", "female").map(({ meaning }) => meaning);
    expect(near).not.toContain("Me too!");
    expect(near.length).toBeGreaterThanOrEqual(3);
  });

  test("are none for a line that is gone", async () => {
    const { nearLines } = await catalog.loadTalkLines(["a-line-of-last-year"]);
    expect(nearLines("a-line-of-last-year", "male")).toEqual([]);
  });
});

describe("true answers", () => {
  test("are there for each of the 44 small pictures of a day, in both voices", async () => {
    const { dayAnswers } = await catalog.loadTalkLines([]);
    const pictures = objectKeys(dayAnswerIds);
    expect(pictures).toHaveLength(44);
    for (const voice of voices) {
      expect(pictures.filter((picture) => dayAnswers(picture, voice).length === 0)).toEqual([]);
    }
  });

  test("are there for each dish of Food, the usual order first, and none for a dish that is not there", async () => {
    const { dishAnswers } = await catalog.loadTalkLines([]);
    const { dishes } = await catalog.loadLists();
    expect(dishes).toHaveLength(30);
    for (const voice of voices) {
      expect(dishes.filter(({ slug }) => dishAnswers(slug, voice).length === 0)).toEqual([]);
    }
    const order = await catalog.getShortOrders("khao-pad");
    expect(dishAnswers("khao-pad", "female")[0]?.id).toBe(order?.orders[0].id);
    expect(dishAnswers("khao-pad", "female").at(-1)?.meaning).toBe("fried rice");
    expect(dishAnswers("pizza", "female")).toEqual([]);
  });

  test("mean what they say about the day, with the line as it is recorded", async () => {
    const { find, dayAnswers } = await catalog.loadTalkLines(["where-off-to#2"]);
    const [answer] = dayAnswers("market", "male");
    expect(answer?.meaning).toBe("I went to the market.");
    expect(answer?.spoken).toEqual(find("where-off-to#2", "male")?.spoken);
    expect(dayAnswers("gym", "male").map(({ meaning }) => meaning)).toEqual(["I went to the gym."]);
  });

  test("take in the core words as soon as they are published", async () => {
    expect(await answerIds(catalog, "motorbike-ride")).toEqual(["word-travel"]);
    expect(await answerIds(withCore, "motorbike-ride")).toEqual(["word-travel", "word-motorbike"]);
  });

  test("start with a line of the list to record as soon as a pack holds it", async () => {
    const line = phraseCard({ id: "went-to-work", meaning: "I was at work.", lines: spoken });
    const recorded = parseStudioPack(pack({ id: "new", phrases: [line], prices: [], dishes: [] }));
    const withLine = createContentCatalog("user-testing", libraryFrom([...packs, recorded]));
    expect(await answerIds(catalog, "work-cafe")).toEqual(["work-online", "word-go-to-cafes"]);
    expect(await answerIds(withLine, "work-cafe")).toEqual([
      "went-to-work",
      "work-online",
      "word-go-to-cafes",
    ]);
  });

  test("never say that somebody is off to work, when they were there", async () => {
    expect(await answerIds(withCore, "work-desk")).toEqual(["word-do-work"]);
  });

  test("can be found by ear among other lines, like every line that the file holds", async () => {
    const { dayAnswers, nearLines } = await catalog.loadTalkLines([]);
    const [answer] = dayAnswers("market", "male");
    expect(nearLines(answer?.id ?? "", "male").length).toBeGreaterThanOrEqual(3);
  });
});

async function answerIds(of: typeof catalog, picture: DayPicture): Promise<readonly string[]> {
  const { dayAnswers } = await of.loadTalkLines([]);
  return dayAnswers(picture, "female").map(({ id }) => id);
}

async function meaningsOf(ids: readonly string[]): Promise<ReadonlyMap<string, string>> {
  const { find } = await catalog.loadTalkLines(ids);
  return new Map(
    ids.flatMap((id) => {
      const line = find(id, "female");
      return line === undefined ? [] : [[id, line.meaning] as const];
    }),
  );
}

function holds({ phrases, words }: (typeof packs)[number], id: string): boolean {
  return [...phrases, ...words].some((card) => card.id === id);
}

function catalogOf(
  phrases: readonly Record<string, unknown>[],
  mode: "internal" | "user-testing" = "user-testing",
) {
  const only = parseStudioPack(pack({ phrases, prices: [], dishes: [] }));
  return createContentCatalog(mode, libraryFrom([only]));
}

function objectKeys<Key extends string>(record: Readonly<Record<Key, unknown>>): readonly Key[] {
  const isKey = (key: string): key is Key => key in record;
  return Object.keys(record).filter(isKey);
}

interface WatchedLibrary {
  readonly library: PackLibrary;
  readonly loaded: readonly string[];
}

function watched(source: PackLibrary): WatchedLibrary {
  const loaded: string[] = [];
  const entries = source.entries.map(({ id, load }) => ({
    id,
    load: () => {
      loaded.push(id);
      return load();
    },
  }));
  return { library: { ...source, entries }, loaded };
}

const clip = { url: "https://audio.streetthai.app/clip.mp3", source: "preview" };
const spoken = {
  male: { ...maleLine, clip },
  female: { ...femaleStatementLine, clip },
};
