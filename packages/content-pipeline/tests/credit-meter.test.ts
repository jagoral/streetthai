import { parseStudioPack } from "@streetthai/content";
import { describe, expect, test } from "vitest";
import {
  createElevenLabsAligner,
  createElevenLabsSpeaker,
  createElevenLabsTranscriber,
  creditLimit,
  CreditLimitError,
  CreditMeter,
  ElevenLabsError,
  estimatedCredits,
  listeningPrice,
  parseSpending,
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
    await meter.pay("speech", speaking(20), async () => ({ value: "spoken", credits: 9 }));
    await meter.pay("speech", speaking(20), async () => ({ value: "spoken", credits: null }));
    await meter.pay("transcript", listening, async () => ({ value: "heard", credits: null }));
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
    await expect(meter.pay("speech", speaking(11), call)).rejects.toBeInstanceOf(CreditLimitError);
    expect(calls).toBe(0);
    expect(await meter.pay("speech", speaking(10), call)).toBe("spoken");
    expect(meter.spent).toBe(creditLimit);
    await expect(meter.pay("transcript", listening, call)).rejects.toBeInstanceOf(CreditLimitError);
  });

  test("calls at the same time cannot pass the limit together", async () => {
    const meter = new CreditMeter(nearLimit, "taxi", async () => {});
    const calls = await Promise.allSettled(
      [1, 2, 3].map(() => meter.pay("speech", speaking(5), free)),
    );
    expect(calls.map(({ status }) => status)).toEqual(["fulfilled", "fulfilled", "rejected"]);
  });

  test("books a call before it is sent, and keeps the booking of one that failed", async () => {
    const saved: Spending[] = [];
    const meter = new CreditMeter({}, "taxi", async (each) => {
      saved.push(each);
    });
    const failing = async () => {
      expect(saved.at(-1)?.["taxi"]).toEqual({ characters: 9, credits: 29, reserved: 20 });
      throw new TypeError("the line went dead");
    };
    await meter.pay("speech", speaking(9), async () => ({ value: "spoken", credits: 9 }));
    await expect(meter.pay("speech", speaking(20), failing)).rejects.toThrow("the line went dead");
    expect(meter.spent).toBe(29);
    await meter.pay("speech", speaking(5), async () => ({ value: "spoken", credits: 4 }));
    expect(saved.at(-1)?.["taxi"]).toEqual({ characters: 14, credits: 33, reserved: 20 });
    expect(parseSpending(JSON.stringify(saved.at(-1)))).toEqual(saved.at(-1));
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
    await expect(meter.pay("speech", speaking(20), call)).rejects.toThrow("the disk is full");
    expect(calls).toBe(0);
  });

  test("stands before every ElevenLabs call", async () => {
    const vendor = answering(() => new Response());
    const full = { earlier: count(creditLimit) };
    const options = { apiKey: "key", fetch: vendor.fetch, meter: meterAfter(full) };
    const mp3 = new Uint8Array([1]);
    for (const call of [
      () => createElevenLabsSpeaker(options)("จอดครับ", "male", 1),
      () => createElevenLabsTranscriber(options)(mp3),
      () => createElevenLabsAligner(options)("จอด", mp3),
    ]) {
      await expect(call()).rejects.toBeInstanceOf(CreditLimitError);
    }
    expect(vendor.requests).toBe(0);
  });

  test.each(["0", "-50", "1,234", "", "free"])(
    "keeps the booking when the vendor reports a cost of %j",
    async (cost) => {
      const headers = { "character-cost": cost };
      const vendor = answering(() => new Response(new Uint8Array([1]), { headers }));
      const meter = meterAfter({});
      await createElevenLabsSpeaker({ apiKey: "key", fetch: vendor.fetch, meter })(
        "จอด",
        "male",
        1,
      );
      expect(meter.spent).toBe("[slowly] จอด".length);
    },
  );

  test("counts nothing for a refused request, and the booking for a broken one", async () => {
    expect(await spentAfter(401)).toBe(0);
    expect(await spentAfter(429)).toBe(0);
    expect(await spentAfter(500)).toBeGreaterThan(0);
  });

  test("books a long clip higher than a short one", () => {
    expect([0.8, 2, 4.4].map((seconds) => listeningPrice(seconds).credits)).toEqual([1, 1, 3]);
  });
});

test("a Topic is estimated by its missing clips and by what a character cost so far", async () => {
  const { words, ...text } = parseStudioPack(textPack());
  const one = { ...text, words, phrases: [], prices: [], dishes: [] };
  const characters = "[slowly] ครับ".length + "[slowly] ค่ะ".length;
  expect(await estimatedCredits(one, {})).toBe(characters + 4);
  const known = { earlier: { characters: 1000, credits: 500 } };
  expect(await estimatedCredits(one, known)).toBe(Math.ceil(characters / 2));
  const recorded = parseStudioPack(generatedPack());
  expect(await estimatedCredits({ ...recorded, phrases: [], dishes: [], words: [] }, {})).toBe(0);
  expect(await estimatedCredits({ ...recorded, phrases: [], dishes: [] }, {})).toBe(2);
});

test("a clip an earlier run left in the draft is estimated at its timing, and only for its Thai", async () => {
  const { words, ...text } = parseStudioPack(textPack());
  const one = { ...text, words, phrases: [], prices: [], dishes: [] };
  const [word] = words;
  if (word === undefined) throw new TypeError("there is no word");
  const estimateWith = (male: ReturnType<typeof take>) =>
    estimatedCredits(one, {}, [
      { id: word.id, failure: null, takes: { [`${word.id}-male`]: male } },
    ]);
  const all = await estimatedCredits(one, {});
  expect(await estimateWith(take("ครับ"))).toBe(all - ("[slowly] ครับ".length + 2) + 1);
  expect(await estimateWith(take("ครับ", ["The clip is silent."]))).toBe(all);
  expect(await estimateWith(take("คะ"))).toBe(all);
});

function take(thai: string, problems: readonly string[] = []) {
  return [{ seed: 1, thai, transcript: thai, lufs: -16, durationMs: 900, credits: 9, problems }];
}

const listening = { characters: 0, credits: 1 };

function speaking(characters: number) {
  return { characters, credits: characters };
}

function count(credits: number) {
  return { characters: credits, credits };
}

function meterAfter(spent: Spending) {
  return new CreditMeter(spent, "taxi", async () => {});
}

function answering(respond: () => Response) {
  const vendor = {
    requests: 0,
    fetch: Object.assign(
      async () => {
        vendor.requests += 1;
        return respond();
      },
      { preconnect: () => {} },
    ),
  };
  return vendor;
}

/** What is counted after one spoken line that the vendor answers with an error. */
async function spentAfter(status: number): Promise<number> {
  const vendor = answering(() => new Response("no", { status }));
  const meter = meterAfter({});
  const speak = createElevenLabsSpeaker({ apiKey: "key", fetch: vendor.fetch, meter });
  await expect(speak("จอด", "male", 1)).rejects.toBeInstanceOf(ElevenLabsError);
  return meter.spent;
}
