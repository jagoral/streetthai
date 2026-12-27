import * as fc from "fast-check";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { parseStudioPack, SyllableSplitError } from "@streetthai/content";
import { tones, type Tone } from "@streetthai/ui";
import {
  checkDish,
  checkPhrase,
  checkPrice,
  numberReadings,
  soundSpellingProblems,
  toneEvidence,
  toneMismatches,
  type ToneLine,
} from "../index.ts";

const priceBrief = { id: "price", situation: "At a stall" };

interface GeneratedSyllable {
  readonly onset: string;
  readonly vowel: string;
  readonly coda: string;
}

interface Word {
  readonly thai: string;
  readonly syllables: readonly SpokenSyllable[];
}

interface SpokenSyllable {
  readonly soundSpelling: string;
  readonly tone: Tone;
}

interface Line {
  readonly words: readonly Word[];
  readonly spaces: readonly boolean[];
  readonly polite: boolean;
}

const sampled = { seed: 20261223, numRuns: 5000 } as const;

/** The sampled cases in tests of a tenth of a second. Its own seed keeps each part from repeating another. */
const sampledParts = Array.from({ length: 8 }, (_, index) => ({
  part: index + 1,
  seed: sampled.seed + index,
  numRuns: sampled.numRuns / 8,
}));

const markOf: Readonly<Record<Tone, string>> = {
  mid: "",
  low: "\u0300",
  falling: "\u0302",
  high: "\u0301",
  rising: "\u030c",
};

const onsets = [
  ..."bp dt g p t k b d ng j ch s f h m n y r l w".split(" "),
  ..."gr gl gw kr kl kw pr pl bpr bpl dtr".split(" "),
  "",
];
const shortVowels = "a i ʉ u e ɛ o ɔ ə".split(" ");
const vowelsThatTakeFinals = [...shortVowels, ..."aa ii ʉʉ uu ee ɛɛ oo ɔɔ əə ia ʉa ua".split(" ")];
const offglides = "ai aai ao aao əəi ɔi ɔɔi ui ooi iu eo eeo ɛo ɛɛo uai iao ʉai".split(" ");
const stops = ["p", "t", "k"];
const finals = ["", ...stops, "m", "n", "ng"];

const generatedSyllables: readonly GeneratedSyllable[] = onsets.flatMap((onset) => [
  ...vowelsThatTakeFinals.flatMap((vowel) => finals.map((coda) => ({ onset, vowel, coda }))),
  ...offglides.map((vowel) => ({ onset, vowel, coda: "" })),
]);

const corpus = z
  .array(
    z.object({
      id: z.string(),
      rawThai: z.string(),
      soundSpelling: z.string(),
      tones: z.array(z.enum(tones)),
    }),
  )
  .parse(
    JSON.parse(
      readFileSync(
        join(import.meta.dirname, "../../../src/content/fixtures/g2p-golden-corpus.json"),
        "utf8",
      ),
    ),
  );

