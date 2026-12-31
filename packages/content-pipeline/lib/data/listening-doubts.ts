import type { ToneMismatch } from "../tone-check.ts";

/** A question to the native speaker, in English and in Thai. */
export interface Asked {
  readonly en: string;
  readonly th: string;
}

/** A published recording that measured or sounded doubtful, with what the native speaker should listen for. */
export interface ListeningDoubt {
  readonly id: string;
  readonly doubt: Asked;
}

const isToneRight = {
  en: "Listen to the tones in both recordings. Is each one right?",
  th: "ลองฟังทั้งสองเสียง วรรณยุกต์ถูกทุกคำไหม",
};
const womansTone = {
  en: "Listen to the woman's recording. Is every tone right?",
  th: "ลองฟังเสียงผู้หญิง วรรณยุกต์ถูกทุกคำไหม",
};
const mansTone = {
  en: "Listen to the man's recording. Is every tone right?",
  th: "ลองฟังเสียงผู้ชาย วรรณยุกต์ถูกทุกคำไหม",
};

/** They stand among the first cards of the native speaker. Nobody proved a fault in any. A "yes" is always good news. */
export const listeningDoubts: readonly ListeningDoubt[] = [
  {
    id: "have-a-bigger-one",
    doubt: {
      en: 'Listen to the end of the word for "size". Do people say it with this "s" sound?',
      th: "ลองฟังท้ายคำว่า ไซส์ คนไทยออกเสียง s ท้ายคำแบบนี้ไหม",
    },
  },
  {
    id: "dont-know-this-person",
    doubt: {
      en: "Does this sound firm, as somebody says it who wants help?",
      th: "ฟังดูหนักแน่นเหมือนคนที่กำลังขอความช่วยเหลือไหม",
    },
  },
  { id: "im-a-programmer", doubt: womansTone },
  { id: "word-programmer", doubt: womansTone },
  { id: "word-soap", doubt: womansTone },
  { id: "sauce-on-the-side", doubt: womansTone },
  { id: "word-is-far", doubt: womansTone },
  { id: "word-yoga", doubt: womansTone },
  { id: "order-larb-duck", doubt: womansTone },
  { id: "no-skin", doubt: mansTone },
  { id: "word-soup", doubt: mansTone },
  { id: "word-ireland", doubt: mansTone },
  { id: "im-a-chef", doubt: isToneRight },
  { id: "word-watch-series", doubt: isToneRight },
  { id: "word-who", doubt: isToneRight },
  { id: "word-temple", doubt: isToneRight },
  { id: "word-hat", doubt: isToneRight },
  { id: "word-air-conditioner", doubt: isToneRight },
  { id: "word-beer", doubt: isToneRight },
  { id: "word-stir-fried", doubt: isToneRight },
  { id: "word-vegetables", doubt: isToneRight },
  { id: "word-with-someone", doubt: isToneRight },
  { id: "word-closed-now", doubt: isToneRight },
  { id: "word-seven", doubt: isToneRight },
  { id: "word-spicy", doubt: isToneRight },
  { id: "word-island", doubt: isToneRight },
  { id: "word-the-netherlands", doubt: isToneRight },
  { id: "word-denmark", doubt: isToneRight },
  { id: "word-belgium", doubt: isToneRight },
  { id: "word-italy", doubt: isToneRight },
];

/** Asks for the tone that people say in one syllable, where our Sound Spelling differs from the letters. */
export function toneQuestion({ word, syllable, written, derived }: ToneMismatch): Asked {
  return {
    en: `In "${word}" we write the syllable "${syllable}" with a ${written} tone. Its letters say ${derived}. Do people say it as we write it?`,
    th: `ในคำว่า “${word}” เราเขียนพยางค์ “${syllable}” เป็นเสียง${inThai(written)} แต่ตามตัวสะกดเป็นเสียง${inThai(derived)} คนไทยพูดอย่างที่เราเขียนไหม`,
  };
}

const thaiTones: Readonly<Record<string, string>> = {
  mid: "สามัญ",
  low: "เอก",
  falling: "โท",
  high: "ตรี",
  rising: "จัตวา",
};

function inThai(names: string): string {
  return names.replaceAll(/[a-z]+/g, (name) => thaiTones[name] ?? name);
}
