import { parseStudioPack, type StudioPack, type Syllable } from "@streetthai/content";
import { describe, expect, test } from "vitest";
import {
  limited,
  LoudnessReportError,
  parseItemReport,
  recordPack,
  reuseClips,
  saysTheSame,
  type EarlierReport,
  type RecordingAdapters,
  type RecordingRequest,
} from "../index.ts";
import { generatedPack, textPack } from "./builders.ts";
import { approvedOf } from "./library-builders.ts";

interface Run extends Pick<RecordingRequest, "earlierReports" | "only"> {
  readonly pack?: StudioPack;
}

interface SavedReport {
  readonly report: EarlierReport;
  /** The files that were there when the report was saved. */
  readonly files: readonly string[];
}

interface Script {
  /** A file that takes longer to save than anything else. */
  readonly slowFile?: string;
  readonly hear?: (thai: string, seed: number) => string;
  readonly lufs?: number;
  readonly refuseToSpeak?: string;
  readonly silent?: string;
  /** The seconds of silence between the opening of a sentence and its word. */
  readonly pause?: number;
}

const phraseOnly = parseStudioPack(textPack({ prices: [], dishes: [], words: [] }));
const softened: readonly Syllable[] = ["ná", "kráp"].map((soundSpelling) => ({
  soundSpelling,
  tone: "high",
  joinsNext: false,
}));
const oneOfEach = parseStudioPack(textPack());

function recorder(script: Script = {}) {
  const drafts = new Map<string, string | Uint8Array>();
  const reportsSaved: SavedReport[] = [];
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
    async align(sentence) {
      const wordAt = sentence.lastIndexOf(" ") + 1;
      return [...sentence].map((text, index) => {
        const start = index * 0.1 + (index < wordAt ? 0 : (script.pause ?? 0.4) - 0.5);
        return { text, start, end: start + 0.1 };
      });
    },
    async cutFrom(mp3, seconds) {
      const { thai, seed } = JSON.parse(new TextDecoder().decode(mp3));
      return new TextEncoder().encode(JSON.stringify({ thai, seed, from: seconds.toFixed(2) }));
    },
    async save(path, content) {
      if (path === script.slowFile) await new Promise((resolve) => setImmediate(resolve));
      drafts.set(path, content);
      if (!path.startsWith("reports/") || typeof content !== "string") return;
      reportsSaved.push({ report: parseItemReport(content), files: [...drafts.keys()] });
    },
  };
  return {
    drafts,
    reportsSaved,
    spoken,
    run: ({ pack = phraseOnly, earlierReports = [], only }: Run = {}) =>
      recordPack(
        {
          library: approvedOf(pack),
          topicId: pack.id,
          maxAttempts: 3,
          earlierReports,
          ...(only && { only }),
        },
        adapters,
      ),
  };
}

function takesIn({ takes }: EarlierReport) {
  return Object.values(takes).flat();
}

