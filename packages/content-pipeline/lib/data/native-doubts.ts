import type { Asked } from "./listening-doubts.ts";

/** An approved item that a reader still doubts, with what the native speaker should decide. */
export interface NativeDoubt {
  readonly id: string;
  readonly doubt: Asked;
}

const casualI = {
  en: "An answer uses a casual word for I or me with the polite ending. Does a man say it like this?",
  th: "มีประโยคตอบที่ใช้ เรา คู่กับ ครับ ผู้ชายพูดแบบนี้ไหม",
};

/** Each of these stays on the native speaker's list, even when the sample would leave it out. */
export const nativeDoubts: readonly NativeDoubt[] = [
  {
    id: "baht-1200",
    doubt: {
      en: "Somebody at a gym tells a customer the price. Does the opening of the line sound natural when it is spoken?",
      th: "พนักงานยิมบอกราคาลูกค้า ต้นประโยคฟังเป็นธรรมชาติเวลาพูดไหม",
    },
  },
  {
    id: "word-i",
    doubt: {
      en: "Do women use this word for I with strangers?",
      th: "ผู้หญิงใช้คำนี้แทนตัวเองกับคนที่ไม่รู้จักไหม",
    },
  },
  {
    id: "word-orange-juice",
    doubt: {
      en: "This word is also the vinegar on a noodle table. Do people understand juice when somebody orders a drink with it?",
      th: "คำนี้หมายถึงน้ำส้มสายชูในพวงเครื่องปรุงได้ด้วย ถ้าใช้สั่งเครื่องดื่ม คนจะเข้าใจว่าเป็นน้ำผลไม้ไหม",
    },
  },
  {
    id: "word-breakfast",
    doubt: {
      en: "Hotels often write a more formal word on the breakfast card. Is this the word that people say?",
      th: "โรงแรมมักเขียนคำที่เป็นทางการกว่านี้บนบัตรอาหารเช้า เวลาพูด คนใช้คำนี้ใช่ไหม",
    },
  },
  { id: "dont-like-this-colour", doubt: casualI },
  { id: "this-is-a-present", doubt: casualI },
  { id: "dont-think-so", doubt: casualI },
  { id: "not-very-good", doubt: casualI },
  { id: "its-easy", doubt: casualI },
  { id: "hotter-than-yesterday", doubt: casualI },
  { id: "like-rainy-season", doubt: casualI },
];
