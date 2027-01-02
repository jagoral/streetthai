import { talkLineMeanings } from "@streetthai/content/talk-lines";
import {
  addCheck,
  inOrderOfReturn,
  standingOf,
  type CheckResult,
  type LineChecks,
} from "@streetthai/progress";
import {
  afterMove,
  momentNow,
  settleFacts,
  startEvening,
  talkToday,
  type Clip,
  type KnownLine,
  type LineId,
  type LineMemory,
  type Minutes,
  type Moment,
  type MomentOf,
  type Move,
  type TalkLibrary,
  type TalkRecord,
} from "../index.ts";
import type { Scripts } from "../write.ts";
import { dayAfter, newRecord } from "./world.ts";

export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const rests = [1, 3, 8, 21, 55, 55] as const;

export function keepLines() {
  const lines = new Map<LineId, LineChecks>();
  let lastOn = 0;

  return {
    size: () => lines.size,
    record(line: LineId, result: CheckResult, on: number): void {
      lines.set(line, addCheck(lines.get(line), result, dayAfter(on)));
      lastOn = Math.max(lastOn, on);
    },
    on(on: number): LineMemory {
      const today = dayAfter(on);
      const known = new Map(
        [...lines].flatMap(([id, checks]) => {
          const standing = standingOf(checks, today);
          return standing === undefined
            ? []
            : [[id, { ...standing, id, isChecked: true }] as const];
        }),
      );
      const due = inOrderOfReturn([...known.values()], today, Math.max(0, on - lastOn));
      return {
        knownLine(line): KnownLine {
          const one = known.get(line);
          if (one === undefined) return { steps: 0, isDue: false, isNew: true, isChecked: false };
          const { steps, dueOn, isChecked } = one;
          return { steps, isDue: dueOn <= today, isNew: false, isChecked };
        },
        due: () => due.map(({ id }) => id),
      };
    },
  };
}

interface Remembered {
  readonly since: number;
  readonly passedOn: number;
  readonly level: number;
}

interface Today {
  readonly on: number;
  readonly has: boolean;
  readonly claims: boolean;
}

function hiddenMemory(chance: () => number) {
  const lines = new Map<LineId, Remembered>();
  const today = new Map<LineId, Today>();

  function chanceToHave(line: LineId, on: number): number {
    const kept = lines.get(line);
    if (kept === undefined) return 0;
    const atReturn = kept.level === 0 ? stillHasNewLine : stillHasRecalledLine;
    return atReturn ** ((on - kept.since) / (rests[kept.level] ?? 55));
  }

  return {
    now(line: LineId, on: number): Today {
      const drawn = today.get(line);
      if (drawn?.on === on) return drawn;
      const has = chance() < chanceToHave(line, on);
      const now = { on, has, claims: has || chance() < saysItAnyway };
      today.set(line, now);
      return now;
    },
    sees(line: LineId, on: number, had: boolean): void {
      const kept = lines.get(line);
      const isReturn = kept !== undefined && on - kept.passedOn >= (rests[kept.level] ?? 55);
      const level = had && kept !== undefined ? kept.level + Number(isReturn) : 0;
      const passedOn = had && kept !== undefined && !isReturn ? kept.passedOn : on;
      lines.set(line, { since: on, passedOn, level: Math.min(level, 5) });
      today.set(line, { on, has: true, claims: true });
    },
    couldSay: (on: number) =>
      [...lines.keys()].reduce((sum, line) => sum + chanceToHave(line, on), 0),
  };
}

const stillHasNewLine = 0.64;
const stillHasRecalledLine = 0.82;
const noticesWhetherItIsRight = 0.6;
const saysItAnyway = 0.25;

export interface Course {
  readonly scripts: Scripts;
  readonly library: TalkLibrary;
  readonly minutes: Minutes;
  readonly comesOn: (day: number) => boolean;
  readonly days: number;
  readonly silence?: number;
  readonly isSilent?: boolean;
  readonly voice?: Clip["voice"];
  readonly watch?: (moment: Moment, day: number, evening: number) => void;
  readonly plan?: (record: TalkRecord, day: number, evening: number) => void;
  readonly after?: (owed: TalkRecord["owed"], before: LineMemory, day: number) => void;
}

export interface DayOfCourse {
  readonly day: number;
  readonly met: number;
  readonly due: number;
  readonly couldSay: number;
  readonly seconds: number | undefined;
  readonly isBigTalk: boolean;
  readonly hasOneWaiting: boolean;
  readonly evening: number;
}

