import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseStudioPack, type StudioPack, type Syllable } from "@streetthai/content";
import { afterEach, expect, test } from "vitest";
import {
  clipReader,
  ClipDownloadError,
  ClipTimingError,
  createClipTimer,
  CreditMeter,
  createDraftAligner,
  soundRate,
  timeClips,
  type Align,
  type ReadSound,
  type RunFfmpeg,
} from "../index.ts";
import { generatedPack } from "./builders.ts";
import { committed } from "./committed-library.ts";

const folders: string[] = [];

afterEach(async () => {
  for (const folder of folders.splice(0)) await rm(folder, { recursive: true });
});

test("times phrase lines, replies, dishes and words, leaves prices out and changes nothing else", async () => {
  const { pack, timed, asked } = await timing({});

  expect(asked).toHaveLength(10);
  expect(timed.phrases[0]?.lines.male.clip).toEqual({
    url: "clips/stop-here-male.mp3",
    source: "preview",
    timing: { starts: [0], ends: [0.4], length: 2 },
  });
  expect(timed.dishes[0]?.sentences.female.clip?.timing).toBeDefined();
  expect(timed.phrases[0]?.replyVariants[1]?.lines.male.clip?.timing).toBeDefined();
  expect(timed.prices).toEqual(pack.prices);
  expect(withoutTiming(timed)).toEqual(withoutTiming(pack));
  expect(parseStudioPack(timed)).toEqual(timed);
});

test("a clip that has its timing is not read or aligned again", async () => {
  const { timed } = await timing({});
  const again = await timing({}, timed);
  expect(again.asked).toEqual([]);
  expect(again.timed).toEqual(timed);
});

test("a pause is outside both syllables, and a repeat is aligned as the word it repeats", async () => {
  const { timed, asked } = await timing({}, packSaying("ช้าๆ นะครับ", "cháa cháa ná kráp"));
  expect(asked[0]).toBe("ช้าช้า นะครับ");
  expect(timed.phrases[0]?.lines.male.clip?.timing).toEqual({
    starts: [0, 0.3, 0.7, 0.9],
    ends: [0.3, 0.6, 0.9, 1.3],
    length: 2,
  });
});

test("a letter two syllables share ends the first where it starts the second", async () => {
  const { timed } = await timing({}, packSaying("มัสมั่นครับ", "mát sà màn kráp"));
  expect(timed.phrases[0]?.lines.male.clip?.timing).toMatchObject({
    starts: [0, 0.2, 0.3, 0.7],
    ends: [0.2, 0.3, 0.7, 1.1],
  });
});

test.each([
  ["of another text", (text: string) => evenly(`${text}ๆ`)],
  [
    "that starts after the end of the clip",
    (text: string) => evenly(`${" ".repeat(20)}${text}`).slice(20),
  ],
  ["with two syllables at one moment", (text: string) => evenly(text, 0)],
])("names every clip with an alignment %s and times none", async (_problem, characters) => {
  const failure = timing({ align: async (thai) => characters(thai) });
  await expect(failure).rejects.toBeInstanceOf(ClipTimingError);
  await expect(failure).rejects.toMatchObject({ problems: { length: 10 } });
});

test("a clip and text are aligned once, however often the command runs", async () => {
  const folder = await mkdtemp(join(tmpdir(), "alignments-"));
  folders.push(folder);
  const asked: string[] = [];
  const align = createDraftAligner(folder, async (thai) => {
    asked.push(thai);
    return evenly(thai);
  });
  const mp3 = new Uint8Array([1]);

  expect(await align("นะ", mp3)).toEqual(evenly("นะ"));
  expect(await align("นะ", mp3)).toEqual(evenly("นะ"));
  await align("คะ", mp3);
  await align("นะ", new Uint8Array([2]));
  expect(asked).toEqual(["นะ", "คะ", "นะ"]);
});

