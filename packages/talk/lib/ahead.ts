import { nextStory } from "./ending.ts";
import type { Clip, LineId } from "./lines.ts";
import type { Look, Place, PlaceThing, Speaker } from "./people.ts";
import {
  bigTalksAhead,
  canBeHeld,
  isLeft,
  isOneMoreLeft,
  linesOfTalk,
  nextEvening,
  openShop,
  startEvening,
  startOneMore,
  withOwed,
  type StartOptions,
} from "./plan.ts";
import type { Fact, TalkRecord } from "./record.ts";
import { linesIn } from "./script-lines.ts";
import type { BeforeVisit, ErrandCard } from "./script.ts";
import { comebackFor, daysAway, daysUntilComeback, formOf, openBefore, storyOf } from "./story.ts";
import { clipKey, clipOfKey, visitLengths, type Open, type Planned, type Visit } from "./visit.ts";
import type { TalkWorld } from "./world.ts";
import { compileBigTalk } from "./written.ts";

export interface TalkToday {
  /**
   * `left`: `startEvening` goes on where the Learner left. `done`: they finished the one that began today.
   */
  readonly state: "ready" | "left" | "done";
  /** The picture of what is open, and what the story has put there. */
  readonly place: Place;
  readonly things?: readonly PlaceThing[];
  readonly isEvening?: true;
  /** Missing before the first Evening, and when nothing stays open. */
  readonly open?: OpenToday;
  /** Only when the state is `done`: a line that they have said, for their real life tomorrow. */
  readonly errand?: ErrandCard;
  /** Only when the state is `done`: "Tomorrow you tell a driver where you want to go." */
  readonly nextAbility?: string;
  /** There when the state is `left`. */
  readonly left?: LeftTalk;
  /** One more talk that they left today, in any state but `left`. `startOneMore` goes on with it. */
  readonly oneMoreLeft?: LeftTalk;
  readonly bigTalk?: BigTalkAhead;
  /** No Evening is written after the last one that they finished. */
  readonly isAllTold?: true;
  /** How long the last talk is ago, on any device. After three weeks choose one minute first. Never say it. */
  readonly away?: "a-week" | "three-weeks";
}

export interface OpenToday {
  readonly question: string;
  /** What happened last time. When the Learner said something there, `said` is that line. */
  readonly last: string;
  readonly said?: LineId;
  /** One sentence for whoever was away for long. */
  readonly recap: string;
}

/** "You were with Ploy." */
export interface LeftTalk {
  /** "Go on, 2 minutes." */
  readonly minutes: number;
  /** Who stands before the Learner there. Missing between two people. */
  readonly to?: Speaker;
  /** The last line that the Learner told this person, if there is one: "You told Ploy: Not yet." */
  readonly line?: LineId;
  /** The English of that line there. Missing: the English of the library. */
  readonly means?: string;
}

/** The next Big Talk. The Learner has said `has` of its `of` lines. */
export interface BigTalkAhead {
  readonly id: string;
  readonly title: string;
  readonly has: number;
  readonly of: number;
  /** The lines that they have never said. Without them it can't be held. */
  readonly missing: readonly LineId[];
  /** `tonight`: the next Evening of three or six minutes has it. `waiting`: `startOneMore` plays it. */
  readonly comes: "later" | "tonight" | "waiting";
  /** "you can have lunch with Ploy". There when it only waits for the one or two lines that are missing. */
  readonly soon?: string;
}