describe("tones and Sound Spelling", () => {
  test("the generated syllables are the 32 onsets by 164 rhymes that ADR-0010 records", () => {
    expect(onsets).toHaveLength(32);
    expect(generatedSyllables).toHaveLength(32 * 164);
  });

  test("every golden-corpus syllable passes with its recorded tone and with no other", () => {
    expect(corpus).toHaveLength(50);
    const wrong = corpus.flatMap((entry) => {
      const spellings = entry.soundSpelling.split(/[\s-]+/);
      expect(spellings).toHaveLength(entry.tones.length);
      return spellings.flatMap((spelling, index) =>
        tones
          .filter((tone) => passes(spelling, tone) !== (tone === entry.tones[index]))
          .map((tone) => `${entry.id} ${spelling} ${tone}`),
      );
    });
    expect(wrong).toEqual([]);
  });

  test("every chapter 06 syllable passes only with the tone it is marked with, and a stopped one is never mid or rising", () => {
    const wrong = generatedSyllables.flatMap((syllable) =>
      tones.flatMap((marked) => {
        const spelling = spell(syllable, marked);
        const sayable = !(isStopped(syllable) && (marked === "mid" || marked === "rising"));
        return tones
          .filter((tone) => passes(spelling, tone) !== (sayable && tone === marked))
          .map((tone) => `${spelling} ${tone}`);
      }),
    );
    expect(wrong.slice(0, 20)).toEqual([]);
  });

  test("a decomposed spelling passes only where NFC keeps it decomposed", () => {
    const wrong = sayableSpellings().filter(({ soundSpelling, tone }) => {
      const decomposed = soundSpelling.normalize("NFD");
      return passes(decomposed, tone) !== (decomposed === soundSpelling);
    });
    expect(wrong.slice(0, 20)).toEqual([]);
  });

  test("a tone mark passes only once, on the first vowel letter", () => {
    const wrong = generatedSyllables.flatMap((syllable) => {
      const { onset, vowel, coda } = syllable;
      const letters = [...onset, ...vowel, ...coda];
      return tones
        .filter((tone) => tone !== "mid" && !(isStopped(syllable) && tone === "rising"))
        .flatMap((tone) => {
          const misplaced = letters.flatMap((_, index) =>
            index === onset.length ? [] : [markLetter(letters, index, markOf[tone])],
          );
          const doubled = markLetter(letters, onset.length, markOf[tone].repeat(2));
          return [...misplaced, doubled].filter((spelling) => passes(spelling, tone));
        });
    });
    expect(wrong.slice(0, 20)).toEqual([]);
  });
});

describe("tones derived from the Thai letters", () => {
  test("every living consonant follows the spelling rules under every mark and ending", () => {
    const letters = Object.values(consonantsByClass).join("");
    expect(new Set(letters).size).toBe(42);
    const wrong = Object.entries(consonantsByClass).flatMap(([name, consonants]) =>
      [...consonants].flatMap((consonant) =>
        toneForms.flatMap(({ write, rhyme, said }) => {
          const tone = said[name === "low" ? 0 : name === "mid" ? 1 : 2];
          const thai = write.replace("-", consonant);
          const soundSpelling = `${onsetSounds.get(consonant)}${rhyme}`;
          return tones
            .filter((candidate) => {
              const line = {
                thai,
                syllables: [{ soundSpelling, tone: candidate, joinsNext: false }],
              };
              return (toneMismatches(line).length === 0) !== (candidate === tone);
            })
            .map((candidate) => `${thai} ${candidate}`);
        }),
      ),
    );
    expect(wrong).toEqual([]);
  });

  test("a consonant said inside a vowel written before it gives its class to the next syllable", () => {
    const wrong = Object.entries(consonantsByClass).flatMap(([name, consonants]) =>
      [...consonants].flatMap((consonant) =>
        [..."งญนมยรลว"].flatMap((following) => {
          const first = name === "low" ? "high" : "low";
          const second = name === "high" ? "rising" : "mid";
          const thai = `แ${consonant}${following}ง`;
          const spelled = [
            spell({ onset: onsetSounds.get(consonant) ?? "", vowel: "a", coda: "" }, first),
            spell({ onset: onsetSounds.get(following) ?? "", vowel: "ɛɛ", coda: "ng" }, second),
          ];
          return tones.flatMap((one) =>
            tones
              .filter((other) => {
                const syllables = [one, other].map((tone, index) => ({
                  soundSpelling: spelled[index] ?? "",
                  tone,
                  joinsNext: index === 0,
                }));
                const agrees = toneMismatches({ thai, syllables }).length === 0;
                return agrees !== (one === first && other === second);
              })
              .map((other) => `${thai} ${one} ${other}`),
          );
        }),
      ),
    );
    expect(wrong).toEqual([]);
  });

  test("every tone of the committed content follows from its letters, or waits for a native verdict", () => {
    const found = committedLines.flatMap((line) =>
      toneMismatches(line).map(({ word: thai }) => thai),
    );
    expect(new Set(found)).toEqual(new Set(awaitingNativeVerdict));
  });

  test("a word that waits for a native verdict has the tones its dictionary entry gives", () => {
    const unproven = committedLines
      .flatMap((line) => toneMismatches(line, toneEvidence))
      .map(({ word: thai }) => thai)
      .filter((thai) => awaitingNativeVerdict.includes(thai));
    expect(unproven).toEqual([]);
  });

  test("the parts hold every committed line once", () => {
    expect(committedParts.flatMap(({ lines: part }) => part)).toEqual(committedLines);
  });

  test.each(committedParts)("a wrong tone anywhere in $name is found", ({ lines: part }) => {
    const missed = part
      .map((line) => ({ line, known: JSON.stringify(toneMismatches(line)) }))
      .flatMap(({ line, known }) =>
        line.syllables.flatMap((syllable, index) =>
          tones
            .filter((tone) => tone !== syllable.tone)
            .filter((tone) => {
              const syllables = line.syllables.with(index, { ...syllable, tone });
              return JSON.stringify(toneMismatches({ ...line, syllables })) === known;
            })
            .map((tone) => `${line.thai} ${syllable.soundSpelling} ${tone}`),
        ),
      );
    expect(missed).toEqual([]);
  });

  test("the golden corpus agrees, except in the spoken forms it records on purpose", () => {
    const readable = corpus.flatMap(({ rawThai, soundSpelling, tones: said }) => {
      const parts = soundSpelling
        .split(" ")
        .flatMap((spelled) =>
          spelled
            .split("-")
            .map((part, index, all) => ({ part, joinsNext: index < all.length - 1 })),
        );
      const syllables = parts.map(({ part, joinsNext }, index) => ({
        soundSpelling: part,
        tone: said[index] ?? "mid",
        joinsNext,
      }));
      return mismatchesIfReadable({ thai: rawThai, syllables });
    });
    expect(readable.length).toBeGreaterThanOrEqual(20);
    expect(readable.flat()).toEqual(["หนึ่ง low", "เขา rising"]);
  });
});

