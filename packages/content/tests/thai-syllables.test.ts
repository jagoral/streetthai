import { expect, test } from "vitest";
import {
  createContentCatalog,
  sentenceStarts,
  SyllableSplitError,
  thaiSyllables,
  thaiWords,
  type Syllable,
} from "../index.ts";
import { committedLibrary } from "../committed.ts";
import { cardsOf } from "./builders.ts";

const catalog = createContentCatalog("internal", committedLibrary);
const [phrases, prices, dishes] = await Promise.all([
  cardsOf(catalog),
  catalog.listPrices(),
  catalog.listDishes(),
]);

test.each([
  ["leading vowels and clusters", "กะเพราไก่", "gà prao gài", "กะ|เพรา|ไก่"],
  ["a final consonant closes its own syllable", "รับบัตรไหม", "ráp bàt mái", "รับ|บัตร|ไหม"],
  ["vowels that are not written", "สแกนตลอด", "sà gɛɛn dtà lɔ̀ɔt", "ส|แกน|ต|ลอด"],
  ["silent letters", "แบงก์กี่เปอร์เซ็นต์", "bɛ́ng gìi bpəə sen", "แบงก์|กี่|เปอร์|เซ็นต์"],
  ["mai yamok, with a space or without", "ช้าๆ แรง ๆ", "cháa cháa rɛɛng rɛɛng", "ช้า|ๆ|แรง|ๆ"],
  ["spaces belong to no syllable", "ได้เลย รอนะ", "dâai ləəi rɔɔ ná", "ได้|เลย|รอ|นะ"],
  ["a letter that closes one syllable and opens the next", "มัสมั่น", "mát sà màn", "มัส|ส|มั่น"],
  ["vowels of two letters around the consonant", "เหนื่อยเดี๋ยว", "nʉ̀ai dǐao", "เหนื่อย|เดี๋ยว"],
  ["a vowel written before a consonant that is said first", "เสมอ", "sà mə̌ə", "เส|มอ"],
  ["the same with a closing consonant", "แสดงแผนก", "sà dɛɛng pà nɛ̀ɛk", "แส|ดง|แผ|นก"],
  ["the same with a bare opening vowel", "เอร็ด", "à rèt", "เอ|ร็ด"],
  ["an unwritten long vowel before ร", "บริการ", "bɔɔ rí gaan", "บ|ริ|การ"],
  ["the letter ฤ", "อังกฤษพฤหัส", "ang grìt pá rʉ́ hàt", "อัง|กฤษ|พ|ฤ|หัส"],
  ["กร said as gra", "จักรยาน", "jàk grà yaan", "จัก|ร|ยาน"],
  [
    "a silent ร์ before the closing consonant",
    "ชาร์จพาสปอร์ต",
    "cháat páat sà bpɔ̀ɔt",
    "ชาร์จ|พาส|ส|ปอร์ต",
  ],
  ["a silent ล์ in the same place", "กอล์ฟต่อยฟิล์ม", "gɔ́ɔp dtɔ̀i fim", "กอล์ฟ|ต่อย|ฟิล์ม"],
  ["ฤ closed by ษ in May", "พฤษภาคม", "prʉ́t sà paa kom", "พฤษ|ษ|ภา|คม"],
  ["ฤ closed by ศ in November", "พฤศจิกายน", "prʉ́t sà jì gaa yon", "พฤศ|ศ|จิ|กา|ยน"],
  ["a silent ร์ in a syllable without a stop", "วอร์ม", "wɔɔm", "วอร์ม"],
  ["a long vowel said short", "ช่างกลาง", "châng glaang", "ช่าง|กลาง"],
  ["two silent letters", "จันทร์", "jan", "จันทร์"],
  ["ร that is not said", "โทรสามารถ", "too sǎa mâat", "โทร|สา|มารถ"],
  ["รร said as an, with ร said again", "ภรรยา", "pan rá yaa", "ภรร|ร|ยา"],
  ["ใ said long in the word for under", "ใต้ต้นไม้", "dtâai dtôn máai", "ใต้|ต้น|ไม้"],
  ["a silent ร in one word and a spoken ร in the next", "โทรศัพท์", "too rá sàp", "โท|ร|ศัพท์"],
])("finds the Thai of each syllable: %s", (_rule, thai, spelled, expected) => {
  const spans = thaiSyllables(thai, syllablesOf(spelled));
  expect(spans.map(({ from, to }) => thai.slice(from, to)).join("|")).toBe(expected);
});