export function walkCourse(course: Course, seed: number): readonly DayOfCourse[] {
  const chance = seeded(seed);
  const memory = keepLines();
  const hidden = hiddenMemory(chance);
  const held = new Set<string>();
  const walked: DayOfCourse[] = [];
  let record: TalkRecord = newRecord;
  let evening = 1;
  for (let day = 0; day < course.days; day += 1) {
    const time = { seconds: 0, isBigTalk: false, hasOneWaiting: false };
    const due = memory.on(day).due().length;
    if (course.comesOn(day)) {
      const date = dayAfter(day);
      const world = {
        scripts: course.scripts,
        library: course.library,
        memory: memory.on(day),
        evening,
        held,
        day: date,
        voice: course.voice ?? "female",
      } as const;
      const { minutes, isSilent = false } = course;
      record = startEvening({ record, world, minutes, random: chance, isSilent });
      course.plan?.(record, day, evening);
      for (;;) {
        const moment = momentNow(record);
        if (moment === undefined) break;
        course.watch?.(moment, day, evening);
        time.seconds += secondsOf(moment, course.library);
        time.isBigTalk ||= "beat" in moment && moment.beat === "big-talk";
        const move = moveOf(moment, day);
        if (move === undefined) break;
        record = afterMove(record, move, date);
      }
      course.after?.(record.owed, world.memory, day);
      for (const fact of record.owed) {
        if (fact.kind === "line") memory.record(fact.line, fact.result, day);
        if (fact.kind === "evening") evening = Math.max(evening, fact.evening + 1);
        if (fact.kind === "big-talk") held.add(fact.talk);
      }
      record = settleFacts(record, record.owed);
      const after = { ...world, memory: memory.on(day), evening, held };
      time.hasOneWaiting = talkToday(record, after).bigTalk?.comes === "waiting";
    }
    walked.push({
      day,
      met: memory.size(),
      due,
      couldSay: hidden.couldSay(day),
      ...time,
      seconds: course.comesOn(day) ? time.seconds : undefined,
      evening,
    });
  }
  return walked;

  function choiceOf({ toChoose = [], line, cannotTalk }: MomentOf<"speak">, day: number): Move {
    const isFound = hidden.now(line, day).has || chance() < 0.5;
    return toChoose.find(({ clip }) => (clip.line === line) === isFound)?.press ?? cannotTalk;
  }

  function moveOf(moment: Moment, day: number): Move | undefined {
    switch (moment.kind) {
      case "story":
        return moment.goOn;
      case "say-after":
        return { ...moment.said, ms: 2000 };
      case "grow":
        hidden.sees(moment.clip.line, day, false);
        return { ...moment.said, ms: 2000 };
      case "speak": {
        const isQuiet = chance() < (course.silence ?? 0);
        if (moment.belief !== undefined && moment.letPass !== undefined) {
          const sees = hidden.now(moment.line, day).has || chance() < noticesWhetherItIsRight;
          if (sees === moment.belief.isRight) return moment.letPass;
        }
        const isAlone = hidden.now(moment.line, day).claims || moment.helped !== "none";
        if (!isAlone && moment.help !== undefined) return moment.help;
        return isQuiet || course.isSilent === true
          ? choiceOf(moment, day)
          : { ...moment.said, ms: 2000 };
      }
      case "line": {
        const { has, claims } = hidden.now(moment.clip.line, day);
        hidden.sees(moment.clip.line, day, has);
        return claims || !moment.asksForMissed ? moment.goOn : { ...moment.missed, word: 0 };
      }
      case "choice":
        return oneOf(moment.options, chance)?.press;
      case "your-day": {
        const one = oneOf([...moment.pictures, ...moment.sentences], chance);
        return oneOf(one?.kinds ?? [], chance)?.press ?? one?.press;
      }
      case "done":
        return undefined;
    }
  }
}

export function secondsOf(moment: Moment, library: TalkLibrary): number {
  const clip = ({ line, voice }: Clip) => (library.lengthOf({ line, voice })?.ms ?? 1700) / 1000;
  const told = moment.told.reduce(
    (sum, one) =>
      sum +
      (one.is === "sentence"
        ? read(one.text)
        : one.is === "own-word"
          ? 2
          : clip(one.clip) + (one.showsMeaning ? meaning(one.clip.line) : 0)),
    0,
  );
  switch (moment.kind) {
    case "story":
      return told + tap;
    case "grow": {
      const length = clip(moment.clip);
      return told + meaning(moment.clip.line) + length / 0.75 + length + 2 + length * 1.5;
    }
    case "say-after": {
      const length = moment.clip === undefined ? 1.2 : clip(moment.clip);
      return told + length * 2.5 + tap;
    }
    case "speak": {
      const own = clip({ line: moment.line, voice: "female" }) * 1.5;
      if (moment.helped !== "none") return meaning(moment.line) + tap + own;
      return told + (moment.showsMeaning ? meaning(moment.line) + 2 : 3.5) + own;
    }
    case "line":
      return told + clip(moment.clip) + (moment.asksForMissed ? 2 : 0.35);
    case "choice":
      return (
        told +
        read(moment.asks) +
        moment.options.reduce(
          (sum, { words, line }) => sum + (words === undefined ? meaning(line ?? "") : read(words)),
          1.5,
        )
      );
    case "your-day":
      return told + 4.5;
    case "done":
      return 5;
  }
}

function oneOf<Option>(options: readonly Option[], chance: () => number): Option | undefined {
  return options[Math.floor(chance() * options.length)];
}

function read(text: string): number {
  return text.length / 15;
}

function meaning(line: LineId): number {
  return read(meanings[line] ?? "Have you eaten yet?");
}

const tap = 0.7;
const meanings: Readonly<Record<string, string>> = talkLineMeanings;
