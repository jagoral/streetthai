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
  createDraftAligner,
  SyllableSplitError,
  thaiSyllables,
  timeClips,
  type Align,
} from "../index.ts";
import { generatedPack } from "./builders.ts";

const folders: string[] = [];

afterEach(async () => {
  for (const folder of folders.splice(0)) await rm(folder, { recursive: true });
});

test.each([
  ["leading vowels and clusters", "กะเพราไก่", "gà prao gài", "กะ|เพรา|ไก่"],
  ["a final consonant closes its own syllable", "รับบัตรไหม", "ráp bàt mái", "รับ|บัตร|ไหม"],
  ["vowels that are not written", "สแกนตลอด", "sà gɛɛn dtà lɔ̀ɔt", "ส|แกน|ต|ลอด"],
  ["silent letters", "แบงก์กี่เปอร์เซ็นต์", "bɛ́ng gìi bpəə sen", "แบงก์|กี่|เปอร์|เซ็นต์"],
  ["mai yamok, with a space or without", "ช้าๆ แรง ๆ", "cháa cháa rɛɛng rɛɛng", "ช้า|ๆ|แรง|ๆ"],
  ["spaces belong to no syllable", "ได้เลย รอนะ", "dâai ləəi rɔɔ ná", "ได้|เลย|รอ|นะ"],
  ["a letter that closes one syllable and opens the next", "มัสมั่น", "mát sà màn", "มัส|ส|มั่น"],
  ["vowels of two letters around the consonant", "เหนื่อยเดี๋ยว", "nʉ̀ai dǐao", "เหนื่อย|เดี๋ยว"],
])("finds the Thai of each syllable: %s", (_rule, thai, spelled, expected) => {
  const spans = thaiSyllables(thai, syllablesOf(spelled));
  expect(spans.map(({ from, to }) => thai.slice(from, to)).join("|")).toBe(expected);
});

test.each([
  ["a syllable too few", "ไม่เผ็ด", "mâi"],
  ["a syllable too many", "ไม่เผ็ด", "mâi pèt pèt"],
  ["another sound", "ไม่เผ็ด", "mâi gèt"],
])("refuses a line whose Sound Spelling has %s", (_problem, thai, spelled) => {
  expect(() => thaiSyllables(thai, syllablesOf(spelled))).toThrow(SyllableSplitError);
});

test("times phrase lines, replies and dishes, leaves prices out and changes nothing else", async () => {
  const { pack, timed, asked } = await timing({});

  expect(asked).toHaveLength(8);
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
  await expect(failure).rejects.toMatchObject({ problems: { length: 8 } });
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

  const generated = await createClipTimer({ apiKey: "key", fetch, folder })(pack);
  expect(generated.phrases[0]?.lines.male.clip?.timing).toBeDefined();
  const bought = paid.length;
  expect(bought).toBeGreaterThan(0);
  expect(await createClipTimer({ apiKey: "key", fetch, folder })(pack)).toEqual(generated);
  expect(paid).toHaveLength(bought);
});

test("a published clip is downloaded, and a refused download names its address", async () => {
  const url = "https://audio.streetthai.test/a.mp3";
  expect(await clipReader("drafts", answering(200))(url)).toEqual(new Uint8Array([7]));
  await expect(clipReader("drafts", answering(404))(url)).rejects.toBeInstanceOf(ClipDownloadError);
});

interface Fakes {
  readonly align?: Align;
}

async function timing({ align }: Fakes, pack: StudioPack = parseStudioPack(generatedPack())) {
  const asked: string[] = [];
  const timed = await timeClips(pack, {
    readClip: async () => twoSecondClip,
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

/** An ID3 header with a 200 byte tag, then two seconds of 128 kbit/s. */
const twoSecondClip = new Uint8Array(10 + 200 + 32_000);
twoSecondClip.set([0x49, 0x44, 0x33, 3, 0, 0, 0, 0, 1, 72]);

function answering(status: number) {
  return Object.assign(async () => new Response(new Uint8Array([7]), { status }), {
    preconnect: () => {},
  });
}

function packSaying(thai: string, spelled: string): StudioPack {
  const pack = parseStudioPack(generatedPack({ prices: [], dishes: [] }));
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
