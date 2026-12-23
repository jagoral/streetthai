/** What the owner asks for: the situation and English intent of one Phrase Card, with no Thai. */
export interface PhraseBrief {
  readonly id: string;
  readonly situation: string;
  readonly intent: string;
  /** Decides `kâ` or `ká` on the female line. */
  readonly sentence: "statement" | "question";
}
