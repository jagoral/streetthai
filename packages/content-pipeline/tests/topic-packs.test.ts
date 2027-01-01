import { parseStudioPack, type PhraseAccess, type StudioPack } from "@streetthai/content";
import { describe, expect, test } from "vitest";
import {
  accessChanges,
  checkPrice,
  checkWord,
  ApprovedLibrary,
  confirmedNotes,
  cultureNoteHash,
  libraryItems,
  LostCardError,
  publishPack,
  recordSpotCheck,
  refreshedPacks,
  StaleConfirmationError,
  waitingCuts,
  type DishBrief,
  type Library,
  type Topic,
} from "../index.ts";
import {
  fortyBaht,
  generated,
  generatedPack,
  generatedPrice,
  generatedWord,
  marketWord,
  textPack,
} from "./builders.ts";
import {
  decided,
  libraryOf,
  listed,
  read,
  reviewed,
  settled,
  topicBase,
  aiApproved,
} from "./library-builders.ts";

const [card] = parseStudioPack(generatedPack()).phrases;
if (card === undefined) throw new TypeError("the fixture has no phrase");

const passed = { passed: true, reviewer: "AB", date: "2027-02-01" };
const taxi = topicPack("taxi", "free", { start: ["go", "turn"], end: ["stop"] });
const market = topicPack("market", "pass", { stall: ["how-much"] });

/** Everything a pass needs from people, for both packs. */
const people = settled(library());

interface BothVoices<Line> {
  readonly male: Line;
  readonly female: Line;
}

/** The written text of the phrase "go", with a change to it. */
function goText(change: object = {}): Library["texts"] {
  return new Map([["go", JSON.stringify({ ...JSON.parse(generated()), ...change })]]);
}

function goAfter(from: Library) {
  return refreshed(from, "taxi").phrases.find(({ id }) => id === "go");
}

function phrase(id: string) {
  return { ...card, id };
}

function topicPack(
  id: string,
  access: PhraseAccess,
  scenes: Readonly<Record<string, readonly string[]>>,
): StudioPack {
  const ids = Object.values(scenes).flat();
  return parseStudioPack({
    id,
    automatedChecksPassed: true,
    spotCheck: null,
    isWhole: true,
    topic: {
      title: id,
      access,
      story: "A day in town.",
      cultureNotes: [],
      scenes: Object.entries(scenes).map(([scene, phrases]) => ({
        id: scene,
        title: scene,
        phrases,
      })),
      bestKnown: ids[0],
    },
    phrases: ids.map(phrase),
    prices: [],
    dishes: [],
  });
}

/** A library whose manifest says what `packs` say, unless a test changes it. */
function library(packs: readonly StudioPack[] = [taxi, market]): Library {
  const topics = packs.flatMap((pack) => libraryOf(pack).manifest.topics);
  return { ...libraryOf(taxi), manifest: { topics }, published: packs };
}

function withTopic(start: Library, id: string, change: (topic: Topic) => Topic): Library {
  const topics = start.manifest.topics.map((topic) => (topic.id === id ? change(topic) : topic));
  return { ...start, manifest: { topics } };
}

function refreshed(from: Library, id: string): StudioPack {
  const pack = refreshedPacks(from).find((candidate) => candidate.id === id);
  if (pack === undefined) throw new TypeError(`there is no pack ${id}`);
  return parseStudioPack(JSON.parse(JSON.stringify(pack)));
}

function idsIn({ topic }: StudioPack): Record<string, readonly string[]> {
  return Object.fromEntries((topic?.scenes ?? []).map(({ id, phrases }) => [id, phrases]));
}

/** The manifest with "turn" replaced by "turn-left", which stands right after it. */
function withReplacement(start: Library): Library {
  return withTopic(start, "taxi", (topic) => ({
    ...topic,
    ...(topic.about && {
      about: {
        ...topic.about,
        scenes: topic.about.scenes.map((scene) => ({
          ...scene,
          phrases: scene.phrases.flatMap((id) => (id === "turn" ? [id, "turn-left"] : [id])),
        })),
      },
    }),
    items: topic.items.flatMap((item) =>
      item.kind === "phrase" && item.id === "turn"
        ? [
            { ...item, replacedBy: "turn-left" },
            { ...item, id: "turn-left" },
          ]
        : [item],
    ),
  }));
}

