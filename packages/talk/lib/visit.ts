import type { Voice } from "@streetthai/content";
import type { Day } from "@streetthai/progress";
import type { Answer, Clip, LineId, NearLine } from "./lines.ts";
import type { Look, Place, Speaker } from "./people.ts";
import type { BeatMark, WordOf } from "./script.ts";
import type { KnownLine } from "./world.ts";

export type Beat = BeatMark["beat"] | "first-talk" | "big-talk";

export const visitLengths = [1, 3, 6] as const;

export type Minutes = (typeof visitLengths)[number];

export interface Visit extends Look {
  readonly version: typeof visitVersion;
  readonly evening: number | null;
  readonly tellsStory: boolean;
  readonly between: DayBetween | null;
  readonly minutes: Minutes;
  readonly voice: Voice;
  readonly plannedOn: Day;
  readonly at: number;
  readonly beat: Beat;
  readonly place: Place;
  readonly told: readonly Told[];
  readonly now: Shown;
  readonly rest: readonly Part[];
  readonly newLeft: number;
  readonly oldLeft: number;
  readonly again: readonly GrownLine[];
  readonly said: readonly LineId[];
  readonly to: Speaker | null;
  readonly asks: string | null;
  readonly asksHelped: string | null;
  readonly leastTimes: Readonly<Record<string, number>>;
  readonly isSilent: boolean;
  readonly gecko: string | null;
  readonly servedWord: string | null;
  readonly held: string | null;
  readonly closing: string | null;
  readonly isFromMemory: boolean;
  readonly chosen: Chosen | null;
  readonly toldDay?: Chosen | null;
  readonly explains: "always" | "first" | "never";
  readonly lastTurn: LastTurn | null;
  readonly step: number;
  readonly steps: number;
}

export interface LastTurn {
  readonly to: Speaker | null;
  readonly line: LineId;
  readonly means?: string;
}

export type Told = ToldSentence | ToldVoice | ToldOwnWord;

export interface ToldSentence {
  readonly is: "sentence";
  readonly text: string;
  /** A fact about Thailand, and not a part of the story. */
  readonly isNote: boolean;
  /** The one that counts most on its screen. */
  readonly isLarge?: true;
  /** In the place of `text` on a low phone, so that nothing there has to scroll. */
  readonly brief?: string;
  /** Somebody else says it: “Only a little,” says Ploy. The sentence is the English of this voice. */
  readonly clip?: Clip;
}

export interface ToldVoice {
  readonly is: "voice";
  readonly who: Speaker;
  readonly clip: Clip;
  /** Otherwise its English waits for a tap: the Learner has met the line, or is to find out what it means. */
  readonly showsMeaning: boolean;
  /** An old line of the story plays again. */
  readonly isAgain: boolean;
  /** Its English here, where the situation changes it. Missing: the English of the library. */
  readonly means?: string;
  /** To their own family: play the clip and show its sounds only up to the polite word at its end. */
  readonly isToFamily?: true;
}

/** Somebody says a word that the Learner wrote themselves. Nobody recorded it, so it stands there large and silent. */
export interface ToldOwnWord {
  readonly is: "own-word";
  readonly who: Speaker;
  readonly words: string;
}

export interface Chosen extends Pick<Visit, "told" | "said" | "newLeft" | "oldLeft"> {
  readonly day: PlannedDay;
  readonly on: Day;
  readonly partsLeft: number;
  readonly answer: Answer;
  readonly before: KeptAnswer | null;
}

export const visitVersion = 2;

export interface DayBetween {
  readonly id: string;
  readonly done: number;
}

export interface Part {
  readonly beat: Beat;
  readonly turns: readonly Planned[];
}

export type Planned =
  | PlannedPlace
  | PlannedStory
  | PlannedWords
  | PlannedVoice
  | PlannedLine
  | PlannedChoice
  | PlannedDay
  | PlannedWays
  | PlannedExchange
  | PlannedGo
  | PlannedPlate
  | PlannedMisheard
  | PlannedHeld
  | PlannedOwnWord
  | PlannedMark
  | PlannedRemember
  | PlannedClosing
  | PlannedAfterAll
  | PlannedErrand
  | OnceMore
  | PlannedOpen;

export interface PlannedPlace {
  readonly is: "place";
  readonly place: Place;
  readonly look: Look | null;
}

export interface PlannedStory {
  readonly is: "story";
  readonly sentence: ToldSentence;
}

export interface PlannedWords {
  readonly is: "words";
  readonly parts: readonly (string | WordOf)[];
  readonly isLarge: boolean;
  readonly brief?: readonly (string | WordOf)[];
}