describe("number readings", () => {
  test("every reading of every price from 1 to 9,999 baht says that price, in the form asked for", () => {
    const wrong = everyPrice().flatMap((amount) =>
      (["full", "short"] as const).flatMap((reading) => {
        const said = numberReadings(amount, reading);
        const amountSaid =
          reading === "short" && amountsWithShortForm.includes(amount)
            ? amountSaidShort
            : amountSaidInFull;
        return said.length > 0 && said.every((text) => amountSaid(text) === amount)
          ? []
          : [`${amount} ${reading}: ${said.join(" or ")}`];
      }),
    );
    expect(wrong.slice(0, 20)).toEqual([]);
  });

  test.each([
    [100, ["ร้อยหนึ่ง", "ร้อยนึง"]],
    [120, ["ร้อยยี่"]],
    [1200, ["พันสอง"]],
    [1500, ["พันห้า"]],
    [250, ["สองร้อยห้าสิบ"]],
  ])("the short reading of %i is exactly chapter 07's %j", (amount, said) => {
    expect(numberReadings(amount, "short")).toEqual(said);
  });
});

describe("polite particles", () => {
  test.each(sampledParts)(
    "a Phrase Card and its Reply Variants end as chapter 06 says, in both voices, part $part",
    ({ seed, numRuns }) => {
      const reply = fc.record({ question: fc.boolean(), line: lines(fc.boolean()) });
      fc.assert(
        fc.property(
          fc.boolean(),
          lines(fc.constant(true)),
          fc.boolean(),
          fc.tuple(reply, reply),
          (question, line, withPronoun, replies) => {
            const male = withPronoun ? startingWith(malePronoun, line) : line;
            const female = withPronoun ? startingWith(femalePronoun, line) : line;
            const check = checkPhrase(
              {
                id: "phrase",
                situation: "At a stall",
                intent: "Ask.",
                sentence: question ? "question" : "statement",
                replies: 2,
              },
              JSON.stringify({
                meaning: "A phrase.",
                tip: "Say it slowly.",
                line: written(male, true),
                ...(withPronoun ? { female: written(female, true) } : {}),
                replies: replies.map((variant) => ({
                  meaning: "A reply.",
                  question: variant.question,
                  line: written(variant.line),
                })),
              }),
            );
            expect(check).toMatchObject({ ok: true });
            if (!check.ok) return;
            expect(check.item.lines).toEqual({
              male: { ...spokenByMan(male), wordMeanings: meaningsOf(male) },
              female: { ...spokenByWoman(female, question), wordMeanings: meaningsOf(female) },
            });
            expect(check.item.replyVariants.map((variant) => variant.lines)).toEqual(
              replies.map((variant) => ({
                male: spokenByMan(variant.line),
                female: spokenByWoman(variant.line, variant.question),
              })),
            );
          },
        ),
        { seed, numRuns },
      );
    },
  );

  test.each(sampledParts)(
    "a price ends as chapter 06 says, in both voices, and passes for no other amount, part $part",
    ({ seed, numRuns }) => {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 9999 }),
          fc.integer({ min: 1, max: 9999 }),
          fc.constantFrom("full", "short"),
          fc.nat(),
          fc.subarray([allTogether]),
          fc.subarray([baht]),
          fc.option(fc.constantFrom(...highEndings), { nil: undefined }),
          (amount, other, reading, pick, before, after, ending) => {
            const readings = numberReadings(amount, reading);
            const number = numeralsIn(readings[pick % readings.length] ?? "");
            const words = [...before, ...number, ...after, ...(ending ? [ending] : [])];
            const line: Line = { words, spaces: [], polite: true };
            const text = JSON.stringify({ line: written(line, true) });
            const check = checkPrice({ ...priceBrief, amount, reading }, text);
            expect(check).toMatchObject({ ok: true, item: { amount } });
            if (!check.ok) return;
            const wordMeanings = meaningsOf(line);
            expect(check.item.lines).toEqual({
              male: { ...spokenByMan(line), wordMeanings },
              female: { ...spokenByWoman(line, false), wordMeanings },
            });
            for (const wrong of [amount - 1, amount + 1, amount * 10, other]) {
              if (wrong === amount || wrong < 1 || wrong > 9999) continue;
              const brief = { ...priceBrief, amount: wrong, reading };
              expect({ wrong, ok: checkPrice(brief, text).ok }).toEqual({ wrong, ok: false });
            }
          },
        ),
        { seed, numRuns },
      );
    },
  );

  test.each(sampledParts)(
    "a dish order ends as chapter 06 says, in both voices, part $part",
    ({ seed, numRuns }) => {
      fc.assert(
        fc.property(lines(fc.constant(true)), (spaced) => {
          const line = { ...spaced, spaces: [] };
          const check = checkDish(
            { id: "dish", name: "Dish", dishKind: "rice", description: "A dish" },
            JSON.stringify({ line: written(line) }),
          );
          expect(check).toMatchObject({ ok: true });
          if (!check.ok) return;
          expect(check.item.sentences).toEqual({
            male: spokenByMan(line),
            female: spokenByWoman(line, false),
          });
        }),
        { seed, numRuns },
      );
    },
  );
});

