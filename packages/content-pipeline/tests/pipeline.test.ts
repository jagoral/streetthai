import { parseStudioPack } from "@streetthai/content";
import { describe, expect, test } from "vitest";
import {
  batched,
  limited,
  LoudnessReportError,
  parseItemReport,
  runPipeline,
  saysTheSame,
  thinSliceBriefs,
  type PipelineAdapters,
  type PipelineRequest,
} from "../index.ts";
import {
  fortyBaht,
  generated,
  generatedDish,
  generatedPrice,
  marketDish,
  statementBrief,
  vendorReply,
} from "./builders.ts";

interface Script {
  readonly phraseTexts?: readonly string[];
  readonly hear?: (thai: string, seed: number) => string;
  readonly lufs?: number;
  readonly refuse?: string;
  readonly refuseToSpeak?: string;
  readonly silent?: string;
  readonly write?: PipelineAdapters["write"];
}

const phraseOnly = { phrases: [statementBrief], prices: [], dishes: [] };
const oneOfEach = { phrases: [statementBrief], prices: [fortyBaht], dishes: [marketDish] };

function pipeline(script: Script = {}) {
  const drafts = new Map<string, string | Uint8Array>();
  const written: string[] = [];
  const feedback: (readonly string[])[] = [];
  const spoken: string[] = [];
  const phraseTexts = script.phraseTexts ?? [generated()];
  const texts = { price: generatedPrice(), dish: generatedDish() };
  const adapters: PipelineAdapters = {
    async write(kind, prompt, problems) {
      if (script.write !== undefined) return script.write(kind, prompt, problems);
      written.push(kind);
      feedback.push(problems);
      if (prompt.includes(script.refuse ?? "nothing is refused")) throw new TypeError("refused");
      const text = kind === "phrase" ? (phraseTexts[feedback.length - 1] ?? "") : texts[kind];
      return { text, inputTokens: 10, outputTokens: 20 };
    },
    async speak(thai, _voice, seed) {
      spoken.push(`${thai} ${seed}`);
      if (thai === script.refuseToSpeak) throw new TypeError("no credits");
      return { mp3: new TextEncoder().encode(JSON.stringify({ thai, seed })), credits: 10 };
    },
    async master(mp3) {
      const { thai, seed } = JSON.parse(new TextDecoder().decode(mp3));
      if (`${thai} ${seed}` === script.silent) throw new LoudnessReportError();
      return { mp3, lufs: script.lufs ?? -16, durationMs: 900 };
    },
    async transcribe(mp3) {
      const { thai, seed } = JSON.parse(new TextDecoder().decode(mp3));
      return script.hear?.(thai, seed) ?? thai;
    },
    async save(path, content) {
      drafts.set(path, content);
    },
  };
  return {
    drafts,
    written,
    feedback,
    spoken,
    run: (request: Partial<PipelineRequest> = {}) =>
      runPipeline({ packId: "draft", briefs: phraseOnly, maxAttempts: 3, ...request }, adapters),
  };
}

