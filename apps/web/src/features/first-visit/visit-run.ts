import type { Voice } from "@streetthai/content";
import type { CheckResult } from "@streetthai/progress";

/** One who chose the spicy soup, or the one that is not. */
export type Soup = "spicy" | "mild";

/** Every screen of the first visit, in its order. */
export const visitSteps = [
  "your-word",
  "her-order",
  "his-order",
  "written",
  "she-asks",
  "you-answered",
  "before-talk",
  "polite-word",
  "say-hello",
  "find-not-yet",
  "say-not-yet",
  "falls-or-rises",
  "say-and-you",
  "hello",
  "answer-her",
  "has-she-eaten",
  "she-has",
  "banana",
  "say-thanks",
  "thanks-from-memory",
  "whole-talk",
  "buy-soup",
  "stairs",
  "stairs-by-ear",
  "whole-answer",
  "her-word",
  "was-it-good",
  "go-inside",
  "done",
] as const;

export type VisitStep = (typeof visitSteps)[number];

/** Where somebody is in their first visit. The phone keeps it after every step. */
export interface FirstVisit {
  /** `old-app`: they learned here before, so they see no soups at the start, and only what is new to them. */
  readonly from: "start" | "old-app";
  /** Missing for somebody from the old app until they buy one on the way home. */
  readonly soup: Soup | null;
  readonly person: "ploy";
  readonly step: VisitStep;
  /** The last tap on this screen that did not fit. */
  readonly wrong: string | null;
  /** One of the two orders took more than one tap, so nobody is praised for both. */
  readonly hasMissed: boolean;
  /** They tapped another word before the one for "not yet". */
  readonly hasMissedWord: boolean;
  /** What they had not met when the visit began. */
  readonly fresh: readonly TaughtLine[];
  /** What they learned in this visit, the first one first. */
  readonly linesReady: readonly TaughtLine[];
  /** What they said aloud at least once. */
  readonly said: readonly TaughtLine[];
  /** They come back on another day, and hear the lines that are ready once more before the next one. */
  readonly hearsAgain: boolean;
  /** The day of the last step. */
  readonly day: string;
}

/** What the first visit can teach: lines of the Learner, and two questions that others ask. */
export type TaughtLine = (typeof taughtLines)[number];

export const taughtLines = [
  "hello",
  "im-good#2",
  "there-yet#1",
  "and-you",
  "thank-you",
  "is-this-one-spicy",
  "is-this-one-spicy#1",
  "not-spicy",
  "delicious",
] as const;

export type VisitEvent =
  /** The wide button. */
  | { readonly type: "go" }
  /** A soup, an answer, a word or a line. */
  | { readonly type: "choose"; readonly choice: string }
  | { readonly type: "polite-word"; readonly voice: Voice }
  /** A turn of the Learner is over. */
  | {
      readonly type: "turn";
      /** `right` and `wrong` are for somebody who taps what they would say. */
      readonly how: "said" | "unsaid" | "right" | "wrong";
      readonly help: HelpTaken;
    };

/** Nothing, the English of the line, or the whole line with its tones. */
export type HelpTaken = "none" | "meaning" | "whole";

/** What the visit has to know of the phone at the moment of a tap. */
export interface VisitNow {
  readonly day: string;
  /** The voice of the polite word, once there is one. */
  readonly voice: Voice | undefined;
  /** Somebody who only reads cannot say whether a voice falls. */
  readonly isHeard: boolean;
}

/** What a step writes outside the visit. Writing one twice changes nothing. */
export type VisitFact =
  | { readonly is: "line"; readonly line: TaughtLine; readonly result: CheckResult }
  | { readonly is: "polite-word"; readonly voice: Voice }
  | { readonly is: "talk-held" }
  | { readonly is: "evening-done" };

type LineFact = Extract<VisitFact, { is: "line" }>;
type TurnOver = Extract<VisitEvent, { type: "turn" }>;

export interface VisitChange {
  readonly visit: FirstVisit;
  readonly facts: readonly VisitFact[];
}

/**
 * The tap on a soup, which is the start of everything. Whoever goes back and taps another one keeps what this visit has
 * taught them, or it would look like something that they knew before.
 */
