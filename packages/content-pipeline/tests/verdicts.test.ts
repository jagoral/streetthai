import { parseStudioPack, type StudioPack, type Voice } from "@streetthai/content";
import { describe, expect, test } from "vitest";
import {
  chatCuts,
  decisionsSchema,
  ExportRefusedError,
  libraryItems,
  liveDoubts,
  missingFromNativeList,
  nativeList,
  nativePage,
  nativeVerdicts,
  ownerPage,
  refusedClips,
  type Library,
} from "../index.ts";
import { generatedDish, textPack } from "./builders.ts";
import {
  day,
  decide,
  decided,
  decisionFile,
  fullScores,
  gateProblems,
  libraryOf,
  listed,
  read,
  reviewed,
  settled,
} from "./library-builders.ts";

const start = libraryOf(parseStudioPack(textPack()));
const ready = listed(reviewed(start));

describe("the owner's decisions", () => {
  test("are recorded with the words the owner saw", () => {
    const decisions = decide(ready, decisionFile(ready, "approve", ["joke"]));
    expect(decisions).toEqual({
      joke: {
        decision: "approve",
        textHash: libraryItems(ready).find(({ id }) => id === "joke")?.hash,
        note: "As agreed.",
        said: [
          "Meaning: Joke",
          "He says: ครับ",
          "He says, Sound Spelling: kráp",
          "She says: ค่ะ",
          "She says, Sound Spelling: kâ",
        ],
        date: day,
      },
    });
  });

  test("a page built before the library changed is refused as a whole", () => {
    const stale = decisionFile(ready);
    const changed = reviewed({ ...ready, texts: new Map([["joke", generatedDish()]]) });
    expect(() => decide(changed, stale)).toThrow(ExportRefusedError);
    expect(() => decide(changed, stale)).toThrow(/changed after this page was built/);
  });

  test("a text that is not on the page is refused, even under the right page", () => {
    const file = decisionFile(ready, "approve", ["joke"]);
    const decisions = file.decisions.map((each) => ({ ...each, textHash: "0".repeat(64) }));
    expect(() => decide(ready, { ...file, decisions })).toThrow(/joke is not on this page/);
    const unknown = file.decisions.map((each) => ({ ...each, id: "jok" }));
    expect(() => decide(ready, { ...file, decisions: unknown })).toThrow(ExportRefusedError);
  });

  test("an approval of a text the blind reviewer has not read is refused", () => {
    expect(() => decided(start)).toThrow(/The blind reviewer has not read this text/);
  });

  test("an approval of a text the native speaker refused is refused", () => {
    const refused = read(ready, { refused: ["joke"] });
    expect(() => decided(refused, "approve", ["joke"])).toThrow(/The native speaker refused/);
    expect(() => decided(refused, "hold", ["joke"])).not.toThrow();
  });

  test("a change needs a note", () => {
    const file = decisionFile(ready, "change", ["joke"]);
    const decisions = file.decisions.map((each) => ({ ...each, note: null }));
    expect(() => decide(ready, { ...file, decisions })).toThrow(/needs a note/);
  });

  test("a native speaker's file is not taken for the owner's", () => {
    expect(() => decide(ready, { ...decisionFile(ready), kind: "native-verdicts" })).toThrow(
      ExportRefusedError,
    );
  });

  test("a changed text shows the old words beside the new ones", () => {
    const changed = { ...settled(start), texts: new Map([["joke", generatedDish()]]) };
    const joke = entries(changed).find(({ id }) => id === "joke");
    expect(joke).toMatchObject({
      state: "undecided",
      old: expect.arrayContaining(["He says: ครับ"]),
    });
    expect(joke?.line?.thai).not.toBe("ครับ");
  });

  test("a changed tip or reply shows the old text too", () => {
    const [published] = start.published;
    const [card] = published?.phrases ?? [];
    if (published === undefined || card === undefined) throw new TypeError("no phrase");
    const changedTip = { ...published, phrases: [{ ...card, tip: "Say it late." }] };
    const before = decided(ready, "approve", ["stop-here"]);
    const phrase = entries({ ...before, published: [changedTip] }).find(
      ({ id }) => id === "stop-here",
    );
    expect(phrase).toMatchObject({ tip: "Say it late.", state: "undecided" });
    expect(phrase?.old).toContain("Tip: Say it early.");
  });

  test("a file that decides an item twice is refused", () => {
    const file = decisionFile(ready, "approve", ["joke"]);
    const decisions = [...file.decisions, ...file.decisions];
    expect(() => decide(ready, { ...file, decisions })).toThrow(/there twice/);
  });
});