const consonantsByClass = {
  low: "คฆงชซฌญฑฒณทธนพฟภมยรลวฬฮ",
  mid: "กจฎฏดตบปอ",
  high: "ขฉฐถผฝศษสห",
} as const;

const soundLetters = {
  bp: "ป",
  dt: "ตฏ",
  g: "ก",
  p: "ผพภ",
  t: "ถทธฐฑฒ",
  k: "ขคฆ",
  "": "อ",
  b: "บ",
  d: "ดฎ",
  ng: "ง",
  j: "จ",
  ch: "ฉชฌ",
  s: "สศษซ",
  f: "ฝฟ",
  h: "หฮ",
  m: "ม",
  n: "นณ",
  y: "ยญ",
  r: "ร",
  l: "ลฬ",
  w: "ว",
} as const;

const onsetSounds = new Map(
  Object.entries(soundLetters).flatMap(([sound, letters]) =>
    [...letters].map((letter): [string, string] => [letter, sound]),
  ),
);

/** How a syllable is written around its consonant, and its tone for a low, mid and high one. */
const toneForms: readonly ToneForm[] = [
  { write: "-า", rhyme: "aa", said: ["mid", "mid", "rising"] },
  { write: "-าน", rhyme: "aan", said: ["mid", "mid", "rising"] },
  { write: "ไ-", rhyme: "ai", said: ["mid", "mid", "rising"] },
  { write: "-่า", rhyme: "aa", said: ["falling", "low", "low"] },
  { write: "-้า", rhyme: "aa", said: ["high", "falling", "falling"] },
  { write: "-๊า", rhyme: "aa", said: ["high", "high", "high"] },
  { write: "-๋า", rhyme: "aa", said: ["rising", "rising", "rising"] },
  { write: "-ะ", rhyme: "a", said: ["high", "low", "low"] },
  { write: "-ัก", rhyme: "ak", said: ["high", "low", "low"] },
  { write: "-าก", rhyme: "aak", said: ["falling", "low", "low"] },
  { write: "เ-ีย", rhyme: "ia", said: ["mid", "mid", "rising"] },
  { write: "เ-ือด", rhyme: "ʉat", said: ["falling", "low", "low"] },
];