test("packs that say what the manifest says stay as they are", () => {
  expect(refreshedPacks(library())).toEqual([taxi, market]);
});

test("a new label, story, title or Scene order reaches a pack without a draft", () => {
  const changed = withTopic(library(), "taxi", (topic) => ({
    ...topic,
    title: "Taxis",
    ...(topic.about && {
      about: {
        ...topic.about,
        access: "pass" as const,
        story: "Another day.",
        scenes: topic.about.scenes.toReversed(),
      },
    }),
  }));
  const pack = refreshed(changed, "taxi");
  expect(pack.topic).toMatchObject({ title: "Taxis", access: "pass", story: "Another day." });
  expect(idsIn(pack)).toEqual({ end: ["stop"], start: ["go", "turn"] });
  expect(accessChanges([taxi, market], refreshedPacks(changed))).toEqual([
    "go was free and is pass now.",
    "turn was free and is pass now.",
    "stop was free and is pass now.",
  ]);
});

function withFullerVersion(start: Library, topicId: string, fuller: string, simple: string) {
  return withTopic(start, topicId, (topic) => ({
    ...topic,
    ...(topic.about && { about: { ...topic.about, fullerVersions: { [fuller]: simple } } }),
  }));
}

test("a fuller version reaches the pack of its Topic and changes no card, so every approval stays", () => {
  const named = withFullerVersion(library(), "market", "how-much", "go");
  const pack = refreshed(named, "market");
  expect(pack.topic?.fullerVersions).toEqual({ "how-much": "go" });
  expect(refreshed(named, "taxi")).toEqual(taxi);
  expect(pack.phrases).toEqual(market.phrases);
});

test.each([
  ["simple phrase", "how-much", "not-recorded"],
  ["fuller phrase", "not-recorded", "how-much"],
])("a pair whose %s Learners do not have is not named", (_name, fuller, simple) => {
  const pack = refreshed(withFullerVersion(library(), "market", fuller, simple), "market");
  expect(pack).toEqual(market);
});

describe("a published phrase whose text changes", () => {
  const [spoken] = libraryItems({ ...library(), texts: goText() }).filter(({ id }) => id === "go");
  if (spoken?.card === undefined || !("replyVariants" in spoken.card)) {
    throw new TypeError("the fixture has no written phrase");
  }
  const clip = { url: "https://audio.example/go.mp3", source: "preview" } as const;
  const voiced = <Line extends object>({ male, female }: BothVoices<Line>) => ({
    male: { ...male, clip },
    female: { ...female, clip },
  });
  const published = {
    ...spoken.card,
    lines: voiced(spoken.card.lines),
    replyVariants: spoken.card.replyVariants.map((reply) => ({
      ...reply,
      lines: voiced(reply.lines),
    })),
  };
  const start = library([
    parseStudioPack({ ...taxi, phrases: [published, phrase("turn"), phrase("stop")] }),
  ]);

  test("gets its new tip without new audio when it sounds the same", () => {
    const texts = goText({ tip: "Smile." });
    expect(goAfter(settled({ ...start, texts }))).toEqual({ ...published, tip: "Smile." });
  });

  test("stays as it is until its text is approved", () => {
    expect(goAfter({ ...start, texts: goText({ tip: "Smile." }) })).toEqual(published);
  });

  test("stays as it is when an answer is new, which has to be recorded", () => {
    const texts = goText({ tip: "Smile.", replies: JSON.parse(generated()).replies.toReversed() });
    expect(goAfter(settled({ ...start, texts }))).toEqual(published);
  });
});

test("a pair goes when its simple phrase in another Topic is cut", () => {
  const named = withFullerVersion(library(), "market", "how-much", "go");
  expect(refreshed(decided(named, "cut", ["go"]), "market")).toEqual(market);
});

