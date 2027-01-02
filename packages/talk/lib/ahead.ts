import { nextStory } from "./ending.ts";
import type { Clip, LineId } from "./lines.ts";
import type { Place, Speaker } from "./people.ts";
import {
  bigTalksAhead,
  canBeHeld,
  isLeft,
  linesOfTalk,
  nextEvening,
  openShop,
  startEvening,
  startOneMore,
  withOwed,
  type StartOptions,
} from "./plan.ts";
import type { TalkRecord } from "./record.ts";
import { linesIn } from "./script-lines.ts";
import { daysAway, daysUntilComeback, openBefore, storyOf } from "./story.ts";
import { clipKey, clipOfKey, visitLengths, type Open, type Planned, type Visit } from "./visit.ts";
import type { TalkWorld } from "./world.ts";
import { compileBigTalk } from "./written.ts";

export interface TalkToday {
  /**
   * `left`: `startEvening` goes on where the Learner left. `done`: they finished the one that began today. One more talk
   * that they left isn't here: `momentNow` still has it.
   */
  readonly state: "ready" | "left" | "done";
  readonly place: Place;
  /** Missing before the first Evening, and when nothing stays open. */
  readonly open?: OpenToday;
  /** There when the state is `left`. */
  readonly left?: LeftTalk;
  readonly bigTalk?: BigTalkAhead;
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

/** "You told Ploy: Not yet." */
export interface LeftTalk {
  /** "Go on, 2 minutes." */
  readonly minutes: number;
  readonly line?: LineId;
  readonly to?: Speaker;
}

/** The next Big Talk. The Learner has said `has` of its `of` lines. */
export interface BigTalkAhead {
  readonly id: string;
  readonly title: string;
  readonly has: number;
  readonly of: number;
  /** `tonight`: the next Evening of three or six minutes has it. `waiting`: `startOneMore` plays it. */
  readonly comes: "later" | "tonight" | "waiting";
}

export function talkToday(record: TalkRecord, world: TalkWorld): TalkToday {
  const { visit, street } = record;
  const evening = nextEvening(record, world);
  const away = daysAway(street, world);
  const left = isLeft(record, world) ? visit : null;
  const open = openBefore(world, street, evening);
  const bigTalk = bigTalkAhead(record, world);
  const state = left !== null ? "left" : street.doneOn === world.day ? "done" : "ready";
  const next = storyOf(world, street, evening, away)?.script.place;
  return {
    state,
    place: left?.place ?? next ?? "desk",
    ...(open !== null && { open: openToday(open) }),
    ...(left !== null && { left: leftTalk(left) }),
    ...(bigTalk !== undefined && { bigTalk }),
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
  const shop = openShop({ ...now, minutes: 3, random: () => 0 }, now.world.evening);
  const after = nextStory(shop)?.clips.map(clipKey) ?? [];
  return [...new Set([...keys, ...after])].map(clipOfKey);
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
  let hasMoved = false;
  let since: string | undefined;
  return turns.flatMap((turn, index): readonly LineOfTalk[] => {
    if (turn.is === "place") hasMoved = index > 0;
    if (turn.is === "story" && hasMoved) {
      since = turn.text;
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
    ]),
  ];
}

export interface LinesAhead extends Pick<StartOptions, "record" | "learnNow"> {
  readonly world: WorldBeforeLines;
}

function openToday({ question, recap, last, said }: Open): OpenToday {
  return { question, recap, last: last ?? recap, ...(said !== null && { said }) };
}

function leftTalk({ rest, lastTurn }: Visit): LeftTalk {
  const seconds = secondsIn(rest.flatMap(({ turns }) => turns));
  return {
    minutes: Math.ceil((seconds + 1) / 60),
    ...(lastTurn !== null && { line: lastTurn.line }),
    ...(lastTurn !== null && lastTurn.to !== null && { to: lastTurn.to }),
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
  const isTonight = talk.evening === evening && canBeHeld(shop, talk);
  return {
    id: talk.id,
    title: talk.title,
    has: lines.filter((line) => !world.memory.knownLine(line).isNew).length,
    of: lines.length,
    comes: waiting === undefined ? (isTonight ? "tonight" : "later") : "waiting",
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