export function startVisit(soup: Soup, day: string, before?: FirstVisit): FirstVisit {
  const { fresh = taughtLines, linesReady = [], said = [] } = before ?? {};
  return { ...begun(day), from: "start", soup, step: "your-word", fresh, linesReady, said };
}

/** For somebody who learned here before. `knows` says what they have met in any way. */
export function startAfterOldApp(knows: (line: TaughtLine) => boolean, day: string): FirstVisit {
  const fresh = taughtLines.filter((line) => !knows(line));
  return { ...begun(day), from: "old-app", soup: null, step: "before-talk", fresh };
}

/** What somebody had met before this visit, as far as the phone knows now. */
export interface KnownBefore {
  /** They met a line here in any way, so they see no soups at the start. */
  readonly hasLearned: boolean;
  readonly knows: (line: TaughtLine) => boolean;
}

export function afterEvent(visit: FirstVisit, event: VisitEvent, now: VisitNow): VisitChange {
  const today = { ...visit, day: now.day };
  const goOn = (facts: readonly VisitFact[] = [], changed: Partial<FirstVisit> = {}) =>
    stepAfter({ ...today, ...changed }, facts, now);
  const stays = (changed: Partial<FirstVisit> = {}, facts: readonly VisitFact[] = []) => ({
    visit: { ...today, ...changed },
    facts,
  });
  switch (event.type) {
    case "go":
      if (visit.hearsAgain) return stays({ hearsAgain: false });
      return waitsForMore(visit) ? stays() : goOn();
    case "polite-word":
      return visit.step === "polite-word"
        ? goOn([{ is: "polite-word", voice: event.voice }])
        : stays({}, [{ is: "polite-word", voice: event.voice }]);
    case "choose":
      return afterChoice(today, event.choice, { goOn, stays });
    case "turn": {
      const facts = factsOf(visit, event);
      const lines = facts.map(({ line }) => line);
      const learned = {
        linesReady: withLines(visit.linesReady, teaches(visit) === undefined ? [] : lines),
        said: event.how === "said" ? withLines(visit.said, lines) : visit.said,
      };
      return pausesAfterTurn.has(visit.step) ? stays(learned, facts) : goOn(facts, learned);
    }
  }
}

/**
 * The visit with what came along since it began, as by a sign-in on a new phone: a line that somebody knew before is no
 * longer new. `undefined` for somebody who has learned here before and only saw the soups: they begin as they do.
 */
export function withWhatCameAlong(
  visit: FirstVisit,
  { hasLearned, knows }: KnownBefore,
): FirstVisit | undefined {
  const { from, step, fresh, linesReady } = visit;
  const isAtSoups = visitSteps.indexOf(step) <= visitSteps.indexOf("before-talk");
  if (hasLearned && from === "start" && isAtSoups && linesReady.length === 0) return undefined;
  const stillFresh = fresh.filter((line) => linesReady.includes(line) || !knows(line));
  return stillFresh.length === fresh.length ? visit : { ...visit, fresh: stillFresh };
}

/**
 * Where "Go on" on *Today* opens the visit: after the last line that is ready, and a talk from its start. A visit that is
 * over opens only while its evening could not be written, and then its last button writes it.
 */
export function comeBack(visit: FirstVisit, now: VisitNow): FirstVisit {
  const { step, linesReady } = visit;
  const isAnotherDay = visit.day !== now.day;
  const at = visitSteps.indexOf(step);
  const isIn = (from: VisitStep, to: VisitStep) =>
    at >= visitSteps.indexOf(from) && at <= visitSteps.indexOf(to);
  const back = { ...visit, wrong: null, day: now.day };
  if (isIn("say-hello", "thanks-from-memory")) {
    const last = visitSteps.findLast(
      (one) => isLearning(one) && linesReady.includes(learningSteps[one]),
    );
    const from = isIn("hello", "thanks-from-memory") ? "say-and-you" : (last ?? "polite-word");
    const next = stepAfter({ ...back, step: from }, [], now).visit;
    return { ...next, hearsAgain: isAnotherDay && linesReady.length > 0 };
  }
  if (step === "polite-word" && now.voice !== undefined) return stepAfter(back, [], now).visit;
  if (step === "done") return { ...back, step: "go-inside" };
  if (isIn("stairs", "go-inside")) return stepAfter({ ...back, step: "buy-soup" }, [], now).visit;
  return back;
}

