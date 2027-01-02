import {
  asksForMissed,
  canLetPass,
  helpAfter,
  linesToChoose,
  linesToTake,
  isPair,
  wentWell,
} from "./checks.ts";
import type { Clip, LineId } from "./lines.ts";
import type { Place, PlaceThing, Speaker } from "./people.ts";
import type { TalkRecord } from "./record.ts";
import type {
  Beat,
  Check,
  Help,
  PlannedBelief,
  PlannedOption,
  ShownLine,
  Told,
  Turned,
} from "./visit.ts";

/** One screen: what is told on it, and the one thing to do there, with every move that fits it. */
export type Moment =
  | StoryMoment
  | GrowMoment
  | SayAfterMoment
  | SpeakMoment
  | LineMoment
  | ChoiceMoment
  | YourDayMoment
  | DoneMoment;

/** For the props of one page: `MomentOf<"speak">`. */
export type MomentOf<Kind extends Moment["kind"]> = Extract<Moment, OfKind<Kind>>;

/** What the Learner did. Take it from the moment, and hand it back. */
export type Move = Press | Said | MissedWord | OwnWord;

/** Hand it back as it is. */
export interface Press {
  readonly at: number;
  readonly does: Does;
}

export type Does =
  | "go-on"
  | "cannot-talk"
  | "change"
  | "let-pass"
  | "tell-after-all"
  | "take-line"
  | "take-other"
  | "dont-say"
  | "not-this-time"
  | `help-${Help}`
  | `pick-${number}`
  | `pick-${number}-${number}`;

/** A move that misses the one thing that only the page knows: `{ ...moment.said, ms: 900 }`. */
export interface Blank<Field extends string> {
  readonly at: number;
  readonly needs: Field;
}

/** The Learner spoke for so many milliseconds. */
export interface Said extends Blank<"ms"> {
  readonly ms: number;
}

/** Words count from 0. */
export interface MissedWord extends Blank<"word"> {
  readonly word: number;
}

/** What is true, in their own English. An empty one is like `dontSay`. */
export interface OwnWord extends Blank<"words"> {
  readonly words: string;
}

/** No word of their own is longer. Whatever follows in it is left out. */
export const mostLettersOfOwnWord = 40;

export interface Step {
  readonly at: number;
  readonly of: number;
}

export interface StoryMoment extends InVisit {
  readonly kind: "story";
  /** What the button says: "Open the door". Missing: "Go on". */
  readonly go?: string;
  /** The Big Talk that was just held, for "Hear it all once more": `wholeTalk` has its lines. */
  readonly held?: string;
  readonly goOn: Press;
}

/** A new line. It grows by itself, once, and stands there while the Learner says it. */
export interface GrowMoment extends Speaks, Means {
  readonly kind: "grow";
  readonly clip: Clip;
}

/** The Learner hears it and says it after. Nothing is checked. */
export interface SayAfterMoment extends Speaks, Means {
  readonly kind: "say-after";
  /** Missing for a word of their own. */
  readonly clip?: Clip;
  /** Nobody recorded it, and there is no Thai for it. They say it and add only the polite word. */
  readonly ownWord?: string;
  /** The whole line once more, because they missed this word. */
  readonly missedWord?: number;
}