test("two clips with the same sound and text at one moment are aligned once", async () => {
  const folder = await mkdtemp(join(tmpdir(), "alignments-"));
  folders.push(folder);
  const asked: string[] = [];
  const answer = Promise.withResolvers<void>();
  const align = createDraftAligner(folder, async (thai) => {
    asked.push(thai);
    await answer.promise;
    return evenly(thai);
  });
  const both = [align("นะ", new Uint8Array([1])), align("นะ", new Uint8Array([1]))];
  answer.resolve();
  expect(await Promise.all(both)).toEqual([evenly("นะ"), evenly("นะ")]);
  expect(asked).toEqual(["นะ"]);
});

test("a refused alignment is asked for again", async () => {
  const folder = await mkdtemp(join(tmpdir(), "alignments-"));
  folders.push(folder);
  let isRefused = true;
  const align = createDraftAligner(folder, async (thai) => {
    if (isRefused) throw new Error("refused");
    return evenly(thai);
  });
  await expect(align("นะ", new Uint8Array([1]))).rejects.toThrow("refused");
  isRefused = false;
  expect(await align("นะ", new Uint8Array([1]))).toEqual(evenly("นะ"));
});

test("commands that time clips share one folder of paid alignments", async () => {
  const folder = await mkdtemp(join(tmpdir(), "draft-"));
  folders.push(folder);
  await mkdir(join(folder, "clips"));
  const pack = parseStudioPack(generatedPack());
  const clips = JSON.stringify(pack).match(/clips\/[^"]+/g) ?? [];
  await Promise.all(clips.map((clip) => writeFile(join(folder, clip), twoSecondClip)));
  const paid: string[] = [];
  const fetch = Object.assign(
    async (input: string | URL | Request, init?: RequestInit) => {
      const text = String((await new Request(input, init).formData()).get("text"));
      paid.push(text);
      return Response.json({ characters: evenly(text) });
    },
    { preconnect: () => {} },
  );

  const meter = new CreditMeter({}, "taxi", async () => {});
  const generated = await createClipTimer({ apiKey: "key", fetch, folder, meter, run: unheard })(
    pack,
  );
  expect(generated.phrases[0]?.lines.male.clip?.timing).toBeDefined();
  const bought = paid.length;
  expect(bought).toBeGreaterThan(0);
  expect(
    await createClipTimer({ apiKey: "key", fetch, folder, meter, run: unheard })(pack),
  ).toEqual(generated);
  expect(paid).toHaveLength(bought);
});

test("a published clip is downloaded, and a refused download names its address", async () => {
  const url = "https://audio.streetthai.test/a.mp3";
  expect(await clipReader("drafts", answering(200))(url)).toEqual(new Uint8Array([7]));
  await expect(clipReader("drafts", answering(404))(url)).rejects.toBeInstanceOf(ClipDownloadError);
});

test.each([
  ["becomes quiet", voiceIn([0.28, 1.16], [1.2, 1.38]), 1.16],
  ["never stops, at the start of the next syllable", voiceIn([0.28, 1.38]), 1.2],
  ["was quiet already, where the alignment ends it", voiceIn([0.28, 0.9], [1.2, 1.38]), 0.92],
])(
  "a last letter without length ends its syllable where the voice %s",
  async (_, readSound, end) => {
    const { timed } = await timing({ align: engineer, readSound }, sayingEngineer);
    expect(timed.phrases[0]?.lines.male.clip?.timing).toEqual({
      starts: [0.28, 0.48, 0.6, 0.7, 0.8, 1.2],
      ends: [0.48, 0.6, 0.68, 0.78, expect.closeTo(end, 1.5), 1.38],
      length: 2,
    });
  },
);

test("a voice that comes back before the next syllable shows no end, so the clip is refused", async () => {
  const readSound = voiceIn([0.28, 1], [1.06, 1.12], [1.2, 1.38]);
  await expect(timing({ align: engineer, readSound }, sayingEngineer)).rejects.toMatchObject({
    problems: [expect.stringContaining("does not show where the syllable ends")],
  });
});

test("every clip in the library keeps its times, and nobody reads or aligns it again", async () => {
  const adapters = { readClip: neverAsked, align: neverAsked, readSound: neverAsked };
  for (const pack of committed.published) expect(await timeClips(pack, adapters)).toEqual(pack);
});

interface Fakes {
  readonly align?: Align;
  readonly readSound?: ReadSound;
}

const sayingEngineer = packSaying("เป็นวิศวกรครับ", "bpen wít sà wá gɔɔn kráp");

/** What forced alignment answered for the man's "I'm an engineer.": the last letter of the word has no length. */
const engineer: Align = async (thai) => {
  if (thai !== "เป็นวิศวกรครับ") return evenly(thai);
  const starts = [0.28, 0.3, 0.34, 0.4, 0.48, 0.52, 0.6, 0.7, 0.8, 0.92, 1.2, 1.24, 1.28, 1.32];
  const ends = [0.3, 0.34, 0.4, 0.48, 0.52, 0.58, 0.68, 0.78, 0.92, 0.92, 1.24, 1.28, 1.32, 1.38];
  return [...thai].map((text, at) => ({ text, start: starts[at] ?? 0, end: ends[at] ?? 0 }));
};

const neverAsked = () => Promise.reject(new Error("a published clip was read"));

const unheard: RunFfmpeg = async () => ({ stdout: new Uint8Array(2), stderr: "" });

const silent: ReadSound = async () => new Int16Array(1);

async function timing(
  { align, readSound = silent }: Fakes,
  pack: StudioPack = parseStudioPack(generatedPack()),
) {
  const asked: string[] = [];
  const timed = await timeClips(pack, {
    readClip: async () => twoSecondClip,
    readSound,
    align: async (thai, mp3) => {
      asked.push(thai);
      return align === undefined ? evenly(thai) : align(thai, mp3);
    },
  });
  return { pack, timed, asked };
}

/** Every character takes a tenth of a second, or `each`. */
function evenly(thai: string, each = 0.1) {
  return [...thai].map((text, index) => ({ text, start: index * each, end: (index + 1) * each }));
}

/** A voice of 150 Hz between these moments, over the soft noise of a recording. */
function voiceIn(...spoken: readonly (readonly [number, number])[]): ReadSound {
  return async () =>
    Int16Array.from({ length: 2 * soundRate }, (_, at) => {
      const now = at / soundRate;
      const isSpoken = spoken.some(([from, to]) => now >= from && now < to);
      const voice = isSpoken ? 0.5 * Math.sin(2 * Math.PI * 150 * now) : 0;
      return Math.round((voice + 0.004 * Math.sin(2 * Math.PI * 1_733 * now)) * 32_767);
    });
}

/** An ID3 header with a 200 byte tag, then two seconds of 128 kbit/s. */
const twoSecondClip = new Uint8Array(10 + 200 + 32_000);
twoSecondClip.set([0x49, 0x44, 0x33, 3, 0, 0, 0, 0, 1, 72]);

function answering(status: number) {
  return Object.assign(async () => new Response(new Uint8Array([7]), { status }), {
    preconnect: () => {},
  });
}

function packSaying(thai: string, spelled: string): StudioPack {
  const pack = parseStudioPack(generatedPack({ prices: [], dishes: [], words: [] }));
  const [card] = pack.phrases;
  if (card === undefined) throw new Error("the fixture has no phrase");
  const male = { ...card.lines.male, thai, syllables: syllablesOf(spelled) };
  return { ...pack, phrases: [{ ...card, lines: { ...card.lines, male }, replyVariants: [] }] };
}

function syllablesOf(spelled: string): Syllable[] {
  return spelled
    .split(" ")
    .map((soundSpelling) => ({ soundSpelling, tone: "mid", joinsNext: false }));
}

function withoutTiming(pack: StudioPack): unknown {
  return JSON.parse(JSON.stringify(pack), (key, value) => (key === "timing" ? undefined : value));
}
