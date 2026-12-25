import {
  buildModes,
  checkLibrary,
  createContentCatalog,
  LibraryError,
  libraryFrom,
  parseStudioPack,
  type StudioPack,
} from "@streetthai/content";
import { describe, expect, test } from "vitest";
import {
  aiApprovals,
  aiApprovalsSchema,
  ApprovedLibrary,
  libraryItems,
  liveDoubts,
  publishPack,
  recordSpotCheck,
  refreshedPacks,
  safetyDoubts,
  SpotCheckRefusedError,
  toneEvidence,
  type Library,
} from "../index.ts";
import { explain, generated, generatedDish, generatedPack, textPack } from "./builders.ts";
import {
  aiApproved,
  day,
  decided,
  fullScores,
  libraryOf,
  reviewed,
  settled,
} from "./library-builders.ts";

const start = libraryOf(parseStudioPack(textPack()));
const passed = { passed: true, reviewer: "AB", date: "2027-02-01" };

describe("an AI approval", () => {
  test("is its own record, with the exact text, the scores and the reviewers", () => {
    const { aiApprovals: records, decisions, nativeVerdicts, spotChecks } = aiApproved(start);
    expect(records["joke"]).toEqual({
      textHash: libraryItems(start).find(({ id }) => id === "joke")?.hash,
      verdict: "approve",
      risk: "low",
      reasons: [],
      scores: fullScores,
      reviewers: [
        "Text and tone checks",
        "Dictionary (Wiktionary) and film subtitles (OpenSubtitles)",
        "Blind reviewer (Claude Opus)",
        "Street reader (Claude Sonnet 5.6)",
        "Blind reader (Gemini 4 Neon)",
      ],
      date: day,
    });
    expect([decisions, nativeVerdicts, spotChecks]).toEqual([{}, [], {}]);
  });

  test("is not made for a text nobody reviewed, or an item the owner held or cut", () => {
    expect(aiApprovals(start, day)).toEqual({});
    expect(aiApprovals({ ...reviewed(start), secondReads: {} }, day)).toEqual({});
    const ready = decided(decided(reviewed(start), "hold", ["joke"]), "cut", ["baht-40"]);
    expect(Object.keys(aiApprovals(ready, day))).toEqual(["politely", "stop-here"]);
  });

  test("keeps its date while it would say the same", () => {
    const library = aiApproved(start);
    expect(aiApprovals(library, "2027-03-01")).toEqual(library.aiApprovals);
    const weaker = reviewed(library, { ...fullScores, brevity: 1 });
    expect(aiApprovals(weaker, "2027-03-01")["joke"]?.date).toBe("2027-03-01");
  });

  test("can neither hide a high risk nor hold without a reason", () => {
    const { joke } = aiApproved(start).aiApprovals;
    expect(aiApprovalsSchema.safeParse({ joke }).success).toBe(true);
    expect(aiApprovalsSchema.safeParse({ joke: { ...joke, risk: "high" } }).success).toBe(false);
    expect(aiApprovalsSchema.safeParse({ joke: { ...joke, verdict: "hold" } }).success).toBe(false);
  });

  test("holds a tone the letters contradict, unless a dictionary confirms it", () => {
    const [proven] = toneEvidence;
    expect(proven?.source.url).toMatch(/^https:\/\//);
    const confirmed = dishSaying("แบงก์=bɛ́ng:h *");
    expect(confirmed.aiApprovals["joke"]).toMatchObject({ verdict: "approve", risk: "medium" });
    const unknown = dishSaying("จอด=jɔ́ɔt:h *");
    expect(unknown.aiApprovals["joke"]).toMatchObject({ verdict: "hold", risk: "high" });
    expect(() => decided(confirmed, "approve", ["joke"])).toThrow(/no native speaker/);
  });
});

test("a dictionary reading says exactly the tones it is there to confirm", () => {
  const marks = { "\u0300": "low", "\u0302": "falling", "\u0301": "high", "\u030C": "rising" };
  const tonesIn = (reading: string) =>
    reading.split("-").map((syllable) => {
      const letters = [...syllable.normalize("NFD")];
      return Object.entries(marks).find(([mark]) => letters.includes(mark))?.[1] ?? "mid";
    });
  expect(toneEvidence.map(({ word, source }) => [word, tonesIn(source.reading)])).toEqual(
    toneEvidence.map(({ word, tones }) => [word, tones]),
  );
});

describe("a line that could hurt somebody", () => {
  test("on medicine or danger waits until its facts are checked in exactly this text", () => {
    const { card: medicine, hash } = cardWith({ tip: "Ask the pharmacist." });
    const fact = { claim: "The line names a pharmacist only.", source: null };
    const check = { id: "stop-here", textHash: hash, facts: [fact], date: day } as const;
    expect(safetyDoubts("stop-here", medicine, [])).toHaveLength(1);
    expect(safetyDoubts("stop-here", medicine, [check])).toEqual([]);
    const other = cardWith({ tip: "Ask the pharmacist twice." }).card;
    expect(safetyDoubts("stop-here", other, [check])).toHaveLength(1);
  });

  test("on an allergy is never approved by AI, whatever was checked", () => {
    const { card: allergy, hash } = cardWith({ tip: "Say what you are allergic to." });
    const fact = { claim: "It claims nothing.", source: null };
    const check = { id: "stop-here", textHash: hash, facts: [fact], date: day } as const;
    expect(safetyDoubts("stop-here", allergy, [check])).toEqual([
      "It is about an allergy. AI never writes or approves such a line.",
    ]);
  });

  test("is found in the Thai when the English hides it", () => {
    const thai = cardWith({ line: explain("ไข้=kâi:f *") }).card;
    expect(safetyDoubts("stop-here", thai, [])).toHaveLength(1);
  });

  test("is not every line", () => {
    expect(safetyDoubts("stop-here", cardWith({}).card, [])).toEqual([]);
  });
});

describe("a live build", () => {
  test("never gets a pack that only AI approved, while testers do", async () => {
    const library = aiApproved(start);
    const published = await publish(library);
    expect(published.spotCheck).toBeNull();
    expect(phrasesIn("live", published)).toEqual([]);
    expect(phrasesIn("user-testing", published)).toEqual(["stop-here"]);
    expect(() => checkLibrary("live", [published])).toThrow(LibraryError);
    for (const mode of buildModes.filter((each) => each !== "live")) {
      expect(problemsOf(() => checkLibrary(mode, [published]))).not.toContain("cannot go live");
    }
  });

  test("cannot be opened by a passed spot-check of texts that only AI approved", async () => {
    const library = aiApproved(start);
    const published = await publish(library);
    expect(liveDoubts(published, library)).toHaveLength(8);
    expect(() => recordSpotCheck(published, library, passed)).toThrow(SpotCheckRefusedError);
    const byOwner = decided(library);
    expect(() => recordSpotCheck(published, byOwner, passed)).toThrow(/joke must be read/);
    const failed = recordSpotCheck(published, library, { ...passed, passed: false });
    const [closed] = refreshedPacks({
      ...library,
      published: [published],
      spotChecks: { draft: failed },
    });
    expect(phrasesIn("live", closed)).toEqual([]);
  });

  test("opens once the owner approved every text, the native speaker read it, and heard it", async () => {
    const library = settled(aiApproved(start));
    const published = await publish(library);
    const spotChecks = { draft: recordSpotCheck(published, library, passed) };
    const heard = { ...library, published: [published], spotChecks };
    expect(phrasesIn("live", refreshedPacks(heard)[0])).toEqual(["stop-here"]);
  });

  test("shows testers generated cards, never audited ones, after an AI approval", async () => {
    const { phrases, prices, dishes, words } = await publish(aiApproved(start));
    const statuses = [...phrases, ...prices, ...dishes, ...words].map(({ status }) => status);
    expect(new Set(statuses)).toEqual(new Set(["generated"]));
  });
});

/** An AI approval of a library whose dish says `line`. */
function dishSaying(line: string): Library {
  return aiApproved({ ...start, texts: new Map([["joke", generatedDish({ line })]]) });
}

/** The phrase of the library with another text. */
function cardWith(overrides: Record<string, unknown>) {
  const texts = new Map([["stop-here", generated(overrides)]]);
  const item = libraryItems({ ...start, texts }).find(({ id }) => id === "stop-here");
  if (item?.card === undefined || item.hash === undefined) throw new TypeError("no text");
  return { card: item.card, hash: item.hash };
}

async function publish(library: Library): Promise<StudioPack> {
  return publishPack(
    {
      library: ApprovedLibrary.open(library),
      draft: parseStudioPack(generatedPack()),
      publicBaseUrl: "https://audio.streetthai.test",
    },
    { readClip: async () => new Uint8Array([1]), upload: async () => {} },
  );
}

function phrasesIn(mode: (typeof buildModes)[number], pack: StudioPack | undefined) {
  const catalog = createContentCatalog(mode, libraryFrom(pack === undefined ? [] : [pack]));
  return catalog.phrases.map(({ id }) => id);
}

function problemsOf(check: () => void): string {
  try {
    check();
    return "";
  } catch (error) {
    return String(error);
  }
}