test.each([
  ["a syllable too few", "ไม่เผ็ด", "mâi"],
  ["a syllable too many", "ไม่เผ็ด", "mâi pèt pèt"],
  ["another sound", "ไม่เผ็ด", "mâi gèt"],
  ["ใ said long in any other word", "ใกล้", "glâai"],
])("refuses a line whose Sound Spelling has %s", (_problem, thai, spelled) => {
  expect(() => thaiSyllables(thai, syllablesOf(spelled))).toThrow(SyllableSplitError);
});

test.each([
  ["syllables with a hyphen are one word", "ข้าวผัดหมู", "kâao-pàt mǔu", "ข้าว·ผัด|หมู"],
  ["a space stays with the word before it", "ได้เลย รอนะ", "dâai ləəi rɔɔ ná", "ได้|เลย |รอ|นะ"],
  [
    "syllables that share a letter stay in one piece",
    "แกงมัสมั่นไก่",
    "gɛɛng mát-sà-màn gài",
    "แกง|มัส·มั่น|ไก่",
  ],
  ["Thai that does not divide in one way is one piece", "ไม่เผ็ด", "mâi", "ไม่เผ็ด"],
])(
  "divides a line into its Sound Spelling words and their syllables: %s",
  (_rule, thai, spelled, expected) => {
    const words = thaiWords({ thai, syllables: wordsOf(spelled) });
    expect(words.map((pieces) => pieces.join("·")).join("|")).toBe(expected);
  },
);

test.each([
  ["a sentence after a space", "สวัสดี ชื่ออะไรครับ", "sà-wàt-dii chʉ̂ʉ à-rai kráp", [1]],
  ["two of them", "ได้เลย ตรงโน้น ใต้ต้นไม้ครับ", "dâai ləəi dtrong-nóon dtâai dtôn-máai kráp", [2, 3]],
  ["none after mai yamok", "สู้ๆ นะครับ", "sûu sûu ná kráp", []],
  ["none in a line of one sentence", "ไม่เผ็ดครับ", "mâi pèt kráp", []],
])("finds the words that open a new sentence: %s", (_rule, thai, spelled, expected) => {
  expect(sentenceStarts({ thai, syllables: wordsOf(spelled) })).toEqual(expected);
});

test("every committed line divides into its words in one way and stays the same text", () => {
  const committed = [
    ...phrases.flatMap(({ lines, replyVariants }) => [
      ...Object.values(lines),
      ...replyVariants.flatMap((reply) => Object.values(reply.lines)),
    ]),
    ...prices.flatMap(({ lines }) => Object.values(lines)),
    ...dishes.flatMap(({ sentences }) => Object.values(sentences)),
  ];
  expect(committed.length).toBeGreaterThan(0);
  for (const sentence of committed) {
    expect(thaiSyllables(sentence.thai, sentence.syllables)).toHaveLength(
      sentence.syllables.length,
    );
    const words = thaiWords(sentence);
    expect(words.flat().join("")).toBe(sentence.thai);
    expect(words).toHaveLength(sentence.syllables.filter(({ joinsNext }) => !joinsNext).length);
  }
});

function syllablesOf(spelled: string): Syllable[] {
  return spelled
    .split(" ")
    .map((soundSpelling) => ({ soundSpelling, tone: "mid", joinsNext: false }));
}

function wordsOf(spelled: string): Syllable[] {
  return spelled.split(" ").flatMap((word) =>
    word.split("-").map((soundSpelling, index, all) => ({
      soundSpelling,
      tone: "mid",
      joinsNext: index < all.length - 1,
    })),
  );
}