describe("what the owner cut in a chat", () => {
  const said = { thread: "Plans", question: "May this phrase go?", answer: "Ok" };
  const file = (changes: object = {}) =>
    JSON.stringify({ kind: "owner-chat", date: day, ...said, cut: ["stop-here"], ...changes });
  const record = {
    decision: "cut",
    textHash: null,
    note: null,
    said: null,
    date: day,
    chat: said,
  } as const;

  test("is recorded in their own words, and never as a page they read", () => {
    const { decisions } = decided(ready, "hold", ["joke"]);
    const cut = chatCuts({ ...ready, decisions }, file());
    expect(cut).toEqual({ joke: decisions["joke"], "stop-here": record });
    expect(decisionsSchema.parse(cut)).toEqual(cut);
    const [topic] = nativePage({ ...ready, decisions: cut }).topics;
    expect(topic?.items.map(({ id }) => id)).not.toContain("stop-here");
  });

  test("can be nothing but a cut, of a phrase or a dish of the library", () => {
    expect(chatCuts(ready, file({ cut: ["joke"] }))).toMatchObject({ joke: record });
    expect(() => chatCuts(ready, file({ cut: ["nobody-knows"] }))).toThrow(/is no phrase or dish/);
    expect(() => chatCuts(ready, file({ decision: "approve" }))).toThrow(ExportRefusedError);
    expect(() => chatCuts(ready, file({ answer: " " }))).toThrow(ExportRefusedError);
    expect(() => chatCuts(ready, JSON.stringify(decisionFile(ready, "cut")))).toThrow(
      ExportRefusedError,
    );
    expect(() => decide(ready, JSON.parse(file()))).toThrow(ExportRefusedError);
  });

  test.each([
    { decision: "approve" },
    { decision: "hold" },
    { textHash: "a".repeat(64) },
    { said: ["Meaning: Stop"] },
  ])("is refused in the records when somebody writes %o by hand", (change) => {
    expect(decisionsSchema.safeParse({ "stop-here": { ...record, ...change } }).success).toBe(
      false,
    );
  });
});

