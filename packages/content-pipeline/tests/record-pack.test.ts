import { parseStudioPack, type StudioPack } from "@streetthai/content";
import { describe, expect, test } from "vitest";
import {
  limited,
  LoudnessReportError,
  parseItemReport,
  recordPack,
  reuseClips,
  saysTheSame,
  thinSliceBriefs,
  type RecordingAdapters,
  type RecordingRequest,
} from "../index.ts";
import { generatedPack, textPack } from "./builders.ts";

interface Script {
  readonly hear?: (thai: string, seed: number) => string;
  readonly lufs?: number;
  readonly refuseToSpeak?: string;
  readonly silent?: string;
}

const phraseOnly = parseStudioPack(textPack({ prices: [], dishes: [], words: [] }));
const oneOfEach = parseStudioPack(textPack());

function recorder(script: Script = {}) {
  const drafts = new Map<string, string | Uint8Array>();
  const spoken: string[] = [];
  const adapters: RecordingAdapters = {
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
    spoken,
    run: (request: Partial<RecordingRequest> = {}) =>
      recordPack({ pack: phraseOnly, maxAttempts: 3, ...request }, adapters),
  };
}

describe("recordPack", () => {
  test("stages a schema-valid pack whose every line, replies included, has a preview clip", async () => {
    const { run, drafts } = recorder();
    const { pack } = await run({ pack: oneOfEach });
    expect(parseStudioPack(pack)).toEqual(pack);
    expect(pack.automatedChecksPassed).toBe(true);
    expect(pack).toEqual(parseStudioPack(generatedPack()));
    expect([...drafts.keys()].filter((path) => path.startsWith("clips/")).toSorted()).toEqual([
      "clips/baht-40-female.mp3",
      "clips/baht-40-male.mp3",
      "clips/joke-female.mp3",
      "clips/joke-male.mp3",
      "clips/politely-female.mp3",
      "clips/politely-male.mp3",
      "clips/stop-here-female.mp3",
      "clips/stop-here-male.mp3",
      "clips/stop-here-reply-1-female.mp3",
      "clips/stop-here-reply-1-male.mp3",
      "clips/stop-here-reply-2-female.mp3",
      "clips/stop-here-reply-2-male.mp3",
    ]);
    expect(drafts.has("pack.json")).toBe(true);
  });

  test("renders a new take when the transcript differs, and keeps the rejected one aside", async () => {
    const { run, spoken, drafts } = recorder({
      hear: (thai, seed) => (thai === "ค่ะ" && seed === 1 ? "คะ" : thai),
    });
    const { pack, reports } = await run();
    expect(spoken.filter((take) => take.startsWith("ค่ะ"))).toEqual(["ค่ะ 1", "ค่ะ 2"]);
    const takes = reports[0]?.takes["stop-here-female"];
    expect(takes?.map((take) => take.problems.length)).toEqual([1, 0]);
    expect(drafts.has("rejected/stop-here-female-1.mp3")).toBe(true);
    expect(pack.automatedChecksPassed).toBe(true);
  });

  test("keeps an item out of the pack when its clips never pass", async () => {
    const { run, drafts } = recorder({ lufs: -19 });
    const { pack, reports } = await run();
    expect(pack.phrases).toEqual([]);
    expect(pack.automatedChecksPassed).toBe(false);
    expect(reports[0]?.failure).toContain("stop-here");
    expect(drafts.has("clips/stop-here-male.mp3")).toBe(false);
  });

  test("resumes a failed item with its good clips, paying only for the rest", async () => {
    const first = recorder({ hear: (thai) => (thai === "ค่ะ" ? "wrong" : thai) });
    const { pack, reports } = await first.run();
    expect(pack.phrases).toEqual([]);
    expect(reports[0]?.failure).toContain("stop-here-female");

    const second = recorder();
    const resumed = await second.run({ earlierReports: [savedReport(first)] });
    expect(second.spoken).toEqual(["ค่ะ 4"]);
    expect(resumed.pack.automatedChecksPassed).toBe(true);
  });

  test("never pays twice for a good take, even when the item fails again and again", async () => {
    const femaleFails = { hear: (thai: string) => (thai === "ค่ะ" ? "wrong" : thai) };
    const first = recorder(femaleFails);
    await first.run();
    const second = recorder(femaleFails);
    await second.run({ earlierReports: [savedReport(first)] });
    const third = recorder();
    const { pack } = await third.run({ earlierReports: [savedReport(second)] });
    expect(third.spoken).toEqual(["ค่ะ 7"]);
    expect(pack.automatedChecksPassed).toBe(true);
  });

  test("a good take of other words is not used for the new ones", async () => {
    const first = recorder({ hear: (thai) => (thai === "ค่ะ" ? "wrong" : thai) });
    await first.run();
    const [card] = phraseOnly.phrases;
    if (card === undefined) throw new TypeError("the fixture has no phrase");
    const male = { ...card.lines.male, thai: "นะครับ" };
    const changed = { ...phraseOnly, phrases: [{ ...card, lines: { ...card.lines, male } }] };
    const second = recorder();
    await second.run({ pack: changed, earlierReports: [savedReport(first)] });
    expect(second.spoken.toSorted()).toEqual(["ค่ะ 4", "นะครับ 2"].toSorted());
  });

  test("takes a silent clip for a bad take and asks for another", async () => {
    const { run, drafts } = recorder({ silent: "ค่ะ 1" });
    const { pack, reports } = await run();
    expect(pack.automatedChecksPassed).toBe(true);
    expect(reports[0]?.takes["stop-here-female"]?.map(({ problems }) => problems.length)).toEqual([
      1, 0,
    ]);
    expect(drafts.has("rejected/stop-here-female-1.mp3")).toBe(true);
  });

  test("records every good sibling take before it reports a refused one", async () => {
    const { run, spoken } = recorder({ refuseToSpeak: "ค่ะ" });
    const { reports } = await run();
    const takes = Object.entries(reports[0]?.takes ?? {});
    expect(reports[0]?.failure).toBe("no credits");
    expect(takes.filter(([, attempts]) => attempts.length === 1)).toHaveLength(5);
    expect(spoken).toHaveLength(6);
  });
});