test("a phrase the map moves takes its clips along and gets the access of its new Topic", () => {
  const moved = library([
    topicPack("taxi", "free", { start: ["go", "turn"], end: ["stop", "how-much"] }),
  ]);
  const [topic] = moved.manifest.topics;
  if (topic === undefined) throw new TypeError("the library has no Topic");
  const from = { ...moved, published: [taxi, market] };
  const packs = refreshedPacks(from);
  expect(packs.map(({ id }) => id)).toEqual(["taxi"]);
  expect(refreshed(from, "taxi").phrases.find(({ id }) => id === "how-much")).toEqual(
    market.phrases[0],
  );
  expect(accessChanges(from.published, packs)).toEqual(["how-much was pass and is free now."]);
});

describe("a phrase the owner decided on", () => {
  test("keeps its card and place when held", () => {
    expect(refreshed(decided(library(), "hold", ["turn"]), "taxi")).toEqual(taxi);
  });

  test("leaves at once when cut, and an emptied Scene with it", () => {
    const pack = refreshed(decided(library(), "cut", ["stop"]), "taxi");
    expect(idsIn(pack)).toEqual({ start: ["go", "turn"] });
    expect(pack.phrases.map(({ id }) => id)).toEqual(["go", "turn"]);
  });

  test("stands for its Topic no longer when cut", () => {
    const pack = refreshed(decided(library(), "cut", ["go"]), "taxi");
    expect(pack.topic?.bestKnown).toBe("turn");
  });

  test("takes the pack along when it was the last one", () => {
    const packs = refreshedPacks(decided(library(), "cut", ["how-much"]));
    expect(packs.map(({ id }) => id)).toEqual(["taxi"]);
  });

  test("stays although it is cut until Learners have its replacement", () => {
    const cut = decided(withReplacement(library()), "cut", ["turn"]);
    expect(idsIn(refreshed(cut, "taxi"))).toEqual({ start: ["go", "turn"], end: ["stop"] });
    expect(waitingCuts(cut)).toEqual([{ id: "turn", waitsFor: "turn-left" }]);
    const newer = { ...taxi, phrases: [...taxi.phrases, { ...card, id: "turn-left" }] };
    const replaced = { ...cut, published: [newer, market] };
    expect(idsIn(refreshed(replaced, "taxi"))).toEqual({
      start: ["go", "turn-left"],
      end: ["stop"],
    });
  });

  test("goes when its replacement is cut as well", () => {
    const cut = decided(withReplacement(library()), "cut", ["turn", "turn-left"]);
    expect(waitingCuts(cut)).toEqual([]);
    expect(idsIn(refreshed(cut, "taxi"))).toEqual({ start: ["go"], end: ["stop"] });
  });

  test("stays through publishing while its replacement is held", async () => {
    const start = read(listed(reviewed(withReplacement(library()))));
    const kept = decided(start, "approve", ["go", "stop", "how-much"]);
    const cut = decided(decided(kept, "cut", ["turn"]), "hold", ["turn-left"]);
    const approved = ApprovedLibrary.open(cut);
    const draft = approved.packOf("taxi");
    expect(draft.phrases.map(({ id }) => id)).toEqual(["go", "stop"]);
    const published = await publishPack(
      { library: approved, draft, publicBaseUrl: "https://audio.streetthai.test" },
      { readClip: async () => new Uint8Array([1]), upload: async () => {} },
    );
    expect(idsIn(published)).toEqual({ start: ["go", "turn"], end: ["stop"] });
  });
});

describe("a pack is whole", () => {
  const partial = { ...taxi, isWhole: false };

  test("once every wanted item is published, a held or cut one aside", () => {
    expect(refreshed(library([partial, market]), "taxi").isWhole).toBe(true);
    const waiting = withReplacement(library([partial, market]));
    expect(refreshed(waiting, "taxi").isWhole).toBe(false);
    expect(refreshed(decided(waiting, "hold", ["turn-left"]), "taxi").isWhole).toBe(true);
    expect(refreshed(decided(waiting, "cut", ["turn-left"]), "taxi").isWhole).toBe(true);
  });

  test("not before Learners have the text the owner approved", () => {
    const start = library([partial, market]);
    const rewritten = reviewed({ ...start, texts: new Map([["go", generated()]]) });
    expect(refreshed(decided(rewritten, "approve", ["go"]), "taxi").isWhole).toBe(false);
  });

  test("and stays so when an item is rewritten or added later", () => {
    const rewritten = reviewed({ ...library(), texts: new Map([["go", generated()]]) });
    expect(refreshed(decided(rewritten, "approve", ["go"]), "taxi").isWhole).toBe(true);
    expect(refreshed(withReplacement(library()), "taxi").isWhole).toBe(true);
  });
});