/** The Learner says it from memory. Show neither the Thai nor the sound of `line` before `helped` is `whole`. */
export interface SpeakMoment extends Speaks, Means {
  readonly kind: "speak";
  readonly line: LineId;
  /** Show its English. Otherwise they find out themselves what to say. */
  readonly showsMeaning: boolean;
  /** For the first help, before the English: "You told Golf something else." */
  readonly why?: string;
  /** The last voice in `told` shows what somebody believes. */
  readonly belief?: BeliefShown;
  /** "Just nod". There with `belief`, but not again where the story needs the line after all. */
  readonly letPass?: Press;
  /**
   * Two lines are right, because it is about their own day. Show both in the place of the English, to take one. Whoever
   * speaks without taking one has said `line`.
   */
  readonly either?: readonly ChoiceOption[];
  /**
   * For whoever doesn't speak, in the place of `cannotTalk`: two lines that they know, and only `line` fits here. Show
   * both by their sounds, with a way to hear them. Each `press` ends the turn, and the voice then says `line` in any
   * case. Missing when they know no line that surely doesn't fit, and once the whole line stands there.
   */
  readonly toChoose?: readonly LineChoiceOption[];
  /**
   * `meaning`: the English. `whole`: the whole line, with its voice and its tones. `read`: the same line, because of
   * `cannotHear`.
   */
  readonly helped: Help;
  /** One step more: the English where it isn't shown yet, then the whole line. Missing after that. */
  readonly help?: Press;
  /**
   * A voice of this screen didn't play. The whole line then stands there in writing, and nobody asked for help. Missing
   * once it stands there.
   */
  readonly cannotHear?: Press;
}

export interface LineChoiceOption {
  readonly clip: Clip;
  readonly press: Press;
}

/** Never say on the page that they have it wrong. */
export interface BeliefShown {
  readonly who: Speaker;
  readonly clip: Clip;
  /** They speak for the Learner or serve them: one word is different, or `isRight`. */
  readonly isNear: boolean;
  /** "You have eaten nothing." */
  readonly believes: string;
  readonly isRight: boolean;
  /** "No, no" in the voice of the Learner. Before the line it is softer. Missing where it doesn't fit or play. */
  readonly softNo?: Clip;
}

/** The line of the Learner after their turn. The voice says it. */
export interface LineMoment extends InVisit, Means {
  readonly kind: "line";
  readonly clip: Clip;
  readonly turned: Exclude<Turned, "not-yet">;
  /**
   * Show the two words that differ: `lineWords` and `matchWords` of `@streetthai/content` find them in this line and in
   * the clip of `pair`. Then `told` says what follows from it.
   */
  readonly pair?: BeliefShown;
  /** They took no help, missed nothing, and spoke up at once, or nodded where the other one was right. */
  readonly wentWell: boolean;
  /**
   * Show the page with the tones, from which they can say the line once more with one word. Otherwise the page sends `goOn` by itself once
   * the voice has said the line, because the line counts only then.
   */
  readonly asksForMissed: boolean;
  readonly missed: Blank<"word">;
  /** "Tell her after all", when they only nodded. */
  readonly tellAfterAll?: Press;
  readonly go?: string;
  readonly goOn: Press;
}

export interface ChoiceMoment extends InVisit {
  readonly kind: "choice";
  readonly asks: string;
  readonly options: readonly ChoiceOption[];
}

/** It has words, or a line that the Learner will say, or both. */
export interface ChoiceOption {
  readonly id: string;
  readonly words?: string;
  readonly line?: LineId;
  /** A voice to hear beside the words, such as what somebody answered in real life. */
  readonly hear?: Clip;
  /** "With what?" Show these in the place of `press`. */
  readonly kinds?: readonly ChoiceOption[];
  readonly press: Press;
}

/** The question is the last voice in `told`. */
export interface YourDayMoment extends InVisit {
  readonly kind: "your-day";
  readonly questionId: string;
  readonly pictures: readonly ChoiceOption[];
  readonly sentences: readonly ChoiceOption[];
  /** Missing where the answer has to be one of the sentences. */
  readonly own?: Blank<"words">;
  readonly dontSay: Press;
  /** What `dontSay` is called here: "Just smile". Missing: the page has its own words for it. */
  readonly quiet?: string;
  /** "I didn't ask." There when the question is about somebody that they wanted to ask, and as good as an answer. */
  readonly notThisTime?: Press;
}

/** *Today* after the talk. The Evening counts as done as soon as it shows. */
export interface DoneMoment extends InVisit {
  readonly kind: "done";
  /** The Big Talk that was just held, when no other page came after it. */
  readonly held?: string;
  /** After "Done for now.": "Only Ploy heard what you had before." */
  readonly done?: string;
  /** Missing when nothing stays open. */
  readonly question?: string;
  readonly gecko?: string;
}

