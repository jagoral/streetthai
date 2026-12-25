/** English a Learner reads that makes a line one about medicine or danger. */
export const safetyWords =
  /\b(?:medicines?|pills?|tablets?|dose|pharmac\w*|hospitals?|ambulances?|emergenc\w*|police|danger\w*|insurance|licen[cs]e|helmets?|poison\w*|drown\w*|1669|1155|191)\b/iu;

/** English a Learner reads that makes a line one about allergies. AI never approves one. */
export const allergyWords = /\ballerg\w*\b/iu;

/** What an official source says about a line on medicine or danger. */
export interface FactCheck {
  readonly id: string;
  /** The text the facts were checked in. Another text needs another check. */
  readonly textHash: string;
  readonly facts: readonly CheckedFact[];
  readonly date: string;
}

export interface CheckedFact {
  readonly claim: string;
  /** The official page, or null when the line only names a thing and claims nothing about it. */
  readonly source: string | null;
}

/** The lines on medicine or danger that AI may approve, because their facts are checked. */
export const factChecks: readonly FactCheck[] = [];
