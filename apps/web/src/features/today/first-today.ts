import {
  linesForPloy,
  newLinesOf,
  type FirstVisit,
  type TaughtLine,
} from "../first-visit/visit-run.ts";
import { anotherTalk } from "./another-talk.ts";
import { firstQuestion, type TodayNow, type TodayShown } from "./today-state.ts";

/** What *Today* has to know until the first visit is over, and on that day. */
export interface FirstNow {
  readonly visit: FirstVisit | undefined;
  /** What somebody brought from before there were talks. */
  readonly brought: BroughtAlong;
  readonly neverSpeaks: boolean;
  readonly isSignedIn: boolean;
  /** "on this phone", or "in this browser" on a laptop: the same words as in *My days*. */
  readonly onThisDevice: string;
}

export interface BroughtAlong {
  /** They met a line here before, so they see no soups. */
  readonly hasLearned: boolean;
  readonly learned: number;
  readonly saved: number;
  /** How many of the four lines of the talk with Ploy they never met. */
  readonly newForPloy: number;
}

/** What the first visit left behind, for its last screen. */
export interface FirstDone {
  /** Over the lines, and `undefined` when none of them was new. */
  readonly title: string | undefined;
  readonly lines: readonly TaughtLine[];
  /** Somebody new also sees what they only understood. */
  readonly hasUnderstood: boolean;
  /** Somebody from the old app finds all their lines. */
  readonly hasMore: boolean;
  readonly next: string;
  /** Said under that question. */
  readonly comfort: string;
}

/** *Today* before, in the middle of and right after the first visit, and `undefined` from the next evening on. */
export function firstShown({
  first,
  nextEvening,
  day,
  length,
  signal,
}: TodayNow): TodayShown | undefined {
  if (first === undefined) return undefined;
  const { visit, brought } = first;
  const pill = signal !== "there" && { pill: "No signal" };
  if (nextEvening === 1) {
    if (visit === undefined) return { ...notBegun(brought), ...pill };
    return { ...inTheMiddle(visit, day), ...pill };
  }
  if (nextEvening !== 2 || visit?.step !== "done" || visit.day !== day) return undefined;
  return {
    is: "first-visit-done",
    onWall: false,
    question: "Done for now.",
    firstDone: {
      title: titleOf(first, visit),
      lines: newLinesOf(visit),
      hasUnderstood: visit.from === "start",
      hasMore: visit.from === "old-app",
      next: "Who told this woman about your banana?",
      comfort: "Next time, you can ask her.",
    },
    large: { words: anotherTalk, minutes: length, how: "evening" },
    between: whereItIs(first),
    small: [],
  };
}

function notBegun(brought: BroughtAlong): TodayShown {
  const toVisit = { minutes: 3, how: "evening", goesTo: "first visit" } as const;
  if (!brought.hasLearned) {
    return {
      is: "new",
      onWall: false,
      question: firstQuestion,
      large: { ...toVisit, words: "Start" },
      small: [],
    };
  }
  const things = thingsOf(brought);
  const { newForPloy } = brought;
  return {
    is: "from-old-app",
    onWall: false,
    lead: `New: you learn by talking.${things === undefined ? "" : ` ${things} came along.`}`,
    question: "Your new colleague has a question.",
    note:
      newForPloy === 0
        ? "No line in it is new."
        : newForPloy === linesOfPloy
          ? "You need three small lines."
          : `${upper(numbers[newForPloy])} of the four lines ${newForPloy === 1 ? "is" : "are"} new.`,
    saysWhere: true,
    large: { ...toVisit, words: "Talk to Ploy" },
    small: [],
  };
}

function inTheMiddle(visit: FirstVisit, day: string): TodayShown {
  const shown = {
    is: "first-visit-left",
    onWall: false,
    large: { words: "Go on", minutes: 3, how: "evening", goesTo: "first visit" },
    small: [],
  } as const;
  if (ofSoups.has(visit.step)) return { ...shown, question: firstQuestion };
  if (onStairs.has(visit.step)) {
    return { ...shown, onWall: true, question: "A woman on the stairs asks you something." };
  }
  const isAnotherDay = visit.day !== day;
  const { all, ready } = linesForPloy(visit);
  const left = all.length - ready.length;
  const have =
    all.length === 1
      ? "You have your line."
      : `You have ${left === 0 ? "" : `${numbers[ready.length]} of `}your ${numbers[all.length]} lines.`;
  const more = isAnotherDay
    ? left === 0
      ? "You hear them once more first."
      : `You hear ${ready.length === 1 ? "it" : "them"} once, and then you get the ${ordinals[ready.length]}.`
    : left === 0
      ? undefined
      : `${upper(numbers[left])} ${left === 1 ? "is" : "are"} left.`;
  return {
    ...shown,
    question: isAnotherDay || left === 0 ? "Ploy is back in a minute." : "Ploy is still at lunch.",
    ...(ready.length > 0 && { note: [have, more].filter(Boolean).join(" ") }),
  };
}

function titleOf({ neverSpeaks }: FirstNow, visit: FirstVisit): string | undefined {
  const lines = newLinesOf(visit);
  if (lines.length === 0) return undefined;
  if (visit.from === "old-app") return "New today:";
  if (lines.every((line) => visit.said.includes(line))) return "You said these today:";
  return neverSpeaks
    ? "You practised these today:"
    : "You practised these today. Next time, say them aloud:";
}

function whereItIs({ isSignedIn, brought, onThisDevice }: FirstNow): string {
  const things = brought.hasLearned ? thingsOf(brought) : undefined;
  const saved = isSignedIn ? "Saved in your account." : `Saved ${onThisDevice}.`;
  return things === undefined ? saved : `${saved} ${things} are in Phrases.`;
}

/** "Your 38 phrases and your 6 saved ones". What is missing is not named. */
function thingsOf({ learned, saved }: BroughtAlong): string | undefined {
  const all = [
    ...(learned > 0 ? [`your ${learned} ${learned === 1 ? "phrase" : "phrases"}`] : []),
    ...(saved > 0 ? [`your ${saved} saved ${saved === 1 ? "one" : "ones"}`] : []),
  ];
  return all.length === 0 ? undefined : upper(all.join(" and "));
}

function upper(words: string | undefined = ""): string {
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const linesOfPloy = 4;
const numbers = ["none", "one", "two", "three", "four"] as const;
const ordinals = ["first", "second", "third", "fourth"] as const;
const ofSoups: ReadonlySet<FirstVisit["step"]> = new Set([
  "your-word",
  "her-order",
  "his-order",
  "written",
  "she-asks",
  "you-answered",
]);
const onStairs: ReadonlySet<FirstVisit["step"]> = new Set([
  "buy-soup",
  "stairs",
  "stairs-by-ear",
  "whole-answer",
  "her-word",
  "was-it-good",
  "go-inside",
  "done",
]);