describe("runPipeline", () => {
  test("stages a schema-valid pack whose every line, replies included, has a preview clip", async () => {
    const { run, drafts } = pipeline();
    const { pack } = await run({ briefs: oneOfEach });
    expect(parseStudioPack(pack)).toEqual(pack);
    expect(pack.automatedChecksPassed).toBe(true);
    expect(pack.phrases[0]?.replyVariants[1]?.lines.female.clip).toEqual({
      url: "clips/stop-here-reply-2-female.mp3",
      source: "preview",
    });
    expect([...drafts.keys()].filter((path) => path.startsWith("clips/")).toSorted()).toEqual([
      "clips/baht-40-female.mp3",
      "clips/baht-40-male.mp3",
      "clips/joke-female.mp3",
      "clips/joke-male.mp3",
      "clips/stop-here-female.mp3",
      "clips/stop-here-male.mp3",
      "clips/stop-here-reply-1-female.mp3",
      "clips/stop-here-reply-1-male.mp3",
      "clips/stop-here-reply-2-female.mp3",
      "clips/stop-here-reply-2-male.mp3",
    ]);
    expect(drafts.get("raw/stop-here-1.json")).toBe(generated());
    expect(drafts.has("pack.json")).toBe(true);
  });

  test("regenerates a failing card with the reasons, and voices only the one that passes", async () => {
    const { run, feedback, spoken, drafts } = pipeline({
      phraseTexts: [generated({ line: vendorReply.line }), generated()],
    });
    const { pack, reports } = await run();
    expect(feedback).toEqual([[], ["line: the line must end with *."]]);
    expect(spoken).toHaveLength(6);
    expect(reports[0]?.texts.map((attempt) => attempt.problems.length)).toEqual([1, 0]);
    expect(drafts.has("raw/stop-here-2.json")).toBe(true);
    expect(pack.automatedChecksPassed).toBe(true);
  });

  test("gives up after the attempt limit and keeps the card out of the pack", async () => {
    const { run, spoken } = pipeline({ phraseTexts: ["no", "no", "no", generated()] });
    const { pack, reports } = await run();
    expect(reports[0]?.texts).toHaveLength(3);
    expect(reports[0]?.failure).toContain("stop-here");
    expect(spoken).toEqual([]);
    expect(pack.phrases).toEqual([]);
    expect(pack.automatedChecksPassed).toBe(false);
  });

  test("renders a new take when the transcript differs, and keeps the rejected one aside", async () => {
    const { run, spoken, drafts } = pipeline({
      hear: (thai, seed) => (thai === "จอดตลาดค่ะ" && seed === 1 ? "จอดตลาดคะ" : thai),
    });
    const { pack, reports } = await run();
    expect(spoken.filter((take) => take.startsWith("จอดตลาดค่ะ"))).toEqual([
      "จอดตลาดค่ะ 1",
      "จอดตลาดค่ะ 2",
    ]);
    const takes = reports[0]?.takes["stop-here-female"];
    expect(takes?.map((take) => take.problems.length)).toEqual([1, 0]);
    expect(drafts.has("rejected/stop-here-female-1.mp3")).toBe(true);
    expect(pack.automatedChecksPassed).toBe(true);
  });

  test("keeps an item out of the pack when its clips never pass", async () => {
    const { run, drafts } = pipeline({ lufs: -19 });
    const { pack, reports } = await run();
    expect(pack.phrases).toEqual([]);
    expect(reports[0]?.failure).not.toBeNull();
    expect(drafts.has("clips/stop-here-male.mp3")).toBe(false);
  });

  test("keeps the other items when a vendor refuses one, and makes only that one next time", async () => {
    const first = await pipeline({ refuse: "Amount: 40" }).run({ briefs: oneOfEach });
    expect(first.pack.prices).toEqual([]);
    expect(first.pack.dishes).toHaveLength(1);
    expect(first.pack.automatedChecksPassed).toBe(false);

    const second = pipeline();
    const { pack } = await second.run({ briefs: oneOfEach, keep: first.pack });
    expect(second.written).toEqual(["price"]);
    expect(pack.automatedChecksPassed).toBe(true);
    expect(pack.phrases).toEqual(first.pack.phrases);
  });

  test("resumes a failed item with its checked text and good clips, paying only for the rest", async () => {
    const first = pipeline({ hear: (thai) => (thai.endsWith("ค่ะ") ? "wrong" : thai) });
    const { pack, reports } = await first.run();
    expect(pack.phrases).toEqual([]);
    expect(reports[0]?.failure).toContain("stop-here-female");

    const second = pipeline();
    const resumed = await second.run({ earlierReports: [savedReport(first)] });
    expect(second.written).toEqual([]);
    expect(second.spoken).toEqual(["จอดตลาดค่ะ 4"]);
    expect(resumed.pack.automatedChecksPassed).toBe(true);
    expect(parseStudioPack(resumed.pack)).toEqual(resumed.pack);
  });

  test("writes a new text when the saved one no longer passes the checks", async () => {
    const second = pipeline();
    const stale = {
      id: "stop-here",
      failure: "No take passed.",
      texts: [{ text: generated({ line: vendorReply.line }), problems: [] }],
      takes: {},
    };
    const { pack } = await second.run({ earlierReports: [stale] });
    expect(second.written).toEqual(["phrase"]);
    expect(pack.phrases).toHaveLength(1);
  });

  test("makes nothing at all when every item is kept", async () => {
    const { pack } = await pipeline().run({ briefs: oneOfEach });
    const again = pipeline();
    const rerun = await again.run({ briefs: oneOfEach, keep: pack });
    expect([again.written, again.spoken, rerun.reports]).toEqual([[], [], []]);
    expect(rerun.pack).toEqual(pack);
  });

  test("never pays twice for a good take, even when the item fails again and again", async () => {
    const femaleFails = { hear: (thai: string) => (thai.endsWith("ค่ะ") ? "wrong" : thai) };
    const first = pipeline(femaleFails);
    await first.run();
    const second = pipeline(femaleFails);
    await second.run({ earlierReports: [savedReport(first)] });
    const third = pipeline();
    const { pack } = await third.run({ earlierReports: [savedReport(second)] });
    expect(third.written).toEqual([]);
    expect(third.spoken).toEqual(["จอดตลาดค่ะ 7"]);
    expect(pack.automatedChecksPassed).toBe(true);
  });

  test("takes a silent clip for a bad take and asks for another", async () => {
    const { run, drafts } = pipeline({ silent: "จอดตลาดค่ะ 1" });
    const { pack, reports } = await run();
    expect(pack.automatedChecksPassed).toBe(true);
    expect(reports[0]?.takes["stop-here-female"]?.map(({ problems }) => problems.length)).toEqual([
      1, 0,
    ]);
    expect(drafts.has("rejected/stop-here-female-1.mp3")).toBe(true);
  });

  test("records every good sibling take before it reports a refused one", async () => {
    const { run, spoken } = pipeline({ refuseToSpeak: "จอดตลาดค่ะ" });
    const { reports } = await run();
    const takes = Object.entries(reports[0]?.takes ?? {});
    expect(reports[0]?.failure).toBe("no credits");
    expect(takes.filter(([, attempts]) => attempts.length === 1)).toHaveLength(5);
    expect(spoken).toHaveLength(6);
  });

  test("items that fail together ask again together, so the retry is one batch too", async () => {
    const calls: number[] = [];
    const { run } = pipeline({
      write: batched(8, async (_kind, requests) => {
        calls.push(requests.length);
        const text = calls.length === 1 ? "no" : generatedDish();
        return requests.map(() => ({ text, inputTokens: 1, outputTokens: 1 }));
      }),
    });
    const dishes = ["joke", "larb", "satay"].map((slug) => ({ ...marketDish, slug }));
    await run({ briefs: { phrases: [], prices: [], dishes } });
    expect(calls).toEqual([3, 3]);
  });
});

