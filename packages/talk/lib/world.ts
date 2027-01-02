import type { Voice } from "@streetthai/content";
import type { Day, LineSteps } from "@streetthai/progress";
import type { AnswerList, AnswerToChoose, Clip, LineId, NearLine } from "./lines.ts";
import type { Scripts } from "./script.ts";

/** What the app knows now. Build it in one place, for the day that you ask about. */
export interface TalkWorld {
  readonly scripts: Scripts;
  readonly library: TalkLibrary;
  readonly memory: LineMemory;
  /** The first Evening that isn't done on any device. It may have no script yet. What is still owed counts already. */
  readonly evening: number;
  /** The ids of the Big Talks held, on any device. What is still owed counts already. */
  readonly held: ReadonlySet<string>;
  readonly day: Day;
  /** The voice of the Learner's own lines. The people of the street have fixed voices. */
  readonly voice: Voice;
  /** The last day of a visit on any device, if the app knows it. Without it only this phone counts. */
  readonly lastDay?: Day;
  /** The phrases that the Learner saved, the best first. They come back where a visit has room for an old line. */
  readonly saved?: readonly LineId[];
  /** The true lines of this Learner in place of those of the scripts: `{ "from-uk": "from-germany" }`. */
  readonly ownLines?: Readonly<Record<LineId, LineId>>;
}

/** `talkLibrary` makes it. */
export interface TalkLibrary {
  /**
   * The length of a recording, or `undefined` when it can't be played. Without a signal, answer `undefined` for a clip
   * that the phone doesn't have, and the visit does without it.
   */
  lengthOf(clip: Clip): ClipLength | undefined;
  /**
   * Lines in the same voice that one could mix up with it and that can be played, the nearest first. For a dish these are
   * the same dish with something else.
   */
  near(clip: Clip): readonly NearLine[];
  /** The Learner asks with this line. After a week away a voice says it before they do. */
  isQuestion(line: LineId): boolean;
  /** The pictures for a question about the day, in the order of the page. */
  answersIn(list: AnswerList): readonly AnswerToChoose[];
}

export interface ClipLength {
  readonly ms: number;
  readonly syllables: number;
}

export interface LineMemory {
  knownLine(line: LineId): KnownLine;
  /** The lines that should come back today, in their order, with those that no check has planned yet. */
  due(): readonly LineId[];
}

export interface KnownLine {
  /** How many planned returns the Learner has passed. */
  readonly steps: LineSteps;
  readonly isDue: boolean;
  /** Not met yet. A line that the Learner learned today is no longer new. */
  readonly isNew: boolean;
  /** A check has planned its return. Otherwise the line waits for a free place, and never holds up a new one. */
  readonly isChecked: boolean;
}