/** `undefined`: there is no visit in the record. The same record always gives the same moment. */
export function momentNow({ visit, street }: TalkRecord): Moment | undefined {
  if (visit === null) return undefined;
  const {
    at,
    beat,
    place,
    things,
    isEvening,
    told,
    now,
    voice,
    to,
    asks,
    isSilent,
    held,
    gecko,
    chosen,
  } = visit;
  const isFirstTurn = visit.lastTurn === null && visit.said.length <= 1;
  const here: InVisit = {
    at,
    beat,
    place,
    ...(things.length > 0 && { things }),
    ...(isEvening && { isEvening }),
    told,
    step: { at: visit.step, of: visit.steps },
    ...(visit.evening !== null && { evening: visit.evening }),
  };
  const press = (does: Does): Press => ({ at, does });
  const blank = <Field extends string>(needs: Field): Blank<Field> => ({ at, needs });
  const speaks = (isSecondTry: boolean) => ({
    ...here,
    said: blank("ms"),
    cannotTalk: press("cannot-talk"),
    isSilent,
    isSecondTry,
    explainsButton: visit.explains === "always" || (visit.explains === "first" && isFirstTurn),
    ...(to !== null && { to }),
    ...(asks !== null && { asks }),
    ...(chosen !== null && { change: press("change") }),
  });
  const option = optionsOf(press);
  switch (now.kind) {
    case "story":
      return {
        ...here,
        kind: "story",
        ...(now.go !== null && { go: now.go }),
        ...(held !== null && { held }),
        goOn: press("go-on"),
      };
    case "grow":
      return {
        ...speaks(now.isSecondTry),
        kind: "grow",
        clip: { line: now.grow.line, voice },
        ...meansOf(now.grow.check),
      };
    case "say-after":
      return {
        ...speaks(now.isSecondTry),
        kind: "say-after",
        ...(now.line !== null && { clip: { line: now.line, voice } }),
        ...(now.ownWord !== null && { ownWord: now.ownWord }),
        ...(now.missedWord !== null && { missedWord: now.missedWord }),
        ...meansOf(now),
      };
    case "speak": {
      const { check, help } = now.state;
      const either = linesToTake(now.state)?.lines.map(({ id, line }, index) => ({
        id,
        line,
        press: press(pick(index)),
      }));
      const toChoose = linesToChoose(now.state)?.map(({ line, does }) => ({
        clip: { line, voice },
        press: press(does),
      }));
      return {
        ...speaks(now.isSecondTry),
        kind: "speak",
        line: check.line,
        showsMeaning: check.showsMeaning,
        ...(check.why !== null && { why: check.why }),
        ...(check.belief !== null && { belief: beliefShown(check.belief) }),
        ...(canLetPass(now.state) && { letPass: press("let-pass") }),
        ...(either !== undefined && { either }),
        ...(toChoose !== undefined && { toChoose }),
        ...meansOf(check),
        helped: help,
        ...(help !== "whole" &&
          help !== "read" && {
            help: press(`help-${helpAfter(now.state)}`),
            cannotHear: press("help-read"),
          }),
      };
    }
    case "line":
      return lineMoment(here, now, { line: now.state.check.line, voice });
    case "choice":
      return {
        ...here,
        kind: "choice",
        asks: now.choice.asks,
        options: now.choice.options.map(option),
      };
    case "your-day": {
      const { id, pictures, sentences, notThisTime, quiet } = now.day;
      return {
        ...here,
        kind: "your-day",
        questionId: id,
        pictures: pictures.map(option),
        sentences: sentences.map((one, index) => option(one, pictures.length + index)),
        ...(pictures.length > 0 && { own: blank("words") }),
        dontSay: press("dont-say"),
        ...(quiet !== null && { quiet }),
        ...(notThisTime !== null && { notThisTime: press("not-this-time") }),
      };
    }
    case "done":
      return {
        ...here,
        kind: "done",
        ...(held !== null && { held }),
        ...(now.done !== null && { done: now.done }),
        ...(street.open !== null && { question: street.open.question }),
        ...(gecko !== null && { gecko }),
      };
  }
}