function savedReport({ drafts }: Pick<ReturnType<typeof pipeline>, "drafts">) {
  return parseItemReport(String(drafts.get("reports/stop-here.json")));
}

describe("thinSliceBriefs", () => {
  test("asks for 48 phrases, 16 prices and 30 dishes, all distinct", () => {
    const { phrases, prices, dishes } = thinSliceBriefs;
    expect(new Set(phrases.map(({ id }) => id)).size).toBe(48);
    expect(new Set(prices.map(({ amount }) => amount)).size).toBe(16);
    expect(new Set(dishes.map(({ slug }) => slug)).size).toBe(30);
    const names = [...phrases.map(({ id }) => id), ...dishes.map(({ slug }) => slug)];
    expect(new Set(names).size).toBe(78);
  });
});

test("limited runs no more than its limit at once and still finishes every call", async () => {
  let running = 0;
  let most = 0;
  const task = limited(2, async (value: number) => {
    running += 1;
    most = Math.max(most, running);
    await Promise.resolve();
    running -= 1;
    if (value === 1) throw new TypeError("one fails");
    return value;
  });
  const results = await Promise.allSettled([0, 1, 2, 3, 4].map((value) => task(value)));
  expect(results.map((result) => result.status)).toEqual([
    "fulfilled",
    "rejected",
    "fulfilled",
    "fulfilled",
    "fulfilled",
  ]);
  expect(most).toBe(2);
});

describe("saysTheSame", () => {
  test("ignores spaces and punctuation, and accepts other spellings of the same sound", () => {
    expect(saysTheSame("เช็กบิลหน่อยครับ", "เช็คบิลหน่อยครับ")).toBe(true);
    expect(saysTheSame("เปิดแอร์ ได้ไหมคะ", "เปิดแอร์ได้มั้ยคะ?")).toBe(true);
  });

  test("tells particles, tone marks and missing words apart", () => {
    expect(saysTheSame("จอดค่ะ", "จอดคะ")).toBe(false);
    expect(saysTheSame("ข้าว", "ขาว")).toBe(false);
    expect(saysTheSame("จอดตลาดครับ", "จอดตลาด")).toBe(false);
  });
});
