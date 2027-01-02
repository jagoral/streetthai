import type { Voice } from "@streetthai/content";

/** Any line of the library: `eaten-yet`, its second reply `eaten-yet#2`, `core-rice-soup` or `word-mango`. */
export type LineId = string;

export interface Clip {
  readonly line: LineId;
  readonly voice: Voice;
}

/** `dishes`: what somebody can eat. `days`: what somebody can do on a day. */
export type AnswerList = (typeof answerLists)[number];

export const answerLists = ["dishes", "days"] as const;

export interface Answer {
  readonly id: string;
  /** English that fits into a sentence, such as "fried rice". Missing when only the line says it. */
  readonly words?: string;
  /** Missing for a word of their own, and while no line for it can be played. */
  readonly line?: LineId;
  /** The English of `line` as this answer: "I went to the market." Missing: the English of the library. */
  readonly means?: string;
  /** The id of its picture. Missing for a sentence and for a word of their own. */
  readonly picture?: string;
}

export interface AnswerToChoose extends Answer {
  /** "With what?" Only where there is more than one. */
  readonly kinds?: readonly KindOfAnswer[];
}

export interface KindOfAnswer extends Answer {
  /** What its button says: "Chicken". Its `words` are "fried rice with chicken". */
  readonly name: string;
}

export interface NearLine {
  readonly line: LineId;
  /** The English of what is different in it, or the whole dish: "So tonight you eat shrimp", or "khao man gai". */
  readonly word?: string;
}
