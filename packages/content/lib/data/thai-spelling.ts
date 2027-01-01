/** Thai letters that can write each opening sound of Sound Spelling. `อ` carries a bare vowel. */
export const onsetLetters: Readonly<Record<string, readonly string[]>> = {
  "": ["อ"],
  bp: ["ป"],
  dt: ["ต", "ฏ"],
  g: ["ก"],
  p: ["พ", "ผ", "ภ"],
  t: ["ท", "ธ", "ถ", "ฐ", "ฑ", "ฒ"],
  k: ["ข", "ค", "ฆ"],
  b: ["บ"],
  d: ["ด", "ฎ"],
  j: ["จ", "จร"],
  ch: ["ช", "ฉ", "ฌ"],
  s: ["ส", "ซ", "ศ", "ษ", "สร", "ศร", "ทร"],
  f: ["ฟ", "ฝ"],
  h: ["ห", "ฮ"],
  ng: ["ง", "หง"],
  m: ["ม", "หม"],
  n: ["น", "ณ", "หน"],
  y: ["ย", "ญ", "หย", "หญ", "อย"],
  r: ["ร", "หร"],
  l: ["ล", "ฬ", "หล"],
  w: ["ว", "หว"],
};

/** The second letter of an opening cluster. */
export const clusterLetters: Readonly<Record<string, string>> = { r: "ร", l: "ล", w: "ว" };

/** Thai letters that can write each closing sound, with any silent letters that follow it. */
export const finalLetters: Readonly<Record<string, readonly string[]>> = {
  "": [""],
  p: ["บ", "ป", "พ", "ฟ", "ภ"],
  t: ["ด", "ต", "ท", "ธ", "ถ", "จ", "ช", "ซ", "ส", "ศ", "ษ", "ฎ", "ฏ", "ฐ", "ตร", "ติ", "ตุ", "ฑ"],
  k: ["ก", "ข", "ค", "ฆ"],
  m: ["ม"],
  n: ["น", "ณ", "ญ", "ร", "ล", "ฬ"],
  ng: ["ง"],
};

/**
 * How Thai writes each vowel around its onset `O`, tone mark `T` and closing consonant `F`. A
 * pattern with `F` needs a closing consonant, and one without cannot have it.
 */
export const vowelPatterns: Readonly<Record<string, readonly string[]>> = {
  a: ["OTะ", "OT", "OัTF", "OรรF", "Oรร"],
  am: ["OTำ"],
  ang: ["OTาง"],
  an: ["Oรร"],
  aa: ["OTา", "OTาF"],
  aam: ["OTำ"],
  i: ["OิT", "OิTF"],
  ii: ["OีT", "OีTF"],
  ʉ: ["OึT", "OึTF"],
  ʉʉ: ["OืTอ", "OืTF"],
  u: ["OุT", "OุTF"],
  uu: ["OูT", "OูTF"],
  e: ["เOTะ", "เO็F", "เOTF"],
  ee: ["เOT", "เOTF"],
  ɛ: ["แOTะ", "แO็F", "แOTF"],
  ɛɛ: ["แOT", "แOTF"],
  o: ["โOTะ", "OTF"],
  oo: ["โOT", "โOTF"],
  ɔ: ["เOTาะ", "O็", "O็อF", "OTอF"],
  ɔɔ: ["OTอ", "OTอF", "OTF", "O", "O็"],
  ə: ["เOTอะ", "เOิTF"],
  əə: ["เOTอ", "เOTอF", "เOิTF"],
  ia: ["เOีTย", "เOีTยF"],
  ʉa: ["เOืTอ", "เOืTอF"],
  ua: ["OัTว", "OTวF"],
  ai: ["ไOT", "ไOTย", "ใOT", "OัTย"],
  aai: ["OTาย", "ไOT"],
  ao: ["เOTา"],
  aao: ["OTาว", "เOTา"],
  ɔi: ["OTอย", "O็อย"],
  ɔɔi: ["OTอย"],
  ooi: ["โOTย"],
  əəi: ["เOTย"],
  ui: ["OุTย"],
  uai: ["OTวย"],
  ʉai: ["เOืTอย"],
  iu: ["OิTว"],
  iao: ["เOีTยว"],
  eo: ["เO็ว"],
  eeo: ["เOTว"],
  ɛo: ["แOTว"],
  ɛɛo: ["แOTว"],
};

/** Syllables of single words whose letters follow no pattern, with the tone mark they are written with. */
export const irregularSyllables: Readonly<Record<string, readonly string[]>> = {
  dtaai: ["ใต้"],
  gra: ["ร"],
  grit: ["กฤษ"],
  maat: ["มารถ"],
  prʉt: ["พฤศ", "พฤษ"],
  rʉ: ["ฤ"],
  too: ["โทร"],
};

/** The vowels written before the consonant they are said after. */
export const aLeadingVowel = /^[เแโใไ]$/u;

/** Any tone mark, or none. */
export const toneMark = "[่้๊๋]?";

/** A cancelled ร or ล that English loanwords keep before their closing sound, as in ชาร์จ and กอล์ฟ. */
export const silentInside = "(?:[รล]์)?";

/** Letters a cancellation mark makes silent, at the end of a syllable. */
export const silentLetters = "(?:[ก-ฮ]{1,2}[ิุ]?์)?";

/** Mai yamok: the word before it is said again. */
export const repeatMark = "ๆ";
