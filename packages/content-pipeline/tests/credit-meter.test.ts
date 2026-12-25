import { parseStudioPack } from "@streetthai/content";
import { describe, expect, test } from "vitest";
import {
  createElevenLabsSpeaker,
  creditLimit,
  CreditLimitError,
  CreditMeter,
  earlierSpending,
  estimatedCredits,
  LibraryFileError,
  type LibrarySource,
  type Spending,
} from "../index.ts";
import { generatedPack, textPack } from "./builders.ts";

const free = async () => ({ value: "spoken", credits: 0 });
const nearLimit = { earlier: { characters: 1000, credits: creditLimit - 10 } };

describe("the credit meter", () => {
  test("counts what the vendor says a call cost, and the characters when it says nothing", async () => {
    const saved: Spending[] = [];
    const meter = new CreditMeter(
      { earlier: { characters: 5, credits: 7 } },
      "taxi",
      async (each) => {
        saved.push(each);
      },
    );
    await meter.pay("speech", 20, async () => ({ value: "spoken", credits: 9 }));
    await meter.pay("speech", 20, async () => ({ value: "spoken", credits: null }));
    await meter.pay("transcript", 0, async () => ({ value: "heard", credits: null }));
    expect(meter.spent).toBe(7 + 9 + 20 + 1);
    expect(saved.at(-1)).toEqual({
      earlier: { characters: 5, credits: 7 },
      taxi: { characters: 40, credits: 30 },
    });
  });

  test("makes no call that could pass the limit, and still makes one that fits exactly", async () => {
    let calls = 0;
    const call = async () => {
      calls += 1;
      return { value: "spoken", credits: null };
    };
    const meter = new CreditMeter(nearLimit, "taxi", async () => {});
    await expect(meter.pay("speech", 11, call)).rejects.toBeInstanceOf(CreditLimitError);
    expect(calls).toBe(0);
    expect(await meter.pay("speech", 10, call)).toBe("spoken");
    expect(meter.spent).toBe(creditLimit);
    await expect(meter.pay("transcript", 0, call)).rejects.toBeInstanceOf(CreditLimitError);
  });

  test("calls at the same time cannot pass the limit together", async () => {
    const meter = new CreditMeter(nearLimit, "taxi", async () => {});
    const calls = await Promise.allSettled([1, 2, 3].map(() => meter.pay("speech", 5, free)));
    expect(calls.map(({ status }) => status)).toEqual(["fulfilled", "fulfilled", "rejected"]);
  });

  test("books a call before it is sent, and keeps the booking of one that failed", async () => {
    const saved: Spending[] = [];
    const meter = new CreditMeter({}, "taxi", async (each) => {
      saved.push(each);
    });
    const failing = async () => {
      expect(saved.at(-1)?.["taxi"]?.credits).toBe(20);
      throw new TypeError("the line went dead");
    };
    await expect(meter.pay("speech", 20, failing)).rejects.toThrow("the line went dead");
    expect(meter.spent).toBe(20);
  });

  test("sends nothing when the count cannot be saved", async () => {
    let calls = 0;
    const meter = new CreditMeter({}, "taxi", async () => {
      throw new TypeError("the disk is full");
    });
    const call = async () => {
      calls += 1;
      return { value: "spoken", credits: 1 };
    };
    await expect(meter.pay("speech", 20, call)).rejects.toThrow("the disk is full");
    expect(calls).toBe(0);
  });

  test("stands before every ElevenLabs call", async () => {
    let requests = 0;
    const fetch = Object.assign(
      async () => {
        requests += 1;
        return new Response();
      },
      { preconnect: () => {} },
    );
    const meter = new CreditMeter(nearLimit, "taxi", async () => {});
    const speak = createElevenLabsSpeaker({ apiKey: "key", fetch, meter });
    await expect(speak("จอดตรงนี้ครับ", "male", 1)).rejects.toBeInstanceOf(CreditLimitError);
    expect(requests).toBe(0);
  });
});

describe("the credits spent before", () => {
  test("are those of main and of the working copy, each run once with its higher count", async () => {
    const main = holding({ a: count(10), b: count(20) });
    const here = holding({ b: count(25), c: count(1) });
    const spent = await earlierSpending([main, here]);
    expect(spent).toEqual({ a: count(10), b: count(25), c: count(1) });
  });

  test("are an error when the file is missing, not nothing", async () => {
    const missing = { read: async () => undefined, list: async () => [] };
    await expect(earlierSpending([missing])).rejects.toBeInstanceOf(LibraryFileError);
  });
});

test("a Topic is estimated by its missing clips and by what a character cost so far", async () => {
  const text = parseStudioPack(textPack());
  const first = await estimatedCredits(text, {});
  const half = await estimatedCredits(text, { earlier: { characters: 1000, credits: 500 } });
  expect(first).toBeGreaterThan(half);
  expect(half).toBeGreaterThan(first / 2);
  const recorded = parseStudioPack(generatedPack());
  expect(await estimatedCredits({ ...recorded, phrases: [], dishes: [], words: [] }, {})).toBe(0);
});

function count(credits: number) {
  return { characters: credits, credits };
}

function holding(spending: Spending): LibrarySource {
  return { read: async () => JSON.stringify(spending), list: async () => [] };
}
