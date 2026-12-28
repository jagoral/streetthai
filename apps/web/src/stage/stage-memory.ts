import type { TakenUp } from "../features/old-lines/after-the-end.ts";
import type { LocalDay } from "../features/old-lines/met-days.ts";
import type { Voice, WordCard } from "@streetthai/content";
import type { TasteChoice } from "../features/food/taste-choice.ts";
import type { HomeVisit } from "../features/home/use-next-on-home.ts";
import type { FoundIn } from "../features/saved/list-search.ts";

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
  /** The step in the history at which each Topic stood on the stage last, by the list of its phrases. */
  readonly visits: Map<string, string | undefined>;
  /** The simple phrase whose row "You can also say" takes the focus on the way back to it. */
  returnsTo: ReturnPlace | undefined;
  /** Which list the Learner has just left for Phrases, and how, for the moment in which Phrases opens. */
  leftList: LeftList | undefined;
  /**
   * What the Learner looks for in the field "Find a word", for the way back from a result. The one of the Word
   * Sets is empty again in Phrases and in a Topic, and the one of Phrases in a Topic and in another tab.
   */
  readonly findText: Record<FoundIn, string>;
  /** The Topic that this field found and the Learner opened. While it is open, the text stays for the way back. */
  foundTopic: string | undefined;
  /** The words of the sets that this field has loaded, by the id of the set. */
  readonly foundSets: Map<string, readonly WordCard[]>;
  /** Whether "Hear each word" stands open in More. Closed when the app opens. */
  wordByWord: boolean;
  /** Whether Home shows what each word means. It does, until the Learner hides it with the key W. */
  homeMeanings: boolean;
  /** What Home showed last, so that the ball rides on from there. */
  home: SceneSeen | undefined;
  /** Home on a desktop as the Learner left it for the page of its phrase, until another phrase opens. */
  homeVisit: HomeVisit | undefined;
  /** What the Learner took up on Learn of a desktop after the end of the day. */
  takenUp: TakenUp | undefined;
  /** The phrase from an earlier day that the Learner left for "How to read the sounds", for the way back to it. */
  oldPhrase: LeftOldPhrase | undefined;
  /**
   * The taste that Food was opened with from the search, until a press on a taste button. Else Food goes by the
   * buttons as the Learner left them.
   */
  foodChoice: readonly TasteChoice[] | undefined;
}

export interface LeftOldPhrase {
  readonly id: string;
  readonly on: LocalDay;
}

export interface LeftList {
  readonly name: "saved" | "words";
  readonly by: "key" | "click";
}

export interface ReturnPlace {
  /** The id of the simple phrase. */
  readonly id: string;
  /** Its step in the history, which the browser's Back opens again, or `undefined` for the next step. */
  readonly step: number | undefined;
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
    visits: new Map(),
    returnsTo: undefined,
    leftList: undefined,
    findText: { words: "", phrases: "" },
    foundTopic: undefined,
    foundSets: new Map(),
    wordByWord: false,
    homeMeanings: true,
    home: undefined,
    homeVisit: undefined,
    takenUp: undefined,
    oldPhrase: undefined,
    foodChoice: undefined,
  };
}