/** The line that this screen teaches, and `undefined` where somebody speaks from memory. */
export function teaches(visit: FirstVisit): TaughtLine | undefined {
  const { step, fresh } = visit;
  const line = linesOfTurn(visit)[0];
  const isNew = step in learningSteps || step === "say-thanks" || step === "whole-answer";
  const isGood = step === "was-it-good" && fresh.includes("delicious");
  return isNew || isGood ? line : undefined;
}

/** What the Learner says on this screen. */
export function linesOfTurn({ step, soup, fresh }: FirstVisit): readonly TaughtLine[] {
  const answer = soup === "spicy" ? "is-this-one-spicy#1" : "not-spicy";
  switch (step) {
    case "hello":
      return ["hello"];
    case "answer-her":
      return ["there-yet#1", "and-you"];
    case "say-thanks":
    case "thanks-from-memory":
      return ["thank-you"];
    case "stairs":
      return fresh.includes(answer) ? [] : [answer];
    case "whole-answer":
      return [answer];
    case "was-it-good":
      return ["delicious"];
    default:
      return isLearning(step) ? [learningSteps[step]] : [];
  }
}

/** The lines that the Learner said for the first time in this visit, the newest first, as its end lists them. */
export function newLinesOf({ soup, fresh }: FirstVisit): readonly TaughtLine[] {
  const answer = soup === "spicy" ? "is-this-one-spicy#1" : "not-spicy";
  const all: readonly TaughtLine[] = [
    answer,
    "delicious",
    "hello",
    "there-yet#1",
    "and-you",
    "thank-you",
  ];
  return all.filter((line) => fresh.includes(line));
}

/** The lines for Ploy that somebody gets at the desk, and those of them that are ready. */
export function linesForPloy({ fresh, linesReady }: Pick<FirstVisit, "fresh" | "linesReady">) {
  const all = Object.values(learningSteps).filter((line) => fresh.includes(line));
  return { all, ready: all.filter((line) => linesReady.includes(line)) };
}

/** Which soup the two others want: hers is never the Learner's, and his is never hers. */
export function orderOf(who: "her" | "him", yours: Soup): Soup {
  return who === "her" ? otherSoup(yours) : yours;
}

export function otherSoup(soup: Soup): Soup {
  return soup === "spicy" ? "mild" : "spicy";
}

/** What the two say until Ploy knows that the Learner has not eaten: three lines of theirs, and her question. */
export const linesOfPloysTalk = ["hello", "im-good#2", "there-yet#1", "and-you"] as const;

const learningSteps = {
  "say-hello": "hello",
  "say-not-yet": "there-yet#1",
  "say-and-you": "and-you",
} as const satisfies Partial<Record<VisitStep, TaughtLine>>;

function isLearning(step: VisitStep): step is keyof typeof learningSteps {
  return step in learningSteps;
}

/** After a new line at the desk the page waits for "Once more" or "Go on". In a talk the others answer by themselves. */
const pausesAfterTurn: ReadonlySet<VisitStep> = new Set([
  "say-hello",
  "say-not-yet",
  "say-and-you",
]);

function begun(day: string): Omit<FirstVisit, "from" | "soup" | "step" | "fresh"> {
  return {
    person: "ploy",
    wrong: null,
    hasMissed: false,
    hasMissedWord: false,
    linesReady: [],
    said: [],
    hearsAgain: false,
    day,
  };
}

/** A screen with a question goes on with its answer and not with the wide button. */
function waitsForMore(visit: FirstVisit): boolean {
  const { step, wrong } = visit;
  if (step === "her-word") return wrong === null;
  if (isLearning(step)) return !visit.linesReady.includes(learningSteps[step]);
  return step in rightChoices || linesOfTurn(visit).length > 0 || step === "stairs";
}