export function pick(index: number, kind?: number): Does {
  return kind === undefined ? `pick-${index}` : `pick-${index}-${kind}`;
}

interface OfKind<Kind> {
  readonly kind: Kind;
}

interface InVisit {
  /**
   * Another one for each moment, and never used twice on this phone. Use it as the React key. Help keeps it, so play the
   * voice of the line when `helped` becomes `whole`.
   */
  readonly at: number;
  readonly beat: Beat;
  readonly place: Place;
  /** What the story has put there, by the names of the pictures. */
  readonly things?: readonly PlaceThing[];
  /** It is late in the story, so the picture shows the evening. */
  readonly isEvening?: true;
  /** What one hears and reads before the Learner acts, in its order. At most one person speaks on a screen. */
  readonly told: readonly Told[];
  /**
   * For the line beside the cross, and "Step 5 of 10". It never goes back, and leaves out a step that isn't needed any
   * more.
   */
  readonly step: Step;
  /** Missing in one more talk. */
  readonly evening?: number;
}

interface Means {
  /** The English of the line here, where the situation changes it. Missing: the English of the library. */
  readonly means?: string;
}

interface Speaks extends InVisit {
  readonly said: Blank<"ms">;
  /**
   * "I can't talk here": they move their lips, or only think it, and the line stays due, unless they choose it from
   * `toChoose`. In a visit with `isSilent` the turn counts as if they had said it.
   */
  readonly cannotTalk: Press;
  readonly isSilent: boolean;
  /** The first try was too short to be the line. There is no third. */
  readonly isSecondTry: boolean;
  /** Show "hold or tap" on the button: on the first three Evenings, and on the first turn after a week away. */
  readonly explainsButton: boolean;
  /** Whom they say it to: "Tell her:". Missing when the story doesn't say. */
  readonly to?: Speaker;
  /**
   * The words before the turn: "Tell her:", "What do you ask him?", and before a line that the voice says first "Listen
   * first, then tell her:". They change with the first help. Missing when the story doesn't say to whom.
   */
  readonly asks?: string;
  /** Back to the question about their day, when they chose this line there. */
  readonly change?: Press;
}

function lineMoment(here: InVisit, { state, go }: ShownLine, clip: Clip): LineMoment {
  const { at, beat } = here;
  const { check, turned } = state;
  const { belief } = check;
  const pair = belief !== null && isPair(state) ? beliefShown(belief) : undefined;
  return {
    ...here,
    kind: "line",
    clip,
    turned: turned === "not-yet" ? "unsaid" : turned,
    ...(pair !== undefined && { pair }),
    wentWell: wentWell(state),
    ...meansOf(check),
    asksForMissed: asksForMissed(state, beat),
    missed: { at, needs: "word" },
    ...(pair !== undefined &&
      turned === "nodded" && { tellAfterAll: { at, does: "tell-after-all" } }),
    ...(go !== null && { go }),
    goOn: { at, does: "go-on" },
  };
}

function meansOf({ means }: Pick<Check, "means">): Means {
  return means === null ? {} : { means };
}

function beliefShown(belief: PlannedBelief): BeliefShown {
  const { who, clip, isNear, believes, isRight, softNo } = belief;
  return { who, clip, isNear, believes, isRight, ...(softNo !== null && { softNo }) };
}

function optionsOf(press: (does: Does) => Press) {
  return function shown(
    { id, words, name, line, hear, kinds }: PlannedOption,
    index: number,
  ): ChoiceOption {
    const label = name ?? words;
    return {
      id,
      ...(label !== null && { words: label }),
      ...(line !== null && { line }),
      ...(hear !== null && { hear }),
      ...(kinds.length > 0 && {
        kinds: kinds.map((kind, at) => ({ ...shown(kind, index), press: press(pick(index, at)) })),
      }),
      press: press(pick(index)),
    };
  };
}