interface ToneForm {
  readonly write: string;
  readonly rhyme: string;
  readonly said: readonly [low: Tone, mid: Tone, high: Tone];
}

/** Words whose spoken tone the letters do not show and no chapter or corpus entry fixes. */
const awaitingNativeVerdict = [
  "คลาส",
  "จักรยาน",
  "ฉัน",
  "ชาร์จ",
  "ซีรีส์",
  "ตำรวจ",
  "พาสปอร์ต",
  "มังสวิรัติ",
  "มิเตอร์",
  "วิศวกร",
  "สลิป",
  "สวิตช์",
  "สวิตเซอร์แลนด์",
  "สวีเดน",
  "ออสเตรีย",
  "ออสเตรเลีย",
  "อิตาลี",
  "อิสราเอล",
  "เขา",
  "เชฟ",
  "เดนมาร์ก",
  "เนเธอร์แลนด์",
  "เบลเยียม",
  "แล้วก็",
  "โปรแกรมเมอร์",
  "ไซส์",
];

const packsDir = join(import.meta.dirname, "../../../src/content/packs");
const committedLines: readonly ToneLine[] = readdirSync(packsDir)
  .map((file) => parseStudioPack(JSON.parse(readFileSync(join(packsDir, file), "utf8"))))
  .flatMap((pack) => [
    ...pack.phrases.flatMap((card) => [
      card.lines,
      ...card.replyVariants.map((reply) => reply.lines),
    ]),
    ...pack.prices.map((item) => item.lines),
    ...pack.dishes.map((dish) => dish.sentences),
    ...pack.words.map((card) => card.lines),
  ])
  .flatMap((said) => Object.values(said));

const linesInPart = 100;

/** The committed lines in parts of one size, so that more content makes more tests and never a longer one. */
const committedParts = Array.from(
  { length: Math.ceil(committedLines.length / linesInPart) },
  (_, index) => {
    const from = index * linesInPart;
    const part = committedLines.slice(from, from + linesInPart);
    return { name: `committed lines ${from + 1} to ${from + part.length}`, lines: part };
  },
);

/** Corpus Thai is often chat slang or digits, which no spelling can be divided into. */
function mismatchesIfReadable(line: ToneLine): readonly (readonly string[])[] {
  try {
    return [toneMismatches(line).map(({ word: thai, derived }) => `${thai} ${derived}`)];
  } catch (error) {
    if (error instanceof SyllableSplitError) return [];
    throw error;
  }
}

function passes(spelling: string, tone: Tone): boolean {
  return soundSpellingProblems(spelling, tone).length === 0;
}

function spell({ onset, vowel, coda }: GeneratedSyllable, tone: Tone): string {
  return markLetter([...onset, ...vowel, ...coda], onset.length, markOf[tone]);
}

function markLetter(letters: readonly string[], marked: number, mark: string): string {
  return letters
    .map((letter, index) => (index === marked ? `${letter}${mark}` : letter))
    .join("")
    .normalize("NFC");
}

function isStopped({ vowel, coda }: GeneratedSyllable): boolean {
  return stops.includes(coda) || (coda === "" && shortVowels.includes(vowel));
}

function sayableSpellings(): readonly SpokenSyllable[] {
  return generatedSyllables.flatMap((syllable) =>
    tones
      .filter((tone) => !(isStopped(syllable) && (tone === "mid" || tone === "rising")))
      .map((tone) => ({ soundSpelling: spell(syllable, tone), tone })),
  );
}