describe("a spot-check", () => {
  const heard = {
    ...people,
    spotChecks: {
      taxi: recordSpotCheck(taxi, people, passed),
      market: recordSpotCheck(market, people, passed),
    },
  };

  test("survives a cut and a move between packs that passed", () => {
    expect(refreshed(decided(heard, "cut", ["stop"]), "taxi").spotCheck).toEqual(passed);
    const [topic] = library([
      topicPack("taxi", "free", { all: ["go", "turn", "stop", "how-much"] }),
    ]).manifest.topics;
    if (topic === undefined) throw new TypeError("the library has no Topic");
    const moved = { ...heard, manifest: { topics: [topic] } };
    expect(refreshed(moved, "taxi").spotCheck).toEqual(passed);
  });

  test.each(["hold", "change"])(
    "survives an owner's later %s, which leaves the card",
    (decision) => {
      const { spotCheck, phrases } = refreshed(decided(heard, decision, ["stop"]), "taxi");
      expect(spotCheck).toEqual(passed);
      expect(phrases.map(({ id }) => id)).toContain("stop");
    },
  );

  test("survives the approval of a newer text that is not recorded yet", () => {
    const newer = reviewed({ ...heard, texts: new Map([["go", generated()]]) });
    expect(refreshed(decided(newer, "approve", ["go"]), "taxi").spotCheck).toEqual(passed);
  });

  test("survives a cut phrase that waits for its replacement", () => {
    const cut = decided(withReplacement(heard), "cut", ["turn"]);
    expect(refreshed(cut, "taxi").spotCheck).toEqual(passed);
  });

  test("is cleared by a card nobody has heard, and a failed one never passes for a move", () => {
    const added = topicPack("taxi", "free", { start: ["go", "turn", "new"], end: ["stop"] });
    expect(refreshed({ ...library([added]), spotChecks: heard.spotChecks }, "taxi").spotCheck).toBe(
      null,
    );
    const failed = { ...passed, passed: false };
    const spotChecks = { ...heard.spotChecks, taxi: recordSpotCheck(taxi, people, failed) };
    expect(refreshed({ ...heard, spotChecks }, "taxi").spotCheck).toEqual(failed);
  });
});

test("a card from a pack that failed its spot-check clears the check of the pack it moves to", () => {
  const [topic] = library([topicPack("taxi", "free", { all: ["go", "turn", "stop", "how-much"] })])
    .manifest.topics;
  if (topic === undefined) throw new TypeError("the library has no Topic");
  const spotChecks = {
    taxi: recordSpotCheck(taxi, people, passed),
    market: recordSpotCheck(market, people, { ...passed, passed: false }),
  };
  const moved = { ...library(), spotChecks, manifest: { topics: [topic] } };
  expect(refreshed(moved, "taxi").spotCheck).toBeNull();
});

test("a failed spot-check of an older pack does not turn into a pass", () => {
  const heardElsewhere = recordSpotCheck(taxi, people, passed);
  const failedBefore = recordSpotCheck(market, people, { ...passed, passed: false });
  const spotChecks = { taxi: failedBefore, fruit: heardElsewhere };
  expect(refreshed({ ...library(), spotChecks }, "taxi").spotCheck).toBeNull();
});

test("a Build-up comes with its publishing and leaves with a step that is cut", () => {
  const [word] = parseStudioPack(textPack()).words;
  if (word === undefined) throw new TypeError("the fixture has no word");
  const buildUp = {
    id: "build-up-go",
    steps: [{ word: word.id }, { phrase: "go" }, { phrase: "stop" }],
  };
  const withBuildUp = parseStudioPack({
    ...taxi,
    words: [word],
    buildUps: [buildUp],
  });
  const start = library([withBuildUp, market]);
  expect(refreshed(start, "taxi").buildUps).toEqual([buildUp]);
  const unpublished = { ...start, published: [{ ...withBuildUp, buildUps: [] }, market] };
  expect(refreshed(unpublished, "taxi").buildUps).toEqual([]);
  expect(refreshed(decided(start, "cut", ["go"]), "taxi").buildUps).toEqual([]);
});

