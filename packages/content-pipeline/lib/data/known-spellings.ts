const spellingsOfTheDictionary = [["ได้ยิน", "dâi-yin"]] as const;

const spellingsOfTheChaptersAndTheCorpus = [
  ["ห้อง", "hɔ̂ng"],
  ["แป๊บ", "bpɛ́p"],
  ["ทั้งหมด", "táng-mòt"],
  ["เหรอ", "rə̌ə"],
  ["น้อย", "nɔ́ɔi"],
  ["หน่อย", "nɔ̀i"],
  ["ได้", "dâai"],
  ["ไหม", "mái"],
  ["ก็", "gɔ̂ɔ"],
  ["ไม่", "mâi"],
  ["เผ็ด", "pèt"],
  ["เท่าไหร่", "tâo-rài"],
  ["เอา", "ao"],
  ["นะ", "ná"],
  ["จ่าย", "jàai"],
  ["อร่อย", "à-rɔ̀i"],
  ["ร้อย", "rɔ́ɔi"],
  ["เท้า", "táao"],
  ["น้ำแข็ง", "nám-kɛ̌ng"],
  ["เรือ", "rʉa"],
  ["หมู", "mǔu"],
  ["ไข่", "kài"],
  ["ไก่", "gài"],
  ["บาท", "bàat"],
  ["เลย", "ləəi"],
  ["แล้ว", "lɛ́ɛo"],
  ["เหนื่อย", "nʉ̀ai"],
  ["สแกน", "sà-gɛɛn"],
  ["เงินสด", "ngən-sòt"],
] as const;

export const knownSpellings: ReadonlyMap<string, string> = new Map([
  ...spellingsOfTheChaptersAndTheCorpus,
  ...spellingsOfTheDictionary,
]);