export interface PlannedVoice {
  readonly is: "voice";
  readonly who: Speaker;
  readonly voice: Voice;
  readonly line: LineId;
  readonly asked: string | null;
  readonly instead: string | null;
  readonly isAgain: boolean;
  readonly english: "open" | "when-new" | "closed";
  readonly means: string | null;
  readonly isToFamily?: true;
}

export interface PlannedLine {
  readonly is: "line";
  readonly use: LineUse;
  readonly to: Speaker | null;
  readonly asks: string | null;
  readonly asksNew: string | null;
  readonly asksHelped: string | null;
}

export interface PlannedGo {
  readonly is: "go";
  readonly words: readonly (string | WordOf)[];
}

export interface PlannedPlate {
  readonly is: "plate";
  readonly asked: string;
  readonly who: Speaker;
  readonly voice: Voice;
  readonly isRight: boolean;
  readonly served: Readonly<Record<LineId, ServedLine>>;
  readonly situation: readonly string[];
  readonly believes: string;
  readonly spoke: PlannedServed;
  readonly nodded: PlannedServed;
  readonly remembers: PlannedRemember | null;
}

export interface ServedLine extends NearLine {
  readonly steps: KnownLine["steps"];
  readonly other?: OtherLine;
}

export interface PlannedServed {
  readonly tells: readonly (readonly (string | WordOf)[])[];
  readonly go: readonly (string | WordOf)[];
}

export interface PlannedMisheard {
  readonly is: "misheard";
  readonly line: LineId;
}

export interface PlannedHeld {
  readonly is: "held";
  readonly talk: string;
}

export type LineUse = Grow | SayAfter | Check;

export interface Grow {
  readonly use: "grow";
  readonly line: LineId;
  readonly again: readonly Planned[];
  readonly isNeeded: boolean;
  readonly check: Check;
}

export interface RightLine {
  readonly id: string;
  readonly line: LineId;
}

export interface RightLines {
  readonly question: string;
  readonly lines: readonly RightLine[];
}

export interface SayAfter {
  readonly use: "say-after";
  readonly line: LineId;
  readonly asked: string | null;
  readonly counts: boolean;
  readonly means: string | null;
}

export interface Check {
  readonly use: "check";
  readonly line: LineId;
  readonly asked: string | null;
  readonly steps: KnownLine["steps"];
  readonly showsMeaning: boolean;
  readonly why: string | null;
  readonly belief: PlannedBelief | null;
  readonly means: string | null;
  readonly either: RightLines | null;
  readonly other?: OtherLine;
}

export interface OtherLine {
  readonly line: LineId;
  readonly isFirst: boolean;
}

export interface PlannedBelief {
  readonly who: Speaker;
  readonly clip: Clip;
  readonly believes: string;
  readonly isNear: boolean;
  readonly isRight: boolean;
  readonly word: string | null;
  readonly softNo: Clip | null;
  readonly spoke: PlannedServed | null;
  readonly nodded: PlannedServed | null;
  readonly afterNod: readonly Planned[] | null;
  readonly tellsAfterAll: boolean;
}

export interface PlannedChoice {
  readonly is: "choice";
  readonly id: string | null;
  readonly asks: string;
  readonly options: readonly PlannedOption[];
}

export interface PlannedOption {
  readonly id: string;
  readonly words: string | null;
  readonly name: string | null;
  readonly kinds: readonly PlannedOption[];
  readonly line: LineId | null;
  readonly means: string | null;
  readonly hear: Clip | null;
  readonly after: readonly Planned[];
}

export interface PlannedDay {
  readonly is: "day";
  readonly id: string;
  readonly pictures: readonly PlannedOption[];
  readonly sentences: readonly PlannedOption[];
  readonly after: readonly Planned[];
  readonly notThisTime: readonly Planned[] | null;
  readonly quiet: string | null;
  readonly isPrivate: boolean;
}

export interface PlannedOwnWord {
  readonly is: "own-word";
  readonly words: string;
}

export interface PlannedWays {
  readonly is: "ways";
  readonly choice: string;
  readonly ways: Readonly<Record<string, readonly Planned[]>>;
}

export interface PlannedExchange {
  readonly is: "exchange";
  readonly line: LineId;
  readonly needs: "new-place" | "old-place";
  readonly turns: readonly Planned[];
}

export interface PlannedMark {
  readonly is: "mark";
  readonly key: string;
}

export interface PlannedRemember {
  readonly is: "remember";
  readonly choice: string;
  readonly option: string;
}

export interface PlannedClosing {
  readonly is: "closing";
  readonly text: string;
}

export interface PlannedAfterAll {
  readonly is: "after-all";
  readonly state: CheckState;
  readonly to: Speaker | null;
}

export interface PlannedErrand {
  readonly is: "errand";
  readonly id: string | null;
}

export interface OnceMore {
  readonly is: "once-more";
}

