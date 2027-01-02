import type { Voice } from "@streetthai/content";
import type { AnswerList, LineId } from "./lines.ts";
import { voiceOf, type PersonId } from "./people.ts";
import {
  isLineOf,
  linesOf,
  momentKinds,
  says,
  type DayAnswer,
  type DayQuestion,
  type LineOf,
  type Lines,
  type Says,
  type Scripts,
  type StoryScript,
  type Turn,
  type Turns,
  type Written,
} from "./script.ts";

export interface NamedLine {
  readonly line: LineId;
  readonly by: PersonId | "learner";
  /** Missing for the Learner, who has a voice of their own. */
  readonly voice?: Voice;
}

/** Every line that these scripts name. `linesToLoad` adds those that come from the phone. */
export const linesIn = readOnce((scripts: Scripts): readonly NamedLine[] => {
  const stories = [...scripts.evenings, ...scripts.between.flatMap(({ days }) => days)];
  const turns = [
    ...stories.flatMap(turnsOfStory),
    ...scripts.between.flatMap(({ skipped }) => skipped),
    ...[...scripts.bigTalks, ...scripts.smallTalks, ...scripts.exchanges].flatMap(
      (one) => one.turns,
    ),
    ...scripts.dayQuestions,
    ...scripts.errands.flatMap(({ opens, news, notThisTime }) => [
      ...opens.turns,
      news,
      ...notThisTime,
    ]),
    ...scripts.comebacks.flatMap(({ first, after }) => [...first, ...after]),
    ...scripts.quietStart,
  ];
  return [
    ...turns.flatMap(linesInTurn),
    ...Object.values(scripts.beliefs).flatMap((beliefs) =>
      beliefs.flatMap(({ who, line }) => who.flatMap((by) => spokenBy(by, [line]))),
    ),
    ...own([scripts.softNo]),
    ...Object.values(says).flatMap((speak) =>
      [
        ...Object.values(scripts.anywhere),
        ...Object.values(scripts.aboutPictures).map((around) => around("")),
      ]
        .flatMap((around) => momentKinds.flatMap((moment) => around(speak, moment) ?? []))
        .flatMap(linesInTurn)
        .filter(({ line }) => line !== ""),
    ),
    ...scripts.course.flatMap((lines) => own(linesOf(lines))),
  ];
});

export const ownLinesOfStory = readOnce((story: StoryScript): readonly LineId[] =>
  ownLinesIn(turnsOfStory(story)).flatMap(linesOf),
);

export const ownLinesOfScripts = readOnce((scripts: Scripts): readonly LineId[] => [
  ...new Set(linesIn(scripts).flatMap(({ line, by }) => (by === "learner" ? [line] : []))),
]);

export const peopleIn = readOnce((turns: Turns): readonly PersonId[] =>
  turns.flatMap(linesInTurn).flatMap(({ by }) => (by === "learner" ? [] : [by])),
);

export const allLinesIn = readOnce((turns: Turns): readonly NamedLine[] =>
  turns.flatMap(linesInTurn),
);

/** The lists of pictures that answer these questions about the day. */
export const listsIn = readOnce((turns: Turns): readonly AnswerList[] =>
  turns.flatMap((turn) => {
    if (typeof turn === "string") return [];
    const question = turn.type === "asked-again" ? turn.of : turn;
    return question.type === "day-question" && question.list !== undefined ? [question.list] : [];
  }),
);

export function voicesIn(turns: Turns): readonly LineId[] {
  return turns.flatMap(linesInTurn).flatMap(({ by, line }) => (by === "learner" ? [] : [line]));
}

export const ownLinesIn = readOnce(readOwnLines);

export function readOnce<Script extends object, Found>(
  read: (unchanging: Script) => readonly Found[],
): (unchanging: Script) => readonly Found[] {
  const found = new WeakMap<Script, readonly Found[]>();
  return (unchanging) => {
    const known = found.get(unchanging);
    if (known !== undefined) return known;
    const now = read(unchanging);
    found.set(unchanging, now);
    return now;
  };
}

function readOwnLines(turns: Turns): readonly Lines[] {
  return turns.flatMap((turn) => {
    if (typeof turn === "string") return [];
    switch (turn.type) {
      case "you":
      case "teach":
        return isLineOf(turn.lines) ? [] : [turn.lines];
      case "mistaken":
        return readOwnLines([turn.answer]);
      case "asked-again":
        return answersTo(turn.of);
      case "if-said":
        return [...turn.said, ...turn.never].flatMap((one) => readOwnLines([one]));
      case "when":
      case "first-of":
        return Object.values(turn.ways).flatMap(readOwnLines);
      default:
        return [];
    }
  });
}

