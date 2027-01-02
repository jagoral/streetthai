import {
  addCheck,
  checkResults,
  inOrderOfReturn,
  standingOf,
  withDaysMet,
  type CheckResult,
  type LineChecks,
  type LineSteps,
  type MetLine,
} from "@streetthai/progress";
import type { SettingStorage } from "../../audio/click-sounds-setting.ts";
import type { LocalDay, MetDaysStore } from "../old-lines/met-days.ts";
import { currentLineId } from "./line-ids.ts";
import { metLinesIn, joinLines, keptLines, lineChecksKey, type KeptLines } from "./kept-lines.ts";

/**
 * Remembers how well the Learner can say each line, and when it should come back. `sync/area-stores.ts` decides what of
 * it goes to the account.
 */
export interface LineMemory {
  /** What is known now. What was read stays as it is when a check is noted after it, so read again then. */
  read(): KnownLines;
  /**
   * Notes how a check of a line went on a day, which is today unless it is said. To note the same one twice changes
   * nothing. `standingOf` in `@streetthai/progress` says what follows from it. After `unsaid` the line is due at once,
   * unless another check of the day counts more. When the browser refuses to write, the check counts until the app closes.
   */
  record(id: string, result: CheckResult, day?: LocalDay): void;
}

/** How well the Learner knows the lines at one moment. */
export interface KnownLines {
  /** Any line has an answer, also one that the Learner has never met. */
  knownLine(id: string): KnownLine;
  /**
   * The ids of the lines that should come back today: who waits longest first, and after seven days away or more the
   * strongest first. Lines that were met on two days or more and never checked stand behind the others. Ask once at the
   * start of a visit: a line that is noted as `unsaid` in it is still in this list, and would be asked again and again.
   */
  due(): readonly string[];
  /** Every line that a talk has asked for, whatever came of it. */
  asked(): readonly AskedLine[];
  /** The lines that a talk asked for today. */
  checkedToday(): readonly CheckedLine[];
}

export interface CheckedLine {
  readonly id: string;
  /** The heaviest one of today. */
  readonly result: CheckResult;
  /** No talk asked for it before today, and it did not count as known. */
  readonly isNew: boolean;
}

export interface AskedLine {
  readonly id: string;
  /** On how many different days it was passed. A day on which it was also unsure or failed is none of them. */
  readonly passedOn: number;
  /** The last day on which a talk asked for it. */
  readonly last: string;
}

export interface KnownLine {
  readonly steps: LineSteps;
  /** Whether it should come back today. */
  readonly isDue: boolean;
  /** True until the first check, also for a line that was heard on one day. One that was heard on more days is known. */
  readonly isNew: boolean;
  /** A check has planned its return. Otherwise it was only heard, and waits for a free place. */
  readonly isChecked: boolean;
}

export function createLineMemory(
  openStorage: () => SettingStorage,
  metDays: Pick<MetDaysStore, "read" | "today" | "daysAway">,
): LineMemory {
  let kept: KeptLines = new Map();
  let text: string | null = null;
  let unsaved: KeptLines = new Map();

  function lines(): KeptLines {
    try {
      const now = openStorage().getItem(lineChecksKey);
      if (now !== text) kept = keptLines(now);
      text = now;
    } catch {
      return joinLines(kept, unsaved);
    }
    return joinLines(kept, unsaved);
  }

  return {
    read() {
      const today = metDays.today();
      return knownLines(lines(), metLinesIn(metDays.read(), today), today, metDays.daysAway());
    },
    record(anyId, result, day) {
      const id = currentLineId(anyId);
      const today = metDays.today();
      const before = lines();
      const line = withDaysMet(before.get(id), metLinesIn(metDays.read(), today).get(id));
      const next = new Map([...before, [id, addCheck(line, result, day ?? today)]]);
      try {
        openStorage().setItem(lineChecksKey, JSON.stringify([...next]));
        unsaved = new Map();
      } catch {
        unsaved = next;
      }
    },
  };
}

function knownLines(
  lines: KeptLines,
  met: ReadonlyMap<string, MetLine>,
  today: string,
  daysAway = Infinity,
): KnownLines {
  const standing = (id: string) => standingOf(withDaysMet(lines.get(id), met.get(id)), today);
  return {
    knownLine(anyId) {
      const id = currentLineId(anyId);
      const line = standing(id);
      if (line === undefined) return { steps: 0, isDue: false, isNew: true, isChecked: false };
      const { steps, dueOn } = line;
      return { steps, isDue: dueOn <= today, isNew: false, isChecked: lines.has(id) };
    },
    due() {
      const all = [...new Set([...lines.keys(), ...met.keys()])].flatMap((id) => {
        const line = standing(id);
        return line === undefined ? [] : [{ ...line, id, isChecked: lines.has(id) }];
      });
      const away = Math.min(daysAway, daysSinceCheckBeforeToday(lines, today));
      return inOrderOfReturn(all, today, away).map(({ id }) => id);
    },
    asked: () =>
      [...lines].flatMap(([id, line]) => {
        const last = lastCheck(line);
        const isPassed = (day: string) => !line.unsure.includes(day) && !line.failed.includes(day);
        return last === undefined
          ? []
          : [{ id, passedOn: line.passed.filter(isPassed).length, last }];
      }),
    checkedToday: () =>
      [...lines].flatMap(([id, line]) => {
        const result = checkResults.findLast((one) => line[one].includes(today));
        if (result === undefined) return [];
        const before = withDaysMet(line, met.get(id))?.before.length ?? 0;
        const isFirst = checkResults.every((one) => line[one].every((day) => day === today));
        return [{ id, result, isNew: isFirst && before === 0 }];
      }),
  };
}

function lastCheck(line: LineChecks): string | undefined {
  return checkResults
    .flatMap((result) => line[result])
    .toSorted()
    .at(-1);
}

function daysSinceCheckBeforeToday(lines: KeptLines, today: string): number {
  const last = [...lines.values()]
    .flatMap((line) => checkResults.flatMap((result) => line[result]))
    .reduce((latest, day) => (day < today && day > latest ? day : latest), "");
  return last === "" ? Infinity : (Date.parse(today) - Date.parse(last)) / dayLength;
}

const dayLength = 86_400_000;