export function talkToday(record: TalkRecord, world: TalkWorld): TalkToday {
  const { visit, street } = record;
  const evening = nextEvening(record, world);
  const away = daysAway(street, world);
  const left = isLeft(record, world) ? visit : null;
  const open = openBefore(world, street, evening);
  const bigTalk = bigTalkAhead(record, world);
  const state = left !== null ? "left" : street.doneOn === world.day ? "done" : "ready";
  const told = storyOf(world, street, evening, away);
  const form = told && formOf(world, told, away);
  const before = form?.today;
  const words = state === "done" ? undefined : before;
  const comeback = form && "afterDays" in form ? undefined : comebackFor(world, evening, away);
  const errand = state === "done" ? errandOf(record, world) : undefined;
  const next = world.scripts.evenings.find((one) => one.evening === evening);
  const nextAbility = state === "done" ? next?.ability?.words : undefined;
  const { things, isEvening } = left ?? (before && lookBefore(before, street)) ?? {};
  const oneMore = left === null && isOneMoreLeft(record, world) ? visit : null;
  return {
    state,
    place: left?.place ?? before?.place ?? form?.place ?? "desk",
    ...(things !== undefined && things.length > 0 && { things }),
    ...(isEvening && { isEvening }),
    ...(open !== null && {
      open: {
        ...openToday(open),
        ...(words !== undefined && writtenFor(words, record)),
        ...(bigTalk?.comes === "tonight" && words?.withBigTalk),
        ...(comeback?.question !== undefined && { question: comeback.question }),
      },
    }),
    ...(errand !== undefined && { errand }),
    ...(nextAbility !== undefined && { nextAbility }),
    ...(left !== null && { left: leftTalk(left) }),
    ...(oneMore !== null && { oneMoreLeft: leftTalk(oneMore) }),
    ...(bigTalk !== undefined && { bigTalk }),
    ...(told === undefined && { isAllTold: true }),
    ...(away >= daysUntilComeback && { away: away < 21 ? "a-week" : "three-weeks" }),
  };
}

/** The day of `world` is the day of the visit that you ask about. */
export type AheadOptions = Pick<StartOptions, "record" | "world" | "learnNow">;

/**
 * Every clip that the next visit can play, whatever its length is and whatever chance says, and those of the story after
 * it. Without the second ones a visit without a signal can't say what stays open. Load them while there is a signal.
 */
export function clipsAhead(ahead: AheadOptions): readonly Clip[] {
  const keys = visitLengths.flatMap((minutes) => {
    const options = { ...ahead, minutes, random: () => 0 };
    return [startEvening(options), startOneMore(options)].flatMap(({ visit }) =>
      Object.keys(visit?.leastTimes ?? {}),
    );
  });
  const now = withOwed(ahead);
  const after = visitLengths.flatMap((minutes) => {
    const shop = openShop({ ...now, minutes, random: () => 0 }, now.world.evening);
    return nextStory(shop)?.clips.map(clipKey) ?? [];
  });
  return [...new Set([...keys, ...after])].map(clipOfKey);
}

/** Whether the next visit tells the story in every length, with what can be played in this world. */
export function canTellStory(ahead: AheadOptions): boolean {
  return visitLengths.every((minutes) => {
    const { visit } = startEvening({ ...ahead, minutes, random: () => 0, isAnew: true });
    return visit !== null && (visit.tellsStory || visit.between !== null);
  });
}

/**
 * All that is said in a Big Talk, in its order, for "Hear it all once more" and for *My Days*. Empty while a line that
 * the talk can't do without isn't recorded. `afterMissedInTalk` notes a word that the Learner missed in their own lines.
 */
export function wholeTalk(
  record: TalkRecord,
  world: TalkWorld,
  id: BigTalkAhead["id"],
): readonly LineOfTalk[] {
  const talk = world.scripts.bigTalks.find((one) => one.id === id);
  const shop = openShop({ record, world, minutes: 3, random: () => 0 }, world.evening);
  const turns = (talk && compileBigTalk(shop, talk)) ?? [];
  let where = talk?.place;
  let hasMoved = false;
  let since: string | undefined;
  return turns.flatMap((turn): readonly LineOfTalk[] => {
    if (turn.is === "place") {
      hasMoved ||= turn.place !== where;
      where = turn.place;
    }
    if (turn.is === "story" && hasMoved) {
      since = turn.sentence.text;
      hasMoved = false;
    }
    if (turn.is !== "voice" && turn.is !== "line") return [];
    const before = since !== undefined && { since };
    since = undefined;
    return turn.is === "voice"
      ? [{ clip: { line: turn.line, voice: turn.voice }, by: turn.who, ...before }]
      : [{ clip: { line: turn.use.line, voice: world.voice }, ...before }];
  });
}

export interface LineOfTalk {
  readonly clip: Clip;
  /** Missing for the Learner. */
  readonly by?: Speaker;
  /** What happened before it, where the talk went to another place: "The food comes, and you try it." */
  readonly since?: string;
}

export type WorldBeforeLines = Omit<TalkWorld, "library">;