describe("the native speaker's verdicts", () => {
  test("an old file cannot turn a no into a yes", () => {
    const { nativeVerdicts: yes } = read(ready, { only: ["joke"] });
    const refused = read(ready, { refused: ["joke"], only: ["joke"] });
    const verdicts = yes.map(({ id, textHash, marks, replyMeanings, clips, note }) => ({
      id,
      textHash,
      marks,
      replyMeanings,
      clips,
      note,
    }));
    const old = JSON.stringify({ kind: "native-verdicts", reader: "AB", date: day, verdicts });
    const { verdicts: after, remarks } = nativeVerdicts(refused, old);
    expect(itemOf({ ...ready, nativeVerdicts: after }, "joke")?.isRefused).toBe(true);
    expect(remarks).toEqual([
      expect.stringMatching(/AB finds the text of joke right, .* It stands/),
    ]);
  });

  test("a verdict on a text that changed since is left out, and its note is not lost", () => {
    const [joke] = nativePage(ready)
      .topics.flatMap(({ items }) => items)
      .filter(({ id }) => id === "joke");
    const marks = { thai: "ok", soundSpelling: "ok", tip: "ok" };
    const verdicts = [
      {
        id: "joke",
        textHash: joke?.textHash,
        marks,
        replyMeanings: null,
        clips: [],
        note: "Funny!",
      },
    ];
    const file = JSON.stringify({ kind: "native-verdicts", reader: "AB", date: day, verdicts });
    expect(nativeVerdicts(ready, file).verdicts).toHaveLength(1);
    const changed = { ...ready, texts: new Map([["joke", generatedDish()]]) };
    expect(nativeVerdicts(changed, file)).toEqual({
      verdicts: [],
      remarks: ["joke changed after it was read. Funny!"],
    });
  });

  test("a file that comes twice is recorded once", () => {
    const once = read(ready, { only: ["joke"] });
    const again = { ...ready, nativeVerdicts: once.nativeVerdicts };
    const [verdict] = once.nativeVerdicts;
    if (verdict === undefined) throw new TypeError("nothing was read");
    const { id, textHash, marks, replyMeanings, clips, note } = verdict;
    const verdicts = [{ id, textHash, marks, replyMeanings, clips, note }];
    const file = { kind: "native-verdicts", reader: "AB", date: "2027-02-01", verdicts, work: {} };
    expect(nativeVerdicts(again, JSON.stringify(file))).toEqual({
      verdicts: once.nativeVerdicts,
      remarks: [],
    });
  });

  test("a text whose Sound Spelling nobody read stays on the page and closes a live build", () => {
    const [pack] = ready.published;
    if (pack === undefined) throw new TypeError("there is no pack");
    const friend = read(ready, { withoutSpelling: true, reader: "Nok" });
    expect(unreadIds(friend)).toHaveLength(4);
    expect(liveDoubts(pack, friend).join("\n")).toMatch(/joke must be read by the native speaker/);

    const both = decided(read(friend));
    expect(unreadIds(both)).toEqual([]);
    expect(liveDoubts(pack, both)).toEqual([]);
  });

  test("a doubtful recording stays on the page until somebody hears it", () => {
    const id = "word-hat";
    const pack = withClips(parseStudioPack(textPack()));
    const dishes = pack.dishes.map((dish) => ({ ...dish, slug: id }));
    const library = listed(reviewed(libraryOf({ ...pack, dishes })));
    const unheard = read(library);
    expect(unreadIds(unheard)).toEqual([id]);
    expect(unreadIds(read(library, { wrongClips: [id] }))).toEqual([]);
  });

  test("two readers who refuse different parts are both heard", () => {
    const first = read(ready, { only: ["joke"], refused: ["joke"], reader: "AB" });
    const [verdict] = first.nativeVerdicts;
    if (verdict === undefined) throw new TypeError("nothing was read");
    const { id, textHash, clips } = verdict;
    const marks = { thai: "ok", soundSpelling: "no", tip: "ok" };
    const verdicts = [{ id, textHash, marks, replyMeanings: null, clips, note: null }];
    const file = { kind: "native-verdicts", reader: "Nok", date: day, verdicts };
    const both = { ...ready, nativeVerdicts: nativeVerdicts(first, JSON.stringify(file)).verdicts };
    expect(itemOf(both, "joke")?.native?.marks).toEqual({ ...marks, thai: "no" });
  });

  test("a tone that a second reader refuses is no exception any more", () => {
    const odd = oddTone();
    const yes = read(odd, { only: ["joke"] });
    expect(itemOf(yes, "joke")?.tones).toEqual([]);
    const [verdict] = yes.nativeVerdicts;
    if (verdict === undefined) throw new TypeError("nothing was read");
    const refused = { ...verdict, marks: { ...verdict.marks, soundSpelling: "no" as const } };
    const both = { ...yes, nativeVerdicts: [verdict, { ...refused, confirmedTones: [] }] };
    expect(itemOf(both, "joke")?.tones).toHaveLength(1);
  });

  test("a refused recording closes a live build, but refuses no text", () => {
    const pack = withClips(parseStudioPack(textPack()));
    const library = listed(reviewed(libraryOf(pack)));
    const heard = decided(read(library, { wrongClips: ["joke"] }));
    expect([...refusedClips(heard.nativeVerdicts).values()].map(({ id }) => id)).toContain("joke");
    expect(liveDoubts(pack, heard)).toEqual([expect.stringMatching(/^joke has a recording/)]);
  });

  test("only a yes to the Thai and its Sound Spelling confirms a tone the letters contradict", () => {
    const odd = oddTone();
    expect(gateProblems(decidedAnyway(odd))).toEqual(
      expect.arrayContaining([expect.stringContaining("has not confirmed")]),
    );
    expect(() => decided(odd)).toThrow(/no native speaker has confirmed it/);

    const no = read(odd, { refused: ["joke"] });
    expect(no.nativeVerdicts.flatMap(({ confirmedTones }) => confirmedTones)).toEqual([]);
    const yes = read(odd);
    expect(yes.nativeVerdicts.flatMap(({ confirmedTones }) => confirmedTones)).toHaveLength(1);
    expect(gateProblems(decided(yes))).toEqual([]);
  });

  test("the page holds only what is still to read", () => {
    const before = unreadIds(ready);
    expect(before).toHaveLength(4);
    expect(unreadIds(read(ready, { only: ["joke"] }))).toEqual(
      before.filter((id) => id !== "joke"),
    );
  });
});