function bytesOf(drafts: ReadonlyMap<string, string | Uint8Array>, path: string): Uint8Array {
  const content = drafts.get(path);
  if (content === undefined || typeof content === "string") throw new TypeError(`no clip ${path}`);
  return content;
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

  test("a run that ends early leaves every take, what the check heard, and the clips that passed", async () => {
    const { run, reportsSaved } = recorder({
      hear: (thai) => (thai === "ค่ะ" ? "คะ" : thai),
      slowFile: "clips/stop-here-male.mp3",
    });
    await run();
    const early = reportsSaved.slice(0, -1);
    const counts = early.map(({ report }) => takesIn(report).length);
    expect(counts).toEqual(counts.toSorted((one, other) => one - other));
    expect(early.at(-1)?.report.takes).toEqual(reportsSaved.at(-1)?.report.takes);
    for (const { report, files } of early) {
      expect(report.failure).toBe("The run ended before every line had its clip.");
      for (const [name, takes] of Object.entries(report.takes)) {
        for (const { problems, seed } of takes) {
          const file = problems.length === 0 ? `clips/${name}` : `rejected/${name}-${seed}`;
          expect(files).toContain(`${file}.mp3`);
        }
      }
    }
    const left = early.find(({ report }) => report.takes["stop-here-female"]?.length === 1);
    if (left === undefined) throw new TypeError("the first refusal was not saved");
    expect(left.report.takes["stop-here-female"]).toEqual([
      expect.objectContaining({ transcript: "คะ", problems: [expect.any(String)] }),
    ]);

    const again = recorder();
    const { pack } = await again.run({ earlierReports: [left.report] });
    const passed = takesIn(left.report).filter(({ problems }) => problems.length === 0);
    expect(passed.length).toBeGreaterThan(0);
    expect(again.spoken).toHaveLength(Object.keys(left.report.takes).length - passed.length);
    expect(again.spoken).toContain("ค่ะ 2");
    expect(pack.automatedChecksPassed).toBe(true);
  });

  describe("a single word", () => {
    const wordOnly = { pack: oneOfEach, only: ["politely"] };
    const word = oneOfEach.words[0]?.lines.male?.thai ?? "";

    test("is said at the end of a sentence, and the cut is in the middle of a short pause before it", async () => {
      const { run, spoken, drafts } = recorder({ pause: 0.2 });
      const { pack, reports } = await run(wordOnly);
      expect(spoken).toContain(`คำว่า ... ${word} 1`);
      expect(new TextDecoder().decode(bytesOf(drafts, "clips/politely-male.mp3"))).toContain(
        '"from":"0.60"',
      );
      expect(reports[0]?.takes["politely-male"]).toEqual([
        expect.objectContaining({ thai: word, problems: [], isFromSentence: true }),
      ]);
      expect(pack.automatedChecksPassed).toBe(true);
    });

    test("keeps its whole first sound and still starts soon after the tap, however long the pause is", async () => {
      const { run, drafts } = recorder({ pause: 1 });
      await run(wordOnly);
      expect(new TextDecoder().decode(bytesOf(drafts, "clips/politely-male.mp3"))).toContain(
        '"from":"1.25"',
      );
    });

    test("that the voice says wrongly there has a sentence of its own", async () => {
      const low = { soundSpelling: "hòk", tone: "low", joinsNext: false } as const;
      const { run, spoken } = recorder();
      await run({ ...wordOnly, pack: wordSaying("หก", [low]) });
      expect(spoken).toEqual(["สี่ ห้า ... หก 1", "สี่ ห้า ... หก 1"]);
    });

    describe("that is more than one word", () => {
      const go = { soundSpelling: "bpai", tone: "mid", joinsNext: false } as const;
      const polite = { soundSpelling: "kráp", tone: "high", joinsNext: false } as const;
      const philippines: readonly Syllable[] = [
        { soundSpelling: "fí", tone: "high", joinsNext: true },
        { soundSpelling: "líp", tone: "high", joinsNext: true },
        { soundSpelling: "bpin", tone: "mid", joinsNext: false },
      ];
      test.each([
        [
          "a word with a polite ending is said alone, as a phrase is",
          "ไปครับ",
          [go, polite],
          "ไปครับ",
        ],
        ["so are three syllables", "ไปไปไป", [go, go, go], "ไปไปไป"],
        ["two syllables still have the sentence", "ไปไป", [go, go], "คำว่า ... ไปไป"],
        [
          "so does a longer word with a sentence of its own",
          "ฟิลิปปินส์",
          philippines,
          "มาจาก ... ฟิลิปปินส์",
        ],
      ])("%s", async (_why, thai, syllables, asked) => {
        const { run, spoken } = recorder();
        const { pack, reports } = await run({ ...wordOnly, pack: wordSaying(thai, syllables) });
        expect(spoken).toEqual([`${asked} 1`, `${asked} 1`]);
        expect(pack.automatedChecksPassed).toBe(true);
        expect(reports[0]?.takes["politely-male"]?.[0]?.isFromSentence).toBe(
          asked === thai ? undefined : true,
        );
      });
    });

    describe("that people say by another spelling", () => {
      const high = { soundSpelling: "chán", tone: "high", joinsNext: false } as const;
      test.each([
        ["ฉัน", "chán", "ชั้น"],
        ["เขา", "káo", "เค้า"],
      ])(
        "%s (%s) is read as %s, and the card and the check keep its own",
        async (thai, said, read) => {
          const own = { ...wordOnly, pack: wordSaying(thai, [{ ...high, soundSpelling: said }]) };
          const { run, spoken } = recorder({ hear: () => `คำว่า ${thai}` });
          const { pack, reports } = await run(own);
          expect(spoken).toEqual([`คำว่า ... ${read} 1`, `คำว่า ... ${read} 1`]);
          expect(pack.automatedChecksPassed).toBe(true);
          expect(pack.words[0]?.lines.male?.thai).toBe(thai);
          expect(reports[0]?.takes["politely-male"]?.[0]?.thai).toBe(thai);
          const other = recorder({ hear: () => `คำว่า ${read}` });
          expect((await other.run(own)).pack.words).toEqual([]);
        },
      );

      test("is read as it is written in a phrase", async () => {
        const come = { ...high, soundSpelling: "maa", tone: "mid" } as const;
        const polite = { ...high, soundSpelling: "kráp" };
        const { run, spoken } = recorder();
        await run({ pack: saying("ฉันมาครับ", [high, come, polite]) });
        expect(spoken).toContain("ฉันมาครับ 1");
      });
    });

    test.each([
      ["the sentence was heard with another word", { hear: () => "คำว่า อื่น" }],
      ["there is no pause before it", { pause: 0.05 }],
      ["it has the wrong loudness", { lufs: -19 }],
    ])("is rejected when %s", async (_why, script) => {
      const { run, drafts } = recorder(script);
      const { pack, reports } = await run(wordOnly);
      const problems = reports[0]?.takes["politely-male"]?.map((take) => take.problems.length);
      expect(problems).toEqual([1, 1, 1]);
      expect(drafts.has("clips/politely-male.mp3")).toBe(false);
      expect(pack.words).toEqual([]);
    });
  });

  test("records only the items of a sample", async () => {
    const { run, spoken } = recorder();
    const { pack, reports } = await run({ pack: oneOfEach, only: ["politely"] });
    expect(reports.map(({ id }) => id)).toEqual(["politely"]);
    expect(spoken).toHaveLength(2);
    expect(pack.phrases).toEqual([]);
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
    const second = recorder();
    await second.run({ pack: saying("นะครับ", softened), earlierReports: [savedReport(first)] });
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
    const reused = await reuseClips(saying("นะครับ", softened), [published]);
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

function saying(thai: string, syllables?: readonly Syllable[]): StudioPack {
  const [card] = phraseOnly.phrases;
  if (card === undefined) throw new TypeError("the fixture has no phrase");
  const { male: before } = card.lines;
  const male = { ...before, thai, syllables: [...(syllables ?? before.syllables)] };
  return { ...phraseOnly, phrases: [{ ...card, lines: { ...card.lines, male } }] };
}

function wordSaying(thai: string, syllables: readonly Syllable[]): StudioPack {
  const [card] = oneOfEach.words;
  if (card === undefined) throw new TypeError("the fixture has no word");
  const line = { thai, syllables: [...syllables] };
  return { ...oneOfEach, words: [{ ...card, lines: { male: line, female: line } }] };
}

function savedReport({ drafts }: Pick<ReturnType<typeof recorder>, "drafts">) {
  return parseItemReport(String(drafts.get("reports/stop-here.json")));
}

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
  test("takes the English spelling of the one loanword a card asks about, and no other word there", () => {
    const line = "เฟรนด์ภาษาไทยพูดว่ายังไงครับ";
    expect(saysTheSame(line, "Friend ภาษาไทยพูดว่ายังไงครับ")).toBe(true);
    for (const heard of ["แฟน", "เพื่อน", "Fan", "Friends", "Money", "Fresh", ""]) {
      expect(saysTheSame(line, `${heard} ภาษาไทยพูดว่ายังไงครับ`)).toBe(false);
    }
    expect(saysTheSame(line, "Friend ภาษาไทยพูดว่ายังไงคะ")).toBe(false);
    expect(saysTheSame("เพื่อนครับ", "Friend ครับ")).toBe(false);
  });

  test("ignores spaces and punctuation, and accepts other spellings of the same sound", () => {
    expect(saysTheSame("เช็กบิลหน่อยครับ", "เช็คบิลหน่อยครับ")).toBe(true);
    expect(saysTheSame("เปิดแอร์ ได้ไหมคะ", "เปิดแอร์ได้มั้ยคะ?")).toBe(true);
    expect(saysTheSame("ชนแก้วครับ", "ชลแก้วครับ")).toBe(true);
    expect(saysTheSame("คำว่า เก้า", "คำว่าก้าว")).toBe(true);
    expect(saysTheSame("ส้อม", "ซ่อม")).toBe(true);
  });

  test("tells particles, tone marks and missing words apart", () => {
    expect(saysTheSame("จอดค่ะ", "จอดคะ")).toBe(false);
    expect(saysTheSame("ข้าว", "ขาว")).toBe(false);
    expect(saysTheSame("หก", "หอก")).toBe(false);
    expect(saysTheSame("จอดตลาดครับ", "จอดตลาด")).toBe(false);
  });
});
