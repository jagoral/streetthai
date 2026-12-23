import { parseStudioPack } from "@streetthai/content";
import { describe, expect, test } from "vitest";
import { reuseTexts, runPipeline, saysTheSame, type PipelineAdapters } from "../index.ts";
import { femaleQuestion, generated, statementBrief } from "./builders.ts";

const maleThai = "จอดตลาดครับ";
const femaleThai = "จอดตลาดค่ะ";

interface Script {
  readonly texts?: readonly string[];
  readonly hear?: (thai: string, seed: number) => string;
  readonly lufs?: (seed: number) => number;
}

function pipeline(script: Script = {}) {
  const drafts = new Map<string, string | Uint8Array>();
  const feedback: (readonly string[])[] = [];
  const spoken: string[] = [];
  const texts = script.texts ?? [generated()];
  const adapters: PipelineAdapters = {
    async write(_brief, problems) {
      feedback.push(problems);
      return { text: texts[feedback.length - 1] ?? "", inputTokens: 10, outputTokens: 20 };
    },
    async speak(thai, voice, seed) {
      spoken.push(`${voice} ${seed}`);
      return { mp3: new TextEncoder().encode(JSON.stringify([thai, seed])), credits: 10 };
    },
    async master(mp3) {
      const seed = Number(/(\d+)\]$/.exec(new TextDecoder().decode(mp3))?.[1]);
      return { mp3, lufs: script.lufs?.(seed) ?? -16, durationMs: 900 };
    },
    async transcribe(mp3) {
      const said = new TextDecoder().decode(mp3);
      const thai = said.includes(maleThai) ? maleThai : femaleThai;
      return script.hear?.(thai, Number(/(\d+)\]$/.exec(said)?.[1])) ?? thai;
    },
    async save(path, content) {
      drafts.set(path, content);
    },
  };
  return {
    drafts,
    feedback,
    spoken,
    run: () =>
      runPipeline({ packId: "sampler", briefs: [statementBrief], maxAttempts: 3 }, adapters),
  };
}

describe("runPipeline", () => {
  test("stages a schema-valid pack with a preview clip per voice, and the raw output", async () => {
    const { run, drafts } = pipeline();
    const { pack } = await run();
    expect(parseStudioPack(pack)).toEqual(pack);
    expect(pack.automatedChecksPassed).toBe(true);
    expect(pack.phrases[0]?.lines.male.clip).toEqual({
      url: "clips/stop-here-male.mp3",
      source: "preview",
    });
    expect([...drafts.keys()].toSorted()).toEqual([
      "clips/stop-here-female.mp3",
      "clips/stop-here-male.mp3",
      "pack.json",
      "raw/stop-here-1.json",
      "report.json",
    ]);
    expect(drafts.get("raw/stop-here-1.json")).toBe(generated());
  });

  test("regenerates a failing card with the reasons, and voices only the one that passes", async () => {
    const { run, feedback, spoken, drafts } = pipeline({
      texts: [generated({ female: femaleQuestion }), generated()],
    });
    const { pack, reports } = await run();
    expect(feedback).toEqual([[], ["female: the line must end with kâ."]]);
    expect(spoken).toEqual(["male 1", "female 1"]);
    expect(reports[0]?.attempts.map((attempt) => attempt.problems.length)).toEqual([1, 0]);
    expect(drafts.has("raw/stop-here-2.json")).toBe(true);
    expect(pack.automatedChecksPassed).toBe(true);
  });

  test("gives up after the attempt limit and keeps the card out of the pack", async () => {
    const { run, spoken } = pipeline({ texts: ["no", "no", "no", generated()] });
    const { pack, reports } = await run();
    expect(reports[0]?.attempts).toHaveLength(3);
    expect(spoken).toEqual([]);
    expect(pack.phrases).toEqual([]);
    expect(pack.automatedChecksPassed).toBe(false);
  });

  test("renders a new take when the transcript differs, and keeps the rejected one aside", async () => {
    const { run, spoken, drafts } = pipeline({
      hear: (thai, seed) => (thai === maleThai && seed === 1 ? "จอดตลาดคะ" : thai),
    });
    const { pack, reports } = await run();
    expect(spoken).toEqual(["male 1", "male 2", "female 1"]);
    expect(reports[0]?.clips.male?.map((take) => take.problems.length)).toEqual([1, 0]);
    expect(drafts.has("rejected/1-stop-here-male.mp3")).toBe(true);
    expect(pack.automatedChecksPassed).toBe(true);
  });

  test("keeps a card out of the pack when one voice never passes", async () => {
    const { run, drafts } = pipeline({ lufs: () => -19 });
    const { pack, reports } = await run();
    expect(pack.phrases).toEqual([]);
    expect(reports[0]?.passed).toBe(false);
    expect(drafts.has("clips/stop-here-male.mp3")).toBe(false);
  });
});

test("keeps phrases in brief order however long each one takes", async () => {
  const ids = ["one", "two", "three", "four"];
  const firstIsSlow = Promise.withResolvers<void>();
  const { pack } = await runPipeline(
    { packId: "sampler", briefs: ids.map((id) => ({ ...statementBrief, id })), maxAttempts: 1 },
    {
      async write(brief) {
        if (brief.id === "one") await firstIsSlow.promise;
        if (brief.id === "two") firstIsSlow.resolve();
        return { text: generated(), inputTokens: 1, outputTokens: 1 };
      },
      async speak(thai) {
        return { mp3: new TextEncoder().encode(thai), credits: 1 };
      },
      async master(mp3) {
        return { mp3, lufs: -16, durationMs: 1 };
      },
      async transcribe(mp3) {
        return new TextDecoder().decode(mp3);
      },
      async save() {},
    },
  );
  expect(pack.phrases.map((card) => card.id)).toEqual(ids);
});

describe("reuseTexts", () => {
  const written = { text: "new", inputTokens: 1, outputTokens: 2 };
  const write = reuseTexts(new Map([["stop-here", "kept"]]), async () => written);

  test("keeps the text of a listed card without calling the model", async () => {
    expect(await write(statementBrief, [])).toEqual({
      text: "kept",
      inputTokens: 0,
      outputTokens: 0,
    });
  });

  test("writes a new text for an unlisted card, or once the kept one fails a check", async () => {
    expect(await write({ ...statementBrief, id: "other" }, [])).toEqual(written);
    expect(await write(statementBrief, ["male: too long."])).toEqual(written);
  });
});

describe("saysTheSame", () => {
  test("ignores spaces and punctuation, and accepts the spoken spelling of ไหม", () => {
    expect(saysTheSame("เปิดแอร์ ได้ไหมคะ", "เปิดแอร์ได้มั้ยคะ?")).toBe(true);
  });

  test("tells particles, tone marks and missing words apart", () => {
    expect(saysTheSame("จอดค่ะ", "จอดคะ")).toBe(false);
    expect(saysTheSame("ข้าว", "ขาว")).toBe(false);
    expect(saysTheSame("จอดตลาดครับ", "จอดตลาด")).toBe(false);
  });
});
