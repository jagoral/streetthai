/**
 * English a Learner reads that makes a line one about health, medicine or danger. It is a word list, so
 * it catches what it names and nothing else. A line it catches without need gets a fact check that says
 * it claims nothing.
 */
export const safetyWords =
  /\b(?:medic\w*|pills?|tablets?|doses?|overdose\w*|drugs?|pharmac\w*|hospitals?|clinics?|doctors?|nurses?|ambulances?|first aid|emergenc\w*|police|danger\w*|insurance|licen[cs]es?|helmets?|brakes?|poison\w*|drown\w*|dizzy|faint\w*|fever\w*|pains?|painful|aches?|headaches?|hurts?|injur\w*|bleed\w*|blood|sick|ill|illness|unwell|vomit\w*|diarrh\w*|crash\w*|accidents?|1669|1155|191)\b/iu;

/** Thai that does the same, whatever the English says. */
export const safetyThai: readonly string[] = [
  "โรงพยาบาล",
  "รถพยาบาล",
  "ตำรวจ",
  "หมอ",
  "ฉุกเฉิน",
  "อันตราย",
  "ระวัง",
  "ช่วยด้วย",
  "เจ็บ",
  "ปวด",
  "ไข้",
  "กินยา",
  "ร้านยา",
  "มียา",
];

/** English a Learner reads that makes a line one about allergies. AI never approves one. */
export const allergyWords = /\ballerg\w*\b/iu;

/** What an official source says about a line on health, medicine or danger. */
export interface FactCheck {
  readonly id: string;
  /** The text the facts were checked in. Another text needs another check. */
  readonly textHash: string;
  readonly facts: readonly [CheckedFact, ...CheckedFact[]];
  readonly date: string;
}

export interface CheckedFact {
  readonly claim: string;
  /** The official page, or null when the line only names a thing and claims nothing about it. */
  readonly source: string | null;
}

/** The lines on health, medicine or danger that AI may approve, because their facts are checked. */
export const factChecks: readonly FactCheck[] = [
  {
    id: "what-do-you-do",
    textHash: "75f72e1aff06921835ea75ba99cfef14bdfc168ad553b62c9d4504bae21ca7f6",
    facts: [{ claim: "A reply says that somebody works as a nurse.", source: null }],
    date: "2026-12-25",
  },
  {
    id: "im-a-teacher",
    textHash: "f7a309ab15d162aeac74af4167f636793976506fb1f431ea899583903579dbe7",
    facts: [{ claim: "The tip gives the words for the jobs doctor and nurse.", source: null }],
    date: "2026-12-25",
  },
];
