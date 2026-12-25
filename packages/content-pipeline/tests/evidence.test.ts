import { parseStudioPack } from "@streetthai/content";
import { describe, expect, test } from "vitest";
import {
  aiApprovals,
  evidenceDoubts,
  gatherEvidence,
  libraryItems,
  linesToRead,
  saidWords,
  takeSecondReads,
} from "../index.ts";
import { generated, generatedDish, textPack } from "./builders.ts";
import {
  day,
  gateProblems,
  aiApproved,
  libraryOf,
  reviewed,
  secondRead,
} from "./library-builders.ts";

const start = libraryOf(parseStudioPack(textPack()));
const swapped = "จอด=jɔ̀ɔt:l ตลาด=dtà:l-làat:l *";

const market = { ...start, texts: new Map([["joke", generatedDish({ line: swapped })]]) };

describe("the dictionary", () => {
  test("agrees with a word spelled as it is, or made of words it has", () => {
    const words = { ตลาด: ["dtà-làat"], นัด: ["nát"], ตลาดนัด: [], ครับ: ["kráp"], ค่ะ: ["kâ"] };
    const card = dishSaying("ตลาดนัด=dtà:l-làat:l-nát:h *");
    expect(evidenceDoubts(card, { words, lines: {} })).toEqual({ serious: [], small: [] });
  });

  test("holds a word with another tone, another length or nobody's look, and notes an unknown one", () => {
    const said = dishSaying("ตลาด=dtà:l-làat:l *");
    const particles = { ครับ: ["kráp"], ค่ะ: ["kâ"] };
    const doubts = (readings?: readonly string[]) =>
      evidenceDoubts(said, {
        words: { ...particles, ...(readings === undefined ? {} : { ตลาด: readings }) },
        lines: {},
      });
    expect(doubts(["dtà-làat"])).toEqual({ serious: [], small: [] });
    expect(doubts(["dtà-lâat"]).serious).toHaveLength(1);
    expect(doubts(["dtà-làt"]).serious).toHaveLength(1);
    expect(doubts().serious).toEqual(['Nobody looked "ตลาด" up yet. Run content:evidence.']);
    expect(doubts([])).toMatchObject({ serious: [], small: [expect.stringContaining("ตลาด")] });
  });

  test("a word it spells otherwise holds the item, and stops a stored approval", () => {
    const approved = aiApproved(start);
    expect(gateProblems(approved)).toEqual([]);
    const words = { ...approved.evidence.words, ครับ: ["krâp"] };
    const doubtful = { ...approved, evidence: { ...approved.evidence, words } };
    expect(gateProblems(doubtful)).toHaveLength(4);
    expect(aiApprovals(doubtful, day)["joke"]).toMatchObject({ verdict: "hold", risk: "high" });
  });
});

describe("gathering the evidence", () => {
  test("keeps the readings of the library's words and nothing else of the dictionary", async () => {
    const { words } = await gatherEvidence(market, {
      dictionary: linesOf([
        entry("ตลาด", [["Paiboon"], "dtà-làat"], [["Royal Institute"], "talat"]),
        entry("ปลา", [["Paiboon"], "bplaa"]),
      ]),
      subtitles: linesOf([]),
    });
    expect(words["ตลาด"]).toEqual(["dtà-làat"]);
    expect(Object.keys(words)).not.toContain("ปลา");
    expect(words["จอด"]).toEqual([]);
  });

  test("counts a line without spaces and particle, whole and inside another", async () => {
    const { lines } = await gatherEvidence(market, {
      dictionary: linesOf([]),
      subtitles: linesOf(["จอด ตลาดครับ", "ไปจอดตลาดนะ", "ตลาด"]),
    });
    expect(lines["จอดตลาด"]).toEqual({ whole: 1, within: 2, commonerOrder: null });
  });

  test("names another order only when it is said often and far more often", async () => {
    expect(await orderSaid(19)).toBeNull();
    expect(await orderSaid(20)).toBe("ตลาด จอด");
  });

  test("a commoner order is a small doubt, because subtitles are a sign and no proof", () => {
    const library = reviewed(market);
    const lines = { จอดตลาด: { whole: 0, within: 0, commonerOrder: "ตลาด จอด" } };
    const { joke } = aiApprovals({ ...library, evidence: { ...library.evidence, lines } }, day);
    expect(joke).toMatchObject({ verdict: "approve", risk: "medium" });
  });
});

