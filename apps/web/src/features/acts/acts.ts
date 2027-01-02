import type { WordLine } from "@streetthai/content";
import { actsOfWords, whoActsIn, type ActingThing, type WordAct } from "@streetthai/talk/acts";

/** What a word of a line does on the table: one meaning has one picture, whatever the line is about. */
export type Act = Extract<WordAct, (typeof actsOnTable)[number]>;

const actsOnTable = ["like", "a-lot", "not", "nod"] as const satisfies readonly WordAct[];

/** For each word of a line what it does, and nothing for a word that only sounds. */
export type LineActs = readonly (Act | undefined)[];

/** What the words of the Learner's line do with the mango on their table, and nothing for a line about anything else. */
export function actsWithMango(id: string, line: WordLine): LineActs | undefined {
  const who = whoActsIn(id);
  if (who?.with !== "mango") return undefined;
  const acts = actsOfWords(line, who).map((act) => actsOnTable.find((one) => one === act));
  return acts.some((act) => act !== undefined && act !== "nod") ? acts : undefined;
}

/** The one word that is acted when somebody else has said a line about the mango. */
export function answerWithMango(id: string): Act | undefined {
  const who = whoActsIn(id);
  const first = who?.with === "mango" ? who.does[0] : undefined;
  return actsOnTable.find((one) => one === first);
}

/** What a thing does at somebody's own place, where no animal stands, because it would be taken for that person. */
export type ThingAct =
  | "bag-comes"
  | "chilli-comes"
  | "chilli-goes-back"
  | "chillies-tip"
  | "glass-gets-ice"
  | "rain-falls"
  | "umbrella-opens";

/** What happens there after somebody has said this line, and nothing where only an animal could do it. */
export function thingAfter(id: string): ThingAct | undefined {
  const who = whoActsIn(id);
  if (who === undefined || id === "rain-has-stopped") return undefined;
  if (who.moves !== undefined) return movesOfThings[who.moves];
  return thingsThatAct[`${who.does[0]} ${who.with}`];
}

const movesOfThings: Readonly<Partial<Record<ActingThing, ThingAct>>> = {
  bag: "bag-comes",
  chilli: "chilli-comes",
  glass: "glass-gets-ice",
  rain: "rain-falls",
  umbrella: "umbrella-opens",
};

const thingsThatAct: Readonly<Record<string, ThingAct>> = {
  "as-a-gift bag": "bag-comes",
  "not chilli": "chilli-goes-back",
  "too-much chilli": "chillies-tip",
};

/** What stands on the Learner's table. It is always the end of what moves, so to stop a movement is to show this. */
export interface TablePose {
  /** The cat is behind the table until somebody has spoken, or until it has something to do. */
  readonly isThere: boolean;
  /** How often the cat was told to like it. Once it does, it holds the thing. */
  readonly likes: number;
  readonly nods: number;
  /** How often the cat has sent it back. It then lies at the far end of the table, until the cat is told to like it. */
  readonly refusals: number;
  /** How many things lie in the pile. */
  readonly pile: number;
  /** Counts the piles, because after the largest one the next begins with an empty table. */
  readonly piles: number;
  /** The last act. */
  readonly moving: Act | "arrive" | undefined;
  /** How many words of the line have acted since it began. */
  readonly acted: number;
}

export type TableEvent =
  /** The line begins, with an empty table. */
  | { readonly type: "begin" }
  /** The voice is at this word, so it acts, and so does each word before it that has not. */
  | { readonly type: "reach"; readonly acts: LineActs; readonly word: number }
  /** A word alone. What the line has not done yet is done at once. */
  | { readonly type: "tap"; readonly acts: LineActs; readonly word: number }
  /** Somebody else has said a line, and now its one word is acted. */
  | { readonly type: "answer"; readonly act: Act }
  /** Somebody else has said a line that no word acts, so the cat only comes to see. */
  | { readonly type: "arrive" }
  /** Whatever still moves comes to its end at once. */
  | { readonly type: "rest" };

export const emptyTable: TablePose = {
  isThere: false,
  likes: 0,
  nods: 0,
  refusals: 0,
  pile: 0,
  piles: 0,
  moving: undefined,
  acted: 0,
};

/** How many things lie there after each "a lot", and then it begins again. */
export const pileSizes = [5, 10, 16] as const;

export function afterTableEvent(pose: TablePose, event: TableEvent): TablePose {
  switch (event.type) {
    case "begin":
      return { ...emptyTable, isThere: true, piles: pose.piles + 1, refusals: pose.refusals };
    case "reach":
      return actedUpTo(pose, event.acts, event.word + 1);
    case "tap": {
      const whole = actedUpTo(pose, event.acts, event.acts.length);
      return withAct(whole, event.acts[event.word]);
    }
    case "answer":
      return withAct(pose, event.act);
    case "arrive":
      return pose.isThere ? pose : { ...pose, isThere: true, moving: "arrive" };
    case "rest":
      return withAct(pose, undefined);
  }
}

function actedUpTo(pose: TablePose, acts: LineActs, end: number): TablePose {
  if (end <= pose.acted) return pose;
  const next = acts.slice(pose.acted, end).filter((act) => act !== undefined);
  return { ...next.reduce(withAct, pose), acted: end };
}

function withAct(last: TablePose, act: Act | undefined): TablePose {
  if (act === undefined) return { ...last, moving: undefined };
  const pose = { ...last, isThere: true };
  switch (act) {
    case "like":
      return { ...pose, likes: pose.likes + 1, moving: act };
    case "not":
      return { ...pose, likes: 0, refusals: pose.refusals + 1, moving: act };
    case "nod":
      return { ...pose, nods: pose.nods + 1, moving: act };
    case "a-lot": {
      const larger = pileSizes.find((size) => size > pose.pile);
      return larger === undefined
        ? { ...pose, pile: pileSizes[0], piles: pose.piles + 1, moving: act }
        : { ...pose, pile: larger, moving: act };
    }
  }
}
