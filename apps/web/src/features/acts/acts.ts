import type { WordLine } from "@streetthai/content";
import { actsOfWords, whoActsIn, type WordAct } from "@streetthai/talk/acts";

/** What a word of a line does on the table: one meaning has one picture, whatever the line is about. */
export type Act = Extract<WordAct, (typeof actsOnTable)[number]>;

const actsOnTable = ["like", "a-lot", "nod"] as const satisfies readonly WordAct[];

/** For each word of a line what it does, and nothing for a word that only sounds. */
export type LineActs = readonly (Act | undefined)[];

/** What the words of the Learner's line do with the mango on their table, and nothing for a line about anything else. */
export function actsWithMango(id: string, line: WordLine): LineActs | undefined {
  const who = whoActsIn(id);
  if (who?.with !== "mango") return undefined;
  const acts = actsOfWords(line, who).map((act) => actsOnTable.find((one) => one === act));
  return acts.some((act) => act !== undefined && act !== "nod") ? acts : undefined;
}

/** What stands on the Learner's table. It is always the end of what moves, so to stop a movement is to show this. */
export interface TablePose {
  /** How often the cat was told to like it. Once it does, it holds the thing. */
  readonly likes: number;
  readonly nods: number;
  /** How many things lie in the pile, and how many of them lay there before the last ones fell. */
  readonly pile: number;
  readonly before: number;
  /** Counts the piles, because after the largest one the next begins with an empty table. */
  readonly piles: number;
  /** The last act, which is the only one that may still move. */
  readonly moving: Act | undefined;
  /** How many words of the line have acted since it began. */
  readonly acted: number;
}

export type TableEvent =
  /** The line begins, with an empty table. */
  | { readonly type: "begin" }
  /** The voice is at this word, so it acts, and so does each word before it that has not. */
  | { readonly type: "reach"; readonly acts: LineActs; readonly word: number }
  /** A word alone. What the line has not done yet is done at once. */
  | { readonly type: "tap"; readonly acts: LineActs; readonly word: number };

export const emptyTable: TablePose = {
  likes: 0,
  nods: 0,
  pile: 0,
  before: 0,
  piles: 0,
  moving: undefined,
  acted: 0,
};

/** How many things lie there after each "a lot", and then it begins again. */
export const pileSizes = [5, 10, 16] as const;

export function afterTableEvent(pose: TablePose, event: TableEvent): TablePose {
  switch (event.type) {
    case "begin":
      return { ...emptyTable, piles: pose.piles + 1 };
    case "reach":
      return actedUpTo(pose, event.acts, event.word + 1);
    case "tap": {
      const whole = actedUpTo(pose, event.acts, event.acts.length);
      return withAct(whole, event.acts[event.word]);
    }
  }
}

function actedUpTo(pose: TablePose, acts: LineActs, end: number): TablePose {
  if (end <= pose.acted) return pose;
  const next = acts.slice(pose.acted, end).filter((act) => act !== undefined);
  return { ...next.reduce(withAct, pose), acted: end };
}

function withAct(pose: TablePose, act: Act | undefined): TablePose {
  switch (act) {
    case undefined:
      return { ...pose, moving: undefined };
    case "like":
      return { ...pose, likes: pose.likes + 1, moving: act };
    case "nod":
      return { ...pose, nods: pose.nods + 1, moving: act };
    case "a-lot": {
      const larger = pileSizes.find((size) => size > pose.pile);
      return larger === undefined
        ? { ...pose, pile: pileSizes[0], before: 0, piles: pose.piles + 1, moving: act }
        : { ...pose, pile: larger, before: pose.pile, moving: act };
    }
  }
}
