import type { Voice } from "@streetthai/content";
import type { RowCard } from "../features/phrases/phrase-row.tsx";

/** What a screen leaves for the next one. In memory only, so a reload starts clean. */
export interface StageMemory {
  /** Asks the stage that opens `id` to play at once, as after a click on its row. */
  playNext(id: string): void;
  /** Whether the stage that opens `id` should play. It answers `true` once. */
  takePlay(id: string): boolean;
  /** How far each list was scrolled, by its name. */
  readonly scrolled: Map<string, number>;
  /** The voice picked for what they may say. */
  replyVoice: Voice | undefined;
  /** The id of the row that was open last in each list, by its name. */
  readonly lastOpen: Map<string, string>;
  /** The Topic or Word Set the Learner has just gone back to, by its list, for the moment in which its stage opens. */
  backTo: string | undefined;
  /** Which list the Learner has just left for Phrases, and how, for the moment in which Phrases opens. */
  leftList: LeftList | undefined;
  /** What the Learner looks for in the field "Find a word". It is empty again in Phrases and in a Topic. */
  findText: string;
  /** The words of the sets that this field has loaded, by the id of the set. */
  readonly foundSets: Map<string, readonly RowCard[]>;
  /** Whether the words of a phrase stand over their meanings. Off when the app opens. */
  wordByWord: boolean;
  /** The Build-up whose replies were open last, so that its last step counts as heard on the way back. */
  repliesOf: string | undefined;
  /** What Home showed last, so that the ball rides on from there. */
  home: SceneSeen | undefined;
}

export interface LeftList {
  readonly name: "saved" | "words" | "prices";
  readonly by: "key" | "click";
}

export interface SceneSeen {
  /** The Topic and the Scene, as one name. */
  readonly scene: string;
  /** Where the ball stood in the Scene. */
  readonly index: number;
}

export function createStageMemory(): StageMemory {
  let next: string | undefined;
  return {
    playNext(id) {
      next = id;
    },
    takePlay(id) {
      const plays = next === id;
      next = undefined;
      return plays;
    },
    scrolled: new Map(),
    replyVoice: undefined,
    lastOpen: new Map(),
    backTo: undefined,
    leftList: undefined,
    findText: "",
    foundSets: new Map(),
    wordByWord: false,
    repliesOf: undefined,
    home: undefined,
  };
}