test("a pack whose automated checks failed does not pass them by a refresh", () => {
  const failed = { ...taxi, automatedChecksPassed: false };
  expect(refreshed(library([failed, market]), "taxi").automatedChecksPassed).toBe(false);
});

test("a published card without an item stops the refresh, because nobody knows its Topic", () => {
  const start = library();
  const topics = start.manifest.topics.filter(({ id }) => id !== "market");
  expect(() => refreshedPacks({ ...start, manifest: { topics } })).toThrow(LostCardError);
});

describe("a Word Set", () => {
  const { words } = parseStudioPack(textPack());
  const fruit = parseStudioPack({
    ...taxi,
    id: "fruit",
    topic: undefined,
    wordSet: { title: "Fruit", note: "Said at a stall.", endsOn: "how-much" },
    phrases: [],
    words,
  });
  const start = library([fruit, market]);

  test("keeps its title, its note and the phrase it ends on in its pack", () => {
    expect(refreshed(start, "fruit").wordSet).toEqual(fruit.wordSet);
    expect(ApprovedLibrary.open(settled(start)).packOf("fruit").wordSet).toEqual(fruit.wordSet);
  });

  test("gets a new note without new audio", () => {
    const topics = start.manifest.topics.map((topic) =>
      topic.id === "fruit" ? { ...topic, wordSet: { endsOn: "how-much" } } : topic,
    );
    const pack = refreshed({ ...start, manifest: { topics } }, "fruit");
    expect(pack.wordSet).toEqual({ title: "Fruit", endsOn: "how-much" });
    expect(pack.words).toEqual(words);
  });
});

test("prices and dishes have a pack without a Topic", () => {
  const { prices, dishes } = parseStudioPack(generatedPack());
  const pack = parseStudioPack({
    ...taxi,
    id: "food",
    topic: undefined,
    phrases: [],
    prices,
    dishes,
  });
  expect(refreshed(library([pack]), "food")).toEqual(pack);
  expect(library([pack]).manifest.topics).toEqual([expect.objectContaining(topicBase)]);
});

describe("a published price", () => {
  const checked = checkPrice(fortyBaht, generatedPrice());
  if (!checked.ok) throw new TypeError("the fixture is no price");
  const { item } = checked;
  const clip = { url: "https://audio.example/forty.mp3", source: "preview" } as const;
  const published = {
    ...item,
    lines: Object.fromEntries(
      Object.entries(item.lines).map(([voice, { wordMeanings: _meanings, syllables, ...line }]) => [
        voice,
        { ...line, clip, syllables: syllables.map((each) => ({ ...each, joinsNext: false })) },
      ]),
    ),
  };
  const pack = parseStudioPack({
    ...taxi,
    id: "food",
    topic: undefined,
    phrases: [],
    prices: [published],
  });
  const start = library([pack]);
  const written = { ...start, texts: new Map([["baht-40", generatedPrice()]]) };

  test("takes the words and Word Meanings of its approved text and keeps its clips", () => {
    const [price] = refreshed(aiApproved(written), "food").prices;
    for (const voice of ["male", "female"] as const) {
      expect(price?.lines[voice]).toEqual({ ...item.lines[voice], clip });
    }
    expect(price?.lines.male?.wordMeanings).toEqual(["forty", "baht"]);
  });

  test("stays as it is until its text is approved", () => {
    expect(refreshed(written, "food").prices).toEqual(pack.prices);
  });

  test("stays as it is when the text says something else, which has to be recorded", () => {
    const line = generatedPrice().replace('"line":"', '"line":"ทั้งหมด=táng:h-mòt:l=in_total ');
    const longer = { ...start, texts: new Map([["baht-40", line]]) };
    expect(refreshed(aiApproved(longer), "food").prices).toEqual(pack.prices);
  });
});