interface Ways {
  readonly goOn: (facts?: readonly VisitFact[], changed?: Partial<FirstVisit>) => VisitChange;
  readonly stays: (changed?: Partial<FirstVisit>) => VisitChange;
}

function afterChoice(visit: FirstVisit, choice: string, { goOn, stays }: Ways): VisitChange {
  const { step } = visit;
  if (step === "buy-soup") return isSoup(choice) ? goOn([], { soup: choice }) : stays();
  const right = rightChoices[step]?.(visit);
  if (right === undefined) return stays();
  const isRight = choice === right;
  if (step === "has-she-eaten") {
    return goOn([], { wrong: isRight ? null : choice });
  }
  if (isRight) return goOn();
  const isOrder = step === "her-order" || step === "his-order";
  return stays({
    wrong: choice,
    ...(isOrder && { hasMissed: true }),
    ...(step === "find-not-yet" && { hasMissedWord: true }),
  });
}

const rightChoices: Partial<Record<VisitStep, (visit: FirstVisit) => string>> = {
  "her-order": ({ soup }) => orderOf("her", soup ?? "spicy"),
  "his-order": ({ soup }) => orderOf("him", soup ?? "spicy"),
  "she-asks": ({ soup }) => soup ?? "spicy",
  "stairs-by-ear": ({ soup }) => soup ?? "spicy",
  "find-not-yet": () => "yang",
  "falls-or-rises": () => "rises",
  "has-she-eaten": () => "yes",
  banana: () => "thank-you",
  "her-word": () => "banana",
};

export function isSoup(choice: string): choice is Soup {
  return choice === "spicy" || choice === "mild";
}

function factsOf(visit: FirstVisit, { how, help }: TurnOver): readonly LineFact[] {
  const isNew = teaches(visit) !== undefined;
  const fromMemory =
    help === "whole" || how === "wrong" ? "failed" : help === "meaning" ? "unsure" : "passed";
  const result = how === "unsaid" ? how : isNew ? "unsure" : fromMemory;
  return linesOfTurn(visit).map((line) => ({ is: "line", line, result }));
}

function stepAfter(visit: FirstVisit, facts: readonly VisitFact[], now: VisitNow): VisitChange {
  const chosen = facts.find((fact) => fact.is === "polite-word")?.voice;
  const voice = chosen ?? now.voice;
  const later = visitSteps.slice(visitSteps.indexOf(visit.step) + 1);
  const step = later.find((one) => isShown(one, visit, { ...now, voice })) ?? "done";
  const wrong = step === "she-has" ? visit.wrong : null;
  return {
    visit: { ...visit, step, wrong },
    facts: [
      ...facts,
      ...(step === "whole-talk" ? [{ is: "talk-held" } as const] : []),
      ...(step === "done" && visit.step !== "done" ? [{ is: "evening-done" } as const] : []),
    ],
  };
}

function isShown(step: VisitStep, visit: FirstVisit, { voice, isHeard }: VisitNow): boolean {
  const { fresh, soup, from } = visit;
  const isNew = (line: TaughtLine) => fresh.includes(line);
  const asksByEar = from === "old-app" && isNew("is-this-one-spicy");
  switch (step) {
    case "polite-word":
      return voice === undefined;
    case "say-hello":
    case "say-not-yet":
    case "say-and-you":
      return isNew(learningSteps[step]);
    case "find-not-yet":
      return isNew("im-good#2");
    case "falls-or-rises":
      return isNew("and-you") && voice !== "male" && isHeard;
    case "banana":
    case "say-thanks":
      return isNew("thank-you");
    case "thanks-from-memory":
      return !isNew("thank-you");
    case "buy-soup":
      return soup === null;
    case "stairs":
      return !asksByEar;
    case "stairs-by-ear":
      return asksByEar;
    case "whole-answer":
      return isNew(soup === "spicy" ? "is-this-one-spicy#1" : "not-spicy");
    default:
      return true;
  }
}

function withLines(
  lines: readonly TaughtLine[],
  more: readonly TaughtLine[],
): readonly TaughtLine[] {
  return [...new Set([...lines, ...more])];
}
