import { currentLineId } from "../daily-talk/line-ids.ts";
import type { LocalDay } from "../old-lines/met-days.ts";

/** A line as it was shown when somebody said it. */
export interface SaidLine {
  readonly line: string;
  readonly english: string;
}

interface ToldOnOneDay {
  /** The day on which it was told, as `learnerDay` counts it. */
  readonly day: LocalDay;
  /** Missing in one more talk, which is no Evening. */
  readonly evening?: number;
  /** Who asked, or who the talk was with: "Ploy". */
  readonly to: string;
}

/** What the Learner did, in their own answer. */
export interface DayTold extends ToldOnOneDay {
  readonly kind: "day";
  /** `days/sea` or `food/noodles` of the street pictures, or `dish/pad-thai` of Food. */
  readonly picture: string;
  /** What stands under the small picture: "the sea". `dayPictureWords` has it for the pictures of a day. */
  readonly word: string;
  /** The whole answer as it was shown: "I went to the sea." */
  readonly english: string;
  /** Missing when no recorded line says it. */
  readonly line?: string;
  /** A word that the Learner wrote. The voice leaves a gap for it. */
  readonly ownWord?: string;
  /** What was asked, in English: "What did you do yesterday?" */
  readonly question?: string;
  /** The second sentence that they said about it. */
  readonly more?: SaidLine;
}

/** Somebody whom the Learner heard in their own life, as they told it. */
export interface PersonHeard extends ToldOnOneDay {
  readonly kind: "real";
  /** "A colleague" */
  readonly who: string;
  /** What that person said, or the one word that the Learner caught. */
  readonly english: string;
  readonly line: string;
  readonly caught: "line" | "word";
}

/** A Big Talk on the day on which it was held. */
export interface TalkHeld extends ToldOnOneDay {
  readonly kind: "talk";
  readonly talk: string;
  /** "Lunch with Ploy" */
  readonly name: string;
  /** `ploy/lunch-two` of the street pictures. */
  readonly picture: string;
  /** Missing when the Learner took help. */
  readonly isFromMemory?: true;
}

export type Told = DayTold | PersonHeard | TalkHeld;

interface Moment {
  /** In milliseconds. It is later than that of everything told before it, so a wrong clock changes no order. */
  readonly toldAt: number;
}

interface Kept extends Moment {
  readonly id: string;
}

/** An entry as the phone and a copy hold it. */
export type KeptEntry = Told & Moment;
export type DiaryEntry = Told & Kept;
export type DiaryDay = DayTold & Kept;

export function isDay(entry: DiaryEntry): entry is DiaryDay {
  return entry.kind === "day";
}

/** Two things that were told are one entry when this is the same. A renamed line is still the same one. */
export function identityOf(told: Told): string {
  const { day, evening = "", kind } = told;
  switch (kind) {
    case "day": {
      const { line, ownWord, english } = told;
      const said = line === undefined ? "" : currentLineId(line);
      return [day, evening, kind, said, ownWord ?? (line === undefined ? english : "")].join(".");
    }
    case "real":
      return [day, evening, kind, currentLineId(told.line), told.who].join(".");
    case "talk":
      return [day, kind, told.talk].join(".");
    default:
      return told satisfies never;
  }
}

/** The order of *My Days*: the newest date first. On one date first a whole talk, then a real person, then the days. */
export function inOrderOfPage(entries: readonly DiaryEntry[]): readonly DiaryEntry[] {
  return entries.toSorted(
    (one, other) =>
      compare(other.day, one.day) ||
      kindsInOrder.indexOf(one.kind) - kindsInOrder.indexOf(other.kind) ||
      other.toldAt - one.toldAt ||
      compare(one.id, other.id),
  );
}

const kindsInOrder: readonly DiaryEntry["kind"][] = ["talk", "real", "day"];

function compare(one: string, other: string): number {
  return one === other ? 0 : one < other ? -1 : 1;
}