describe("a published word", () => {
  const checked = checkWord(marketWord, generatedWord());
  if (!checked.ok) throw new TypeError("the fixture is no word");
  const { item } = checked;
  const clip = { url: "https://audio.example/market.mp3", source: "preview" } as const;
  const { male, female } = item.lines;
  const lines = { male: { ...male, clip }, female: { ...female, clip } };
  const pack = parseStudioPack({
    ...taxi,
    id: "places",
    topic: undefined,
    wordSet: { title: "Places", endsOn: "go" },
    phrases: [],
    words: [
      {
        ...item,
        meaning: "old English",
        lines: {
          male: { ...lines.male, wordMeanings: ["old"] },
          female: { ...lines.female, wordMeanings: ["old"] },
        },
      },
    ],
  });
  const start = library([pack]);
  const written = { ...start, texts: new Map([[item.id, generatedWord()]]) };

  test("takes the English of its approved text and keeps its clips", () => {
    expect(refreshed(aiApproved(written), "places").words).toEqual([{ ...item, lines }]);
  });

  test("of one voice takes the English too, and stays as it is when its text has both", () => {
    const words = pack.words.map(({ lines: { female: _hers, ...his }, ...word }) => ({
      ...word,
      lines: his,
    }));
    const alone = library([{ ...pack, words }]);
    const his = withTopic(alone, "places", (topic) => ({
      ...topic,
      items: topic.items.map((one) => (one.kind === "word" ? { ...one, voice: "male" } : one)),
    }));
    const texts = written.texts;
    const expected = [{ ...item, lines: { male: lines.male } }];
    expect(refreshed(aiApproved({ ...his, texts }), "places").words).toEqual(expected);
    expect(refreshed(aiApproved({ ...alone, texts }), "places").words).toEqual(words);
  });

  test("stays as it is until its text is approved", () => {
    expect(refreshed(written, "places").words).toEqual(pack.words);
  });

  describe("that the map makes a phrase", () => {
    const before = parseStudioPack({ ...taxi, words: pack.words });
    const scenes = taxi.topic?.scenes.map((scene) =>
      scene.id === "end" ? { ...scene, phrases: [...scene.phrases, item.id] } : scene,
    );
    const after = parseStudioPack({
      ...taxi,
      topic: { ...taxi.topic, scenes },
      phrases: [...taxi.phrases, phrase(item.id)],
    });
    const from = { ...library([after]), published: [before] };

    test("stays a word with its sound until the phrase is published", () => {
      const waiting = refreshed(from, "taxi");
      expect(waiting.words).toEqual(pack.words);
      expect(idsIn(waiting)).toEqual(idsIn(taxi));
    });

    test("leaves the words once the phrase is published", () => {
      const done = refreshed({ ...from, published: [before, after] }, "taxi");
      expect(done.words).toEqual([]);
      expect(idsIn(done)).toEqual(idsIn(after));
    });
  });
});

test("a dish gets a new kind, description and note without new audio, and loses a note that is gone", () => {
  const { dishes: plain } = parseStudioPack(generatedPack());
  const dishes = plain.map((dish) => ({ ...dish, note: "The egg is extra." }));
  const food = parseStudioPack({ ...taxi, id: "food", topic: undefined, phrases: [], dishes });
  const dishAfter = (now: Pick<DishBrief, "dishKind" | "description" | "note">) => {
    const changed = withTopic(library([food]), "food", (topic) => ({
      ...topic,
      items: topic.items.map((item) =>
        item.kind === "dish" ? { kind: "dish", id: item.id, name: item.name, ...now } : item,
      ),
    }));
    return refreshed(changed, "food").dishes[0];
  };
  const description = "Rice porridge with chicken";
  const note = "The ginger is extra.";
  const now = { ...plain[0], kind: "noodles", description };
  expect(dishAfter({ dishKind: "noodles", description, note })).toEqual({ ...now, note });
  expect(dishAfter({ dishKind: "noodles", description })).toEqual(now);
});

test("only a culture note confirmed word for word leaves the map", () => {
  const note = { title: "Hello", text: "People smile a lot." };
  const confirmed = { reviewer: "AB", date: "2027-01-08", textHash: cultureNoteHash(note) };
  expect(confirmedNotes([note])).toEqual([]);
  expect(confirmedNotes([{ ...note, confirmed }])).toEqual([note]);
  const changed = { ...note, text: "Nobody smiles.", confirmed };
  expect(() => confirmedNotes([changed])).toThrow(StaleConfirmationError);
  expect(() => confirmedNotes([changed])).toThrow(cultureNoteHash(changed));
});