describe("the native speaker's list", () => {
  const sampled = sampleLibrary(20);

  test("draws a fifth of the items that are on it for no other reason, always the same", () => {
    const { required } = nativeList(sampled);
    expect(Object.values(required)).toEqual(Array.from({ length: 4 }, () => ["sample"]));
    expect(nativeList(listed(sampled)).required).toEqual(required);
    expect(missingFromNativeList(listed(sampled))).toEqual([]);
  });

  test("holds free phrases, reactions, words, Build-up steps and what the reviewer failed", () => {
    const [topic] = start.manifest.topics;
    if (topic === undefined) throw new TypeError("the fixture has no Topic");
    const topics = [{ ...topic, nativeReads: "sample" as const }];
    const weak = { ...fullScores, meaning: 0 };
    const { required } = nativeList(reviewed({ ...start, manifest: { topics } }, weak));
    expect(required["stop-here"]).toContain("free");
    expect(required["politely"]).toContain("single word");
    expect(required["joke"]).toContain("blind reviewer");
  });

  test("an error in a sampled line adds the whole Topic", () => {
    const list = listed(sampled);
    const [first] = Object.keys(list.nativeList.required);
    if (first === undefined) throw new TypeError("nothing was sampled");
    expect(Object.keys(nativeList(read(list, { refused: [first] })).required)).toHaveLength(20);
    expect(Object.keys(nativeList(read(list)).required)).toHaveLength(4);
  });

  test("an item never leaves it, and a cut one is replaced in the sample", () => {
    const list = listed(reviewed(sampled));
    const [first] = Object.keys(list.nativeList.required);
    if (first === undefined) throw new TypeError("nothing was sampled");
    const after = Object.keys(nativeList(decided(list, "cut", [first])).required);
    expect(after).toContain(first);
    expect(after.length).toBeGreaterThanOrEqual(4);
  });
});

function entries(library: Library) {
  return ownerPage(library).topics.flatMap(({ items }) => items);
}

function itemOf(library: Library, id: string) {
  return libraryItems(library).find((item) => item.id === id);
}

function unreadIds(library: Library): readonly string[] {
  return nativePage(library).topics.flatMap(({ items }) => items.map(({ id }) => id));
}

function clipOf(voice: Voice) {
  return { url: `https://audio.example/${voice}.mp3`, source: "preview" } as const;
}

/** The pack with a recording of each dish in both voices. */
function withClips(pack: StudioPack): StudioPack {
  return {
    ...pack,
    dishes: pack.dishes.map((dish) => ({
      ...dish,
      sentences: {
        male: { ...dish.sentences.male, clip: clipOf("male") },
        female: { ...dish.sentences.female, clip: clipOf("female") },
      },
    })),
  };
}

function sampleLibrary(count: number): Library {
  const { dishes } = textPack();
  const many = Array.from({ length: count }, (_, index) =>
    dishes.map((dish) => ({ ...dish, slug: `dish-${index}` })),
  ).flat();
  const library = libraryOf(
    parseStudioPack(
      textPack({ topic: undefined, phrases: [], prices: [], words: [], dishes: many }),
    ),
  );
  const topics = library.manifest.topics.map((topic) => ({
    ...topic,
    nativeReads: "sample" as const,
  }));
  return { ...library, manifest: { topics } };
}

function oddTone(): Library {
  const line = "มิเตอร์=mí:h-dtə̂ə:f *";
  return listed(reviewed({ ...start, texts: new Map([["joke", generatedDish({ line })]]) }));
}

function decidedAnyway(library: Library): Library {
  const decisions = libraryItems(library).map(
    ({ id, hash }) =>
      [
        id,
        { decision: "approve", textHash: hash ?? null, note: null, said: null, date: day },
      ] as const,
  );
  return { ...library, decisions: Object.fromEntries(decisions) };
}