function turnsOfStory(story: StoryScript): Turns {
  const forms = (story.afterAway ?? []).flatMap(({ whole }) => turnsWrittenIn(whole));
  if ("whole" in story) return [...turnsWrittenIn(story.whole), ...forms];
  const { answer, yourDay, youAsk = [], firstTalk = [], opens } = story;
  return [
    ...answer,
    ...(yourDay === undefined ? [] : [yourDay]),
    ...youAsk,
    ...firstTalk,
    ...(opens === "nothing" ? [] : opens.turns),
    ...forms,
  ];
}

function turnsWrittenIn(written: Written): Turns {
  return written.flatMap((turn): Turns => {
    if (typeof turn === "string") return [turn];
    switch (turn.type) {
      case "beat":
      case "returns-here":
        return [];
      case "big-talk-here":
        return turnsWrittenIn(turn.instead);
      case "lengths":
        return [turn.short, turn.long, turn.longest ?? [], turn.withoutNew ?? []].flatMap(
          turnsWrittenIn,
        );
      default:
        return [turn];
    }
  });
}

function linesInTurn(turn: Turn): readonly NamedLine[] {
  if (typeof turn === "string") return [];
  switch (turn.type) {
    case "says":
      return saidBy(turn);
    case "quote":
      return saidBy(turn.hears);
    case "asked-again":
      return own(answersTo(turn.of).flatMap(linesOf));
    case "if-said":
      return [...own(linesOf(turn.lines)), ...[...turn.said, ...turn.never].flatMap(linesInTurn)];
    case "you":
    case "teach":
      return own(linesOf(isLineOf(turn.lines) ? turn.lines.or : turn.lines));
    case "line-choice":
      return [
        ...Object.values(turn.before ?? {}).flatMap((turns = []) => turns.flatMap(linesInTurn)),
        ...own(Object.values(turn.options).flatMap(linesOf)),
      ];
    case "day-question":
      return linesInQuestion(turn);
    case "when":
    case "first-of":
      return Object.values(turn.ways).flat().flatMap(linesInTurn);
    case "extra":
      return turn.turns.flatMap(linesInTurn);
    case "lengths":
      return [
        ...turn.short,
        ...turn.long,
        ...(turn.longest ?? []),
        ...(turn.withoutNew ?? []),
      ].flatMap(linesInTurn);
    case "deed":
      return [turn.hears, ...turn.otherwise].flatMap(linesInTurn);
    case "mistaken":
      return [
        turn.hears,
        ...(turn.near === undefined ? [] : [{ ...turn.hears, lines: turn.near.right }]),
        turn.answer,
        ...turn.nodded,
        ...(turn.near?.whenRight ?? []),
        ...turn.instead,
      ].flatMap(linesInTurn);
    case "told":
    case "large":
    case "brief":
    case "remember":
    case "closing":
    case "choice":
    case "note":
    case "at":
    case "go":
    case "plate":
      return [];
  }
}

function answersTo({ answers }: DayQuestion): readonly Lines[] {
  return Object.values(answers).flatMap(({ say }) => say ?? []);
}

function linesInQuestion({ asks, answers, after }: DayQuestion): readonly NamedLine[] {
  return [
    ...asks.flatMap(linesInTurn),
    ...Object.values(answers).flatMap(({ hear, say, after: reply }: DayAnswer) => [
      ...(hear === undefined ? [] : saidBy(hear)),
      ...(say === undefined ? [] : own(linesOf(say))),
      ...reply.flatMap(linesInTurn),
    ]),
    ...after.flatMap(linesInTurn),
  ];
}

function saidBy({ who, lines }: Says): readonly NamedLine[] {
  return spokenBy(who, isLineOf(lines) ? [lines.or, ...answersIn(lines)] : linesOf(lines));
}

function spokenBy(by: PersonId, lines: readonly LineId[]): readonly NamedLine[] {
  return lines.map((line) => ({ line, by, voice: voiceOf(by) }));
}

function answersIn({ of }: LineOf): readonly LineId[] {
  if (of.type === "line-choice") return Object.values(of.options).flatMap(linesOf);
  return Object.values(of.answers).flatMap(({ say }) => (say === undefined ? [] : linesOf(say)));
}

function own(lines: readonly LineId[]): readonly NamedLine[] {
  return lines.map((line) => ({ line, by: "learner" }));
}
