import type { ToneException } from "./tone-rules.ts";

/** A dictionary that writes out how a word is said. */
export interface ToneSource {
  readonly name: string;
  readonly url: string;
  /** How the dictionary says it, in its own spelling. */
  readonly reading: string;
}

/** A word said with another tone than its letters give, with a dictionary that says so. */
export interface ProvenTone extends ToneException {
  readonly source: ToneSource;
}

/**
 * Settles a tone mismatch for testers only. The word stays on the native speaker's list, and the
 * owner still cannot approve it before a native verdict (ADR-0009).
 */
export const toneEvidence: readonly ProvenTone[] = [
  { word: "แบงก์", tones: ["high"], source: wiktionary("แบงก์", "bɛ́ng") },
  { word: "แบงค์", tones: ["high"], source: wiktionary("แบงค์", "bɛ́ng") },
  { word: "กอล์ฟ", tones: ["high"], source: wiktionary("กอล์ฟ", "gɔ́ɔp") },
  { word: "สลิป", tones: ["low", "high"], source: wiktionary("สลิป", "sà-líp") },
  { word: "มิเตอร์", tones: ["high", "falling"], source: wiktionary("มิเตอร์", "mí-dtə̂ə") },
  {
    word: "พาสปอร์ต",
    tones: ["high", "low", "low"],
    source: wiktionary("พาสปอร์ต", "páat-sà-bpɔ̀ɔt"),
  },
  { word: "เชฟ", tones: ["high"], source: wiktionary("เชฟ", "chéep") },
  { word: "ชาร์จ", tones: ["high"], source: wiktionary("ชาร์จ", "cháat") },
  { word: "ตำรวจ", tones: ["mid", "low"], source: wiktionary("ตำรวจ", "dtam-rùuat") },
  { word: "คลาส", tones: ["high"], source: wiktionary("คลาส", "kláas") },
  {
    word: "ออสเตรเลีย",
    tones: ["high", "mid", "mid"],
    source: wiktionary("ออสเตรเลีย", "ɔ́s-dtree-liia"),
  },
  {
    word: "มังสวิรัติ",
    tones: ["mid", "low", "high", "high"],
    source: wiktionary("มังสวิรัติ", "mang-sà-wí-rát"),
  },
  {
    word: "จักรยาน",
    tones: ["low", "low", "mid"],
    source: wiktionary("จักรยาน", "jàk-grà-yaan"),
  },
  { word: "แล้วก็", tones: ["high", "falling"], source: wiktionary("แล้วก็", "lɛ́ɛo-gɔ̂ɔ") },
  {
    word: "วิศวกร",
    tones: ["high", "low", "high", "mid"],
    source: wiktionary("วิศวกร", "wít-sà-wá-gɔɔn"),
  },
  {
    word: "กรกฎาคม",
    tones: ["low", "high", "low", "mid", "mid"],
    source: wiktionary("กรกฎาคม", "gà-rá-gà-daa-kom"),
  },
  { word: "เขา", tones: ["high"], source: wiktionary("เขา", "káo") },
  { word: "ฉัน", tones: ["high"], source: wiktionary("ฉัน", "chán") },
  {
    word: "โปรแกรมเมอร์",
    tones: ["mid", "mid", "falling"],
    source: wiktionary("โปรแกรมเมอร์", "bproo-grɛm-mə̂ə"),
  },
  { word: "ออสเตรีย", tones: ["high", "mid"], source: wiktionary("ออสเตรีย", "ɔ́ɔs-dtriia") },
  { word: "เบลเยียม", tones: ["mid", "falling"], source: wiktionary("เบลเยียม", "beel-yîiam") },
  { word: "เดนมาร์ก", tones: ["mid", "low"], source: wiktionary("เดนมาร์ก", "den-màak") },
  {
    word: "อิสราเอล",
    tones: ["low", "low", "mid", "mid"],
    source: wiktionary("อิสราเอล", "ìt-sà-raa-eel"),
  },
  { word: "อิตาลี", tones: ["low", "mid", "falling"], source: wiktionary("อิตาลี", "ì-dtaa-lîi") },
  { word: "สวีเดน", tones: ["low", "mid", "mid"], source: wiktionary("สวีเดน", "sà-wii-den") },
  {
    word: "สวิตเซอร์แลนด์",
    tones: ["low", "high", "mid", "mid"],
    source: wiktionary("สวิตเซอร์แลนด์", "sà-wít-səə-lɛɛn"),
  },
  {
    word: "เนเธอร์แลนด์",
    tones: ["mid", "falling", "mid"],
    source: wiktionary("เนเธอร์แลนด์", "nee-tə̂ə-lɛɛn"),
  },
  { word: "ซีรีส์", tones: ["mid", "falling"], source: wiktionary("ซีรีส์", "sii-rîi") },
  { word: "สวิตช์", tones: ["low", "high"], source: wiktionary("สวิตช์", "sà-wít") },
  {
    word: "ไซส์",
    tones: ["high"],
    source: {
      name: "Collins, 3000 words and phrases, Thai (2019)",
      url: "https://resources.collins.co.uk/Dictionary/CD%20Resources/Collins_Thai_3000_words_and_phrases.pdf",
      reading: "sái",
    },
  },
];

function wiktionary(word: string, reading: string): ToneSource {
  return {
    name: "Wiktionary",
    url: `https://en.wiktionary.org/wiki/${encodeURIComponent(word)}#Thai`,
    reading,
  };
}