describe("reuseClips", () => {
  const published = parseStudioPack(generatedPack());

  test("a published clip is used again for the same voice and Thai, so nothing is recorded", async () => {
    const reused = await reuseClips(oneOfEach, [published]);
    const { run, spoken } = recorder();
    const { pack } = await run({ pack: reused });
    expect(spoken).toEqual([]);
    expect(pack.phrases[0]?.lines.male.clip).toEqual(published.phrases[0]?.lines.male.clip);
  });

  test("an item that keeps its id but not its Thai is recorded again", async () => {
    const reused = await reuseClips(saying("นะครับ"), [published]);
    const { run, spoken } = recorder();
    await run({ pack: reused });
    expect(spoken).toEqual(["นะครับ 1"]);
  });

  test("a clip of the other voice is never used", async () => {
    const reused = await reuseClips(saying("ค่ะ"), [published]);
    expect(reused.phrases[0]?.lines.male.clip).toBeUndefined();
  });

  test("a changed Sound Spelling keeps the clip and loses its times", async () => {
    const timing = { starts: [0], ends: [0.4], length: 1 };
    const [card] = published.phrases;
    if (card?.lines.male.clip === undefined) throw new TypeError("the fixture has no clip");
    const clip = { ...card.lines.male.clip, timing };
    const male = { ...card.lines.male, clip };
    const timed = { ...published, phrases: [{ ...card, lines: { ...card.lines, male } }] };

    const same = await reuseClips(phraseOnly, [timed]);
    expect(same.phrases[0]?.lines.male.clip).toEqual(clip);

    const [text] = phraseOnly.phrases;
    if (text === undefined) throw new TypeError("the fixture has no phrase");
    const syllables = [{ soundSpelling: "káp", tone: "high" as const, joinsNext: false }];
    const respelled = {
      ...phraseOnly,
      phrases: [{ ...text, lines: { ...text.lines, male: { ...text.lines.male, syllables } } }],
    };
    const kept = await reuseClips(respelled, [timed]);
    expect(kept.phrases[0]?.lines.male.clip).toEqual({ url: clip.url, source: "preview" });
  });
});

function saying(thai: string): StudioPack {
  const [card] = phraseOnly.phrases;
  if (card === undefined) throw new TypeError("the fixture has no phrase");
  const male = { ...card.lines.male, thai };
  return { ...phraseOnly, phrases: [{ ...card, lines: { ...card.lines, male } }] };
}

function savedReport({ drafts }: Pick<ReturnType<typeof recorder>, "drafts">) {
  return parseItemReport(String(drafts.get("reports/stop-here.json")));
}
describe("thinSliceBriefs", () => {
  test("asks for each phrase, price and dish once", () => {
    const { phrases, prices, dishes } = thinSliceBriefs;
    for (const briefs of [phrases, prices, dishes]) expect(briefs.length).toBeGreaterThan(0);
    const names = [
      ...phrases.map(({ id }) => id),
      ...prices.map(({ amount }) => `baht-${amount}`),
      ...dishes.map(({ slug }) => slug),
    ];
    expect(new Set(names).size).toBe(names.length);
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