function everyPrice(): readonly number[] {
  return Array.from({ length: 9999 }, (_, index) => index + 1);
}

const threeToNine: Readonly<Record<string, number>> = {
  สาม: 3,
  สี่: 4,
  ห้า: 5,
  หก: 6,
  เจ็ด: 7,
  แปด: 8,
  เก้า: 9,
};
const oneToNine: Readonly<Record<string, number>> = { หนึ่ง: 1, สอง: 2, ...threeToNine };
const tensLead: Readonly<Record<string, number>> = { ยี่: 2, ...threeToNine };

const anyOf = (words: Readonly<Record<string, number>>) => Object.keys(words).join("|");
const fullPattern = new RegExp(
  `^(?:(?<thousands>${anyOf(oneToNine)})พัน)?` +
    `(?<hundred>(?<hundreds>${anyOf(oneToNine)})?ร้อย)?` +
    `(?<ten>(?<tens>${anyOf(tensLead)})?สิบ)?` +
    `(?<ones>${anyOf(oneToNine)}|เอ็ด)?$`,
  "u",
);

const amountsWithShortForm = [100, 1000].flatMap((unit) => [
  unit,
  ...[2, 3, 4, 5, 6, 7, 8, 9].map((next) => unit + (next * unit) / 10),
]);

function amountSaidShort(text: string): number | undefined {
  const [, unit, rest = ""] = /^(ร้อย|พัน)(.+)$/u.exec(text) ?? [];
  if (unit === undefined) return undefined;
  const size = unit === "พัน" ? 1000 : 100;
  if (rest === "นึง" || rest === "หนึ่ง") return size;
  const next = (size === 100 ? tensLead : { สอง: 2, ...threeToNine })[rest];
  return next === undefined ? undefined : size + (next * size) / 10;
}

function amountSaidInFull(text: string): number | undefined {
  const said = fullPattern.exec(text)?.groups;
  if (said === undefined || text === "") return undefined;
  const { thousands, hundred, hundreds, ten, tens, ones } = said;
  const oneLeftOut = hundred !== undefined && hundreds === undefined;
  if (oneLeftOut && (thousands !== undefined || ten === undefined)) return undefined;
  const standsAlone = (thousands ?? hundred ?? ten) === undefined;
  if (ones === (standsAlone ? "เอ็ด" : "หนึ่ง")) return undefined;
  return (
    1000 * (oneToNine[thousands ?? ""] ?? 0) +
    100 * (oneLeftOut ? 1 : (oneToNine[hundreds ?? ""] ?? 0)) +
    10 * (ten === undefined ? 0 : (tensLead[tens ?? ""] ?? 1)) +
    (ones === "เอ็ด" ? 1 : (oneToNine[ones ?? ""] ?? 0))
  );
}

const numerals = [
  word("หนึ่ง", ["nʉ̀ng", "low"]),
  word("นึง", ["nʉng", "mid"]),
  word("สอง", ["sɔ̌ɔng", "rising"]),
  word("สาม", ["sǎam", "rising"]),
  word("สี่", ["sìi", "low"]),
  word("ห้า", ["hâa", "falling"]),
  word("หก", ["hòk", "low"]),
  word("เจ็ด", ["jèt", "low"]),
  word("แปด", ["bpɛ̀ɛt", "low"]),
  word("เก้า", ["gâao", "falling"]),
  word("เอ็ด", ["èt", "low"]),
  word("ยี่", ["yîi", "falling"]),
  word("สิบ", ["sìp", "low"]),
  word("ร้อย", ["rɔ́ɔi", "high"]),
  word("พัน", ["pan", "mid"]),
];

function numeralsIn(reading: string): readonly Word[] {
  const pattern = new RegExp(numerals.map(({ thai }) => thai).join("|"), "gu");
  return [...reading.matchAll(pattern)].flatMap(([thai]) =>
    numerals.filter((numeral) => numeral.thai === thai),
  );
}

const baht = word("บาท", ["bàat", "low"]);
const allTogether = word("ทั้งหมด", ["táng", "high"], ["mòt", "low"]);
const malePronoun = word("ผม", ["pǒm", "rising"]);
const femalePronoun = word("ฉัน", ["chán", "high"]);

