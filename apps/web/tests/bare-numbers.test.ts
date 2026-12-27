import type { PriceItem } from "@streetthai/content";
import { expect, test } from "vitest";
import { drillPrices, pricesForRun } from "../src/features/price-drill/bare-numbers.ts";
import { drillLength, questionsInTurns } from "../src/features/price-drill/price-questions.ts";
import {
  answerPrice,
  keepTurns,
  nextPrice,
  startTurns,
  type PriceTurns,
} from "../src/features/price-drill/price-turns.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { catalog, committedDrillPrices, committedPrices } from "./committed-prices.ts";
import { randomFrom } from "./random-from.ts";

const bare = ["word-twenty", "word-sixty"];
const inSentence = ["baht-20", "baht-60"];

test("a run opens with the bare numbers 20 and 60, then says them in a sentence, and stays at fifteen", () => {
  const sentences = new Set<string>();
  for (let seed = 1; seed <= 100; seed += 1) {
    const random = () => randomFrom(seed * 20_000_003);
    for (const run of [
      questionsInTurns(committedDrillPrices, "male", random()),
      questionsInTurns(committedDrillPrices, "female", random()),
    ]) {
      const ids = run.map(({ id }) => id);
      expect(ids).toHaveLength(drillLength);
      expect(ids.slice(0, 2)).toEqual(bare);
      expect(ids.slice(2, 4).toSorted()).toEqual(inSentence);
      expect(new Set(ids).size).toBe(drillLength);
      sentences.add(ids.slice(2, 4).join());
    }
  }
  expect(sentences.size, "the ear decides which sentence comes first").toBe(2);
});

test("a bare number is the word of its Word Set in both voices, with the amounts of a price beside it", async () => {
  const twentyWord = await wordOf("numbers", "word-twenty");
  const sixtyWord = await wordOf("building-numbers", "word-sixty");
  for (const voice of ["female", "male"] as const) {
    const other = voice === "male" ? "female" : "male";
    const [twenty] = questionsInTurns(committedDrillPrices, voice, randomFrom(3));
    const [, sixty] = questionsInTurns(committedDrillPrices, other, randomFrom(3));
    for (const [question, word, amount] of [
      [twenty, twentyWord, 20],
      [sixty, sixtyWord, 60],
    ] as const) {
      const line = word?.lines[voice];
      expect(line?.clip?.url).toBeDefined();
      expect(question).toMatchObject({
        id: word?.id,
        amount,
        voice,
        line,
        clipUrl: line?.clip?.url,
      });
    }
    expect([twenty?.options, sixty?.options].every((options) => options?.length === 4)).toBe(true);
    expect(sixty?.options, "16 and 60 always stand together").toContain(16);
  }
});

test("once a run ended with both bare numbers right, the next one of this visit starts with a sentence", () => {
  const memory = createStageMemory();
  const next = () => startTurns(pricesForRun(memory, committedDrillPrices), randomFrom(5));

  keepTurns(memory, answerAll(next(), ["word-sixty"]));
  expect(next().questions[0]?.id, "a missed one comes back").toBe("word-twenty");

  keepTurns(memory, answerAll(next(), ["baht-1200"]));
  expect(next().questions[0]?.id).toBe("baht-20");
  expect(next().questions).toHaveLength(drillLength);
});

test("without the Word Sets, or without a price of the same amount, the exercise is as before", async () => {
  const noSets = { listPrices: async () => committedPrices, loadWordSet: async () => undefined };
  expect(await drillPrices(noSets)).toEqual(committedPrices);
  const words = committedDrillPrices.filter(({ id }) => bare.includes(id));
  const loadWordSet = async () =>
    words.map(({ id, status, lines: { male, female } }) => {
      if (male === undefined || female === undefined) throw new MissingVoiceError();
      return { id, status, meaning: id, lines: { male, female } };
    });
  const without20 = committedPrices.filter(({ amount }: PriceItem) => amount !== 20);
  const prices = await drillPrices({ listPrices: async () => without20, loadWordSet });
  expect(prices.map(({ id }) => id)).toEqual(["word-sixty", ...without20.map(({ id }) => id)]);
});

async function wordOf(set: string, id: string) {
  return (await catalog.loadWordSet(set))?.find((word) => word.id === id);
}

/** Answers every price right but those with these ids. */
function answerAll(start: PriceTurns, wrong: readonly string[]): PriceTurns {
  let turns = start;
  for (const { id, amount } of start.round.questions) {
    turns = nextPrice(answerPrice(turns, wrong.includes(id) ? amount + 1 : amount));
  }
  return turns;
}

class MissingVoiceError extends Error {
  constructor() {
    super("A word of the test has no line in one voice.");
    this.name = "MissingVoiceError";
  }
}