export interface PlannedOpen {
  readonly is: "open";
  readonly open: Open | null;
  readonly done: string | null;
}

export interface Open {
  readonly question: string;
  readonly recap: string;
  readonly last: string | null;
  readonly said: LineId | null;
  readonly evening: number | null;
}

export interface GrownLine {
  readonly line: LineId;
  readonly again: readonly Planned[];
}

export type Shown =
  | ShownStory
  | ShownGrow
  | ShownSayAfter
  | ShownSpeak
  | ShownLine
  | ShownChoice
  | ShownDay
  | ShownDone;

export interface ShownStory {
  readonly kind: "story";
  readonly go: string | null;
}

export interface ShownGrow {
  readonly kind: "grow";
  readonly grow: Grow;
  readonly isSecondTry: boolean;
}

export interface ShownSayAfter {
  readonly kind: "say-after";
  readonly line: LineId | null;
  readonly ownWord: string | null;
  readonly missedWord: number | null;
  readonly counts: boolean;
  readonly means: string | null;
  readonly isSecondTry: boolean;
}

export type Turned = "not-yet" | "said" | "unsaid" | "nodded";

export interface CheckState {
  readonly check: Check;
  readonly told: readonly Told[];
  readonly isNew: boolean;
  readonly turned: Turned;
  readonly hasNodded: boolean;
  readonly help: Help;
  readonly missedWord: number | null;
  readonly tookOther?: true;
}

export type Help = "none" | "meaning" | "read" | "whole";

export interface ShownSpeak {
  readonly kind: "speak";
  readonly state: CheckState;
  readonly isSecondTry: boolean;
}

export interface ShownLine {
  readonly kind: "line";
  readonly state: CheckState;
  readonly day: Day;
  readonly go: string | null;
}

export interface ShownChoice {
  readonly kind: "choice";
  readonly choice: PlannedChoice;
}

export interface ShownDay {
  readonly kind: "your-day";
  readonly day: PlannedDay;
}

export interface ShownDone {
  readonly kind: "done";
  readonly done: string | null;
}

export interface StreetMemory {
  readonly answers: Readonly<Record<string, KeptAnswer>>;
  readonly open: Open | null;
  readonly errand: string | null;
  readonly lastDay: Day | null;
  readonly lastLine: LineId | null;
  readonly doneOn: Day | null;
  readonly visits: number;
  readonly met: readonly LineId[];
  readonly shown: Readonly<Record<string, number>>;
  /** The visit in which each line last stood beside the line of the Learner, as the second one to choose from. */
  readonly stoodBeside: Readonly<Record<LineId, number>>;
  readonly today: NewToday;
  readonly between: DayBetween | null;
}

export interface KeptAnswer extends Answer {
  readonly times: number;
}

export interface NewToday {
  readonly day: Day | null;
  readonly lines: readonly ReturningLine[];
}

export interface ReturningLine {
  readonly line: LineId;
  readonly returns: number;
}

export const emptyStreet: StreetMemory = {
  answers: {},
  open: null,
  errand: null,
  lastDay: null,
  lastLine: null,
  doneOn: null,
  visits: 0,
  met: [],
  shown: {},
  stoodBeside: {},
  today: { day: null, lines: [] },
  between: null,
};

export const returnsOnFirstDay = 3;

export function clipKey({ line, voice }: Clip): string {
  return `${voice}/${line}`;
}

export function clipOfKey(key: string): Clip {
  const at = key.indexOf("/");
  return { voice: key.startsWith("male/") ? "male" : "female", line: key.slice(at + 1) };
}

export function stepsIn(parts: readonly Part[]): number {
  return parts.reduce((sum, { turns }) => sum + stepsOf(turns), 0);
}

export function stepsInAnyCase(ways: readonly (readonly Planned[])[]): number {
  return ways.length === 0 ? 0 : Math.min(...ways.map(stepsOf));
}

function stepsOf(turns: readonly Planned[]): number {
  return turns.reduce((sum, turn) => {
    switch (turn.is) {
      case "exchange":
        return sum + stepsOf(turn.turns);
      case "ways":
        return sum + stepsInAnyCase(Object.values(turn.ways));
      case "choice":
        return sum + 1 + stepsInAnyCase(turn.options.map(({ after }) => after));
      default:
        return sum + Number(isStep[turn.is]);
    }
  }, 0);
}

const isStep = {
  place: false,
  story: false,
  words: false,
  voice: false,
  line: true,
  day: true,
  go: true,
  plate: true,
  misheard: false,
  held: false,
  "own-word": false,
  mark: false,
  remember: false,
  closing: false,
  "after-all": false,
  errand: false,
  "once-more": false,
  open: true,
} as const satisfies Record<Exclude<Planned["is"], "exchange" | "ways" | "choice">, boolean>;