const softeners = [
  word("นะ", ["ná", "high"]),
  word("สิ", ["sì", "low"]),
  word("ล่ะ", ["lâ", "falling"]),
];
const questionEndings = [word("ไหม", ["mái", "high"]), word("เหรอ", ["rə̌ə", "rising"])];
const highEndings = [...softeners, ...questionEndings];
const plainWords = [
  word("ไม่", ["mâi", "falling"]),
  word("รู้", ["rúu", "high"]),
  word("ว่า", ["wâa", "falling"]),
  word("เท่าไหร่", ["tâo", "falling"], ["rài", "low"]),
  word("เผ็ด", ["pèt", "low"]),
  word("หน่อย", ["nɔ̀i", "low"]),
  word("ได้", ["dâai", "falling"]),
  word("เลย", ["ləəi", "mid"]),
  word("อร่อย", ["à", "low"], ["rɔ̀i", "low"]),
  word("แล้ว", ["lɛ́ɛo", "high"]),
  word("ชนะ", ["chá", "high"], ["ná", "high"]),
  word("ผ้าไหม", ["pâa", "falling"], ["mǎi", "rising"]),
];

function word(thai: string, ...syllables: readonly (readonly [string, Tone])[]): Word {
  return { thai, syllables: syllables.map(([soundSpelling, tone]) => ({ soundSpelling, tone })) };
}

function lines(polite: fc.Arbitrary<boolean>): fc.Arbitrary<Line> {
  return fc
    .record({
      start: fc.array(fc.constantFrom(...plainWords, ...softeners), { maxLength: 5 }),
      last: fc.oneof(fc.constantFrom(...plainWords), fc.constantFrom(...highEndings)),
      spaces: fc.array(fc.boolean(), { maxLength: 5 }),
      polite,
    })
    .map(({ start, last, ...rest }) => ({ words: [...start, last], ...rest }));
}

function startingWith(first: Word, line: Line): Line {
  return { ...line, words: [first, ...line.words] };
}

function meaningsOf({ words }: Line): readonly string[] {
  return words.map((_, index) => `word ${index}`);
}

function written({ words, spaces, polite }: Line, explained = false): string {
  const tokens = words.flatMap(({ thai, syllables }, index) => [
    `${thai}=${syllables.map(({ soundSpelling, tone }) => `${soundSpelling}:${tone.charAt(0)}`).join("-")}${explained ? `=word_${index}` : ""}`,
    ...(hasSpaceAfter(words, spaces, index) ? ["_"] : []),
  ]);
  return [...tokens, ...(polite ? ["*"] : [])].join(" ");
}

function hasSpaceAfter(words: readonly Word[], spaces: readonly boolean[], index: number): boolean {
  return spaces[index] === true && index < words.length - 1;
}

function spokenByMan(line: Line) {
  return line.polite ? spoken(line, "ครับ", "kráp", "high") : spoken(line);
}

function spokenByWoman(line: Line, question: boolean) {
  if (!line.polite) return spoken(line);
  const last = line.words.at(-1)?.thai;
  const endsWith = (endings: readonly Word[]) => endings.some(({ thai }) => thai === last);
  const embedsQuestion = line.words.some(({ thai }) => thai === "ว่า");
  return question || endsWith(softeners) || (endsWith(questionEndings) && !embedsQuestion)
    ? spoken(line, "คะ", "ká", "high")
    : spoken(line, "ค่ะ", "kâ", "falling");
}

function spoken({ words, spaces }: Line, script = "", particle?: string, tone?: Tone) {
  const thai = words
    .map((each, index) => (hasSpaceAfter(words, spaces, index) ? `${each.thai} ` : each.thai))
    .join("");
  const syllables = words.flatMap((each) =>
    each.syllables.map((syllable, index) => ({
      ...syllable,
      joinsNext: index < each.syllables.length - 1,
    })),
  );
  return particle === undefined
    ? { thai, syllables }
    : {
        thai: `${thai}${script}`,
        particle,
        syllables: [...syllables, { soundSpelling: particle, tone, joinsNext: false }],
      };
}