/** Every line that a visit could need: give them to `loadTalkLines`, and build the library from what it gives. */
export function linesToLoad(ahead: LinesAhead): readonly LineId[] {
  const { record, world, learnNow = [] } = ahead;
  const { lastLine, today } = record.street;
  return [
    ...new Set([
      ...linesIn(world.scripts).map(({ line }) => line),
      ...Object.values(world.ownLines ?? {}),
      ...world.memory.due(),
      ...(world.saved ?? []),
      ...learnNow,
      ...(lastLine === null ? [] : [lastLine]),
      ...today.lines.map(({ line }) => line),
      ...Object.keys(record.visit?.leastTimes ?? {}).map((key) => clipOfKey(key).line),
      ...record.owed.flatMap(linesInFact),
    ]),
  ];
}

export interface LinesAhead extends Pick<StartOptions, "record" | "learnNow"> {
  readonly world: WorldBeforeLines;
}

function linesInFact(fact: Fact): readonly LineId[] {
  return fact.kind === "my-day"
    ? [fact.answer.line ?? [], fact.questionLine ?? [], fact.more ?? []].flat()
    : [];
}

function openToday({ question, recap, last, said }: Open): OpenToday {
  return { question, recap, last: last ?? recap, ...(said !== null && { said }) };
}

function writtenFor(
  { question, last, said }: BeforeVisit,
  { street }: TalkRecord,
): Omit<OpenToday, "recap"> {
  const line = typeof said === "object" ? street.answers[said.id]?.line : said;
  return line === undefined
    ? { question, last: last.replace(/:$/, ".") }
    : { question, last, said: line };
}

function lookBefore(
  { things = [], isEvening = false }: BeforeVisit,
  { answers }: TalkRecord["street"],
): Look {
  if (!("ways" in things)) return { things, isEvening };
  const { choice, ways } = things;
  return { things: ways[answers[choice]?.id ?? ""] ?? ways["unknown"] ?? [], isEvening };
}

function errandOf({ street }: TalkRecord, { scripts, memory }: TalkWorld): ErrandCard | undefined {
  const { open, errand } = street;
  const evening = scripts.evenings.find((one) => one.evening === open?.evening);
  const opens = evening === undefined || evening.opens === "nothing" ? undefined : evening.opens;
  const card = scripts.errands.find(({ id }) => id === errand)?.card ?? opens?.errand;
  return card === undefined || memory.knownLine(card.line).isNew ? undefined : card;
}

function leftTalk({ rest, lastTurn, to }: Visit): LeftTalk {
  const seconds = secondsIn(rest.flatMap(({ turns }) => turns));
  const isToThem = to !== null && lastTurn?.to?.id === to.id;
  return {
    minutes: Math.ceil((seconds + 1) / 60),
    ...(to !== null && { to }),
    ...(isToThem && { line: lastTurn.line }),
    ...(isToThem && lastTurn.means !== undefined && { means: lastTurn.means }),
  };
}

function secondsIn(turns: readonly Planned[]): number {
  return turns.reduce((sum, turn) => {
    if (turn.is === "exchange") return sum + secondsIn(turn.turns);
    if (turn.is === "ways") return sum + secondsIn(Object.values(turn.ways)[0] ?? []);
    return sum + (secondsOfTurn[turn.is] ?? 0);
  }, 0);
}

function bigTalkAhead(record: TalkRecord, world: TalkWorld): BigTalkAhead | undefined {
  const { world: now } = withOwed({ record, world });
  const { evening } = now;
  const shop = openShop({ record, world: now, minutes: 3, random: () => 0 }, evening);
  const talks = bigTalksAhead(now);
  const waiting = talks.find((talk) => talk.evening < evening && canBeHeld(shop, talk));
  const talk = waiting ?? talks.find((one) => one.evening >= evening) ?? talks[0];
  if (talk === undefined) return undefined;
  const lines = linesOfTalk(shop, talk);
  const missing = lines.filter((line) => world.memory.knownLine(line).isNew);
  const isNear = missing.length > 0 && missing.length <= 2 && talk.evening <= evening + 1;
  const isTonight = talk.evening === evening && !shop.isBack && canBeHeld(shop, talk);
  return {
    id: talk.id,
    title: talk.title,
    has: lines.length - missing.length,
    of: lines.length,
    missing,
    comes: waiting === undefined ? (isTonight ? "tonight" : "later") : "waiting",
    ...(isNear && { soon: talk.soon }),
  };
}

const secondsOfTurn: Readonly<Partial<Record<Planned["is"], number>>> = {
  story: 3,
  words: 3,
  voice: 4,
  line: 9,
  choice: 5,
  day: 15,
  plate: 15,
};
