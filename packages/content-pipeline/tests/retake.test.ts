import { parseStudioPack, type StudioPack } from "@streetthai/content";
import { describe, expect, test } from "vitest";
import {
  ApprovedLibrary,
  mostRetakes,
  publishPack,
  recordPack,
  type EarlierReport,
  type RecordingAdapters,
} from "../index.ts";
import { generatedPack, textPack } from "./builders.ts";
import { approvedOf, decided, libraryOf, settled } from "./library-builders.ts";

const published = parseStudioPack(generatedPack());
const clipName = "stop-here-female";

describe("a retake", () => {
  test("speaks only the named clip, and every other line keeps its published one", async () => {
    const { run, spoken } = recorder();
    const { pack, reports } = await run([clipName]);
    expect(spoken).toHaveLength(1);
    expect(reports.flatMap(({ takes }) => Object.keys(takes))).toEqual([clipName]);
    expect(femaleClip(pack)).toBe(`clips/${clipName}.mp3`);
    const [before] = published.phrases;
    expect(pack.phrases[0]?.lines.male).toEqual(before?.lines.male);
    expect(pack.phrases[0]?.replyVariants).toEqual(before?.replyVariants);
    expect([pack.words, pack.prices]).toEqual([published.words, published.prices]);
  });

  test("asks for a sound that no earlier take had", async () => {
    const fresh = recorder();
    await fresh.run([clipName]);
    expect(fresh.seeds).toEqual([4]);

    const good = { thai: "ค่ะ", credits: 9, transcript: "ค่ะ", lufs: -16, durationMs: 900 };
    const takes = { [clipName]: [{ ...good, seed: 1, problems: [] }] };
    const again = recorder();
    await again.run([clipName], { earlierReports: [{ id: "stop-here", failure: null, takes }] });
    expect(again.seeds).toEqual([2]);
  });

  test("that fails the sound checks can never be published", async () => {
    const { run, seeds } = recorder("another word");
    const { pack, reports } = await run([clipName]);
    expect(seeds).toHaveLength(3);
    expect(reports.find(({ id }) => id === "stop-here")?.failure).toContain(clipName);
    await expect(publish(pack)).rejects.toThrow("did not pass their checks");
  });

  test("that is published gets an address of its own", async () => {
    const { run } = recorder();
    const { pack } = await run([clipName]);
    const { shipped, keys } = await publish(pack);
    expect(keys).toEqual([expect.stringMatching(/^preview\/draft\/stop-here-female-[0-9a-f]{12}/)]);
    expect(femaleClip(shipped)).toBe(`https://audio.test/${keys[0]}`);
    expect(femaleClip(shipped)).not.toBe(femaleClip(published));
  });

  const library = settled(libraryOf(published));
  const held = ApprovedLibrary.open(decided(library, "hold", ["stop-here"]));
  const unheard = approvedOf(parseStudioPack(textPack()));
  const tooMany = Array.from({ length: mostRetakes + 1 }, () => clipName);
  test.each([
    ["an unknown clip", approvedOf(published), ["stop-here-femal"], "has no published clip"],
    ["an item instead of a clip", approvedOf(published), ["stop-here"], "has no published clip"],
    ["a whole Topic", approvedOf(published), ["draft"], "has no published clip"],
    ["one unknown clip among good ones", approvedOf(published), [clipName, "x"], "x has no"],
    ["a held item", held, [clipName], "The owner holds it."],
    ["a clip that was never recorded", unheard, [clipName], "has no published clip"],
    ["too many clips", approvedOf(published), tooMany, `At most ${mostRetakes}`],
  ])("of %s is refused and speaks nothing", async (_case, gated, names, reason) => {
    const { run, spoken } = recorder();
    await expect(run(names, { library: gated })).rejects.toThrow(reason);
    expect(spoken).toEqual([]);
  });

  test("is refused while another line has no clip, which it would record too", async () => {
    const [text] = parseStudioPack(textPack()).words;
    if (text === undefined) throw new TypeError("the fixture has no word");
    const syllables = ["ná", "kráp"].map((soundSpelling) => ({
      soundSpelling,
      tone: "high" as const,
      joinsNext: false,
    }));
    const lines = { ...text.lines, male: { ...text.lines.male, thai: "นะครับ", syllables } };
    const mixed = { ...published, words: [{ ...text, lines }] };
    const { run, spoken } = recorder();
    await expect(run([clipName], { library: approvedOf(mixed) })).rejects.toThrow(
      `${text.id}-male has no clip yet`,
    );
    expect(spoken).toEqual([]);
  });
});

interface Options {
  readonly library?: ApprovedLibrary;
  readonly earlierReports?: readonly EarlierReport[];
}

function recorder(heard?: string) {
  const spoken: string[] = [];
  const seeds: number[] = [];
  const adapters: RecordingAdapters = {
    async speak(thai, _voice, seed) {
      spoken.push(thai);
      seeds.push(seed);
      return { mp3: new TextEncoder().encode(thai), credits: 10 };
    },
    master: async (mp3) => ({ mp3, lufs: -16, durationMs: 900 }),
    transcribe: async (mp3) => heard ?? new TextDecoder().decode(mp3),
    align: async () => [],
    cutFrom: async (mp3) => mp3,
    save: async () => {},
  };
  return {
    spoken,
    seeds,
    run: (retakes: readonly string[], options: Options = {}) =>
      recordPack(
        { library: approvedOf(published), topicId: "draft", maxAttempts: 3, retakes, ...options },
        adapters,
      ),
  };
}

async function publish(draft: StudioPack) {
  const keys: string[] = [];
  const shipped = await publishPack(
    { library: approvedOf(published), draft, publicBaseUrl: "https://audio.test" },
    {
      readClip: async (path) => new TextEncoder().encode(path),
      upload: async (key) => {
        if (key.includes(clipName)) keys.push(key);
      },
    },
  );
  return { shipped, keys };
}

function femaleClip(pack: StudioPack): string | undefined {
  return pack.phrases[0]?.lines.female.clip?.url;
}