describe("the second readers", () => {
  test("must both have read exactly this text", () => {
    const missing = { ...aiApproved(start), secondReads: {} };
    expect(gateProblems(missing)[0]).toMatch(/Street reader .* has not .*Gemini 4 Neon\) has not/);
    const changed = { ...aiApproved(start), texts: new Map([["stop-here", generated()]]) };
    expect(gateProblems(changed)).toEqual(["stop-here: AI has not approved this text."]);
  });

  test.each([
    ["21222", "approve", "medium"],
    ["21221", "hold", "high"],
    ["20222", "hold", "high"],
  ])("one who gives %s makes the item %s", (marks, verdict, risk) => {
    const read = secondRead(reviewed(start), marks, "The word is stiff.");
    const { joke } = aiApprovals(read, day);
    expect(joke).toMatchObject({ verdict, risk });
    expect(joke?.reasons).toContain("Blind reader (Gemini 4 Neon), line: The word is stiff.");
  });

  test("one who fails a text holds it, whatever the other says", () => {
    const library = reviewed(start);
    const [street, gemini] = library.secondReads["joke"] ?? [];
    if (street === undefined || gemini === undefined) throw new TypeError("nobody read the dish");
    const failed = { ...gemini, lines: [{ marks: "02222", problem: "It says another thing." }] };
    const reads = { ...library.secondReads, joke: [street, failed] };
    expect(aiApprovals({ ...library, secondReads: reads }, day)["joke"]?.verdict).toBe("hold");
  });

  test("get every line under a code of its exact text, and no line twice", () => {
    const lines = linesToRead(start, "gemini", ["draft"]);
    expect(lines).toHaveLength(6);
    const hash = libraryItems(start).find(({ id }) => id === "stop-here")?.hash ?? "";
    const own = lines.filter(({ code }) => code.startsWith(hash.slice(0, 6)));
    expect(own.map(({ code }) => code.slice(-2))).toEqual([".0", ".1", ".2"]);
    expect(own.map(({ meaning }) => meaning)).toEqual([
      "Please stop at the market.",
      "By the market?",
      "By the market?",
    ]);
    expect(own[0]?.thai).toMatch(/ \[ครับ \/ ค่ะ\]$/);
    expect(linesToRead(reviewed(start), "gemini", ["draft"])).toEqual([]);
  });

  test("never get a line on an allergy", () => {
    const tip = "Say what you are allergic to.";
    const library = { ...start, texts: new Map([["stop-here", generated({ tip })]]) };
    expect(linesToRead(library, "gemini", ["draft"])).toHaveLength(3);
  });

  test("hand in marks for whole items of the library as it is now", () => {
    const lines = linesToRead(start, "street", ["draft"]);
    const marks = Object.fromEntries(lines.map(({ code }) => [code, "22222"]));
    const taken = takeSecondReads(start, answer({ marks }));
    expect(Object.keys(taken)).toEqual(["baht-40", "joke", "politely", "stop-here"]);
    expect(taken["stop-here"]?.[0]?.lines).toHaveLength(3);
    const [one = ""] = Object.keys(marks).filter((code) => code.endsWith(".1"));
    const { [one]: _, ...fewer } = marks;
    expect(() => takeSecondReads(start, answer({ marks: fewer }))).toThrow(/has no marks/);
    const unknown = { ...marks, "000000.0": "22222" };
    expect(() => takeSecondReads(start, answer({ marks: unknown }))).toThrow(/no text of the/);
    const low = { ...marks, [one]: "12222" };
    expect(() => takeSecondReads(start, answer({ marks: low }))).toThrow(/needs a problem/);
    const problems = { [one]: "It is stiff." };
    expect(() => takeSecondReads(start, answer({ marks, problems }))).toThrow(/needs a problem/);
  });
});

test("a line is divided into its words, whose syllables may share a letter", () => {
  const { male } = dishSaying(swapped).sentences;
  expect(saidWords(male).map(({ thai }) => thai)).toEqual(["จอด", "ตลาด", "ครับ"]);
});

/** The dish of the library with another line. */
function dishSaying(line: string) {
  const texts = new Map([["joke", generatedDish({ line })]]);
  const card = libraryItems({ ...start, texts }).find(({ id }) => id === "joke")?.card;
  if (card === undefined || !("slug" in card)) throw new TypeError("no dish");
  return card;
}

function answer(given: object): string {
  return JSON.stringify({ reader: "street", date: day, marks: {}, problems: {}, ...given });
}

function entry(word: string, ...readings: readonly (readonly [readonly string[], string])[]) {
  return JSON.stringify({
    word,
    sounds: readings.map(([tags, roman]) => ({ raw_tags: tags, roman })),
  });
}

async function* linesOf(lines: readonly string[]): AsyncGenerator<string> {
  yield* lines;
}

/** The other order the evidence names after subtitles say it `times` times. */
async function orderSaid(times: number) {
  const said = Array.from({ length: times }, () => "ตลาดจอด");
  const sources = { dictionary: linesOf([]), subtitles: linesOf(["จอดตลาด", ...said]) };
  return (await gatherEvidence(market, sources)).lines["จอดตลาด"]?.commonerOrder;
}
