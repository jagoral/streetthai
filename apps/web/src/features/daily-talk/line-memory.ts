import {
  addCheck,
  checkResults,
  inOrderOfReturn,
  standingOf,
  withDaysMet,
  type CheckResult,
  type LineSteps,
  type MetLine,
} from "@streetthai/progress";
import type { SettingStorage } from "../../audio/click-sounds-setting.ts";
import type { MetDaysStore } from "../old-lines/met-days.ts";
import { currentLineId } from "./line-ids.ts";
import { metLinesIn, joinLines, keptLines, lineChecksKey, type KeptLines } from "./kept-lines.ts";

/**
 * Remembers how well the Learner can say each line, and when it should come back. Injected from the composition root
 * (`router.tsx`) through the router context key `lineMemory`. `sync/area-stores.ts` decides what of it goes to the
 * account.
 */
export interface LineMemory {
  /** What is known now. What was read stays as it is when a check is noted after it, so read again then. */
  read(): KnownLines;
  /**
   * Notes how a check of a line went today. `standingOf` in `@streetthai/progress` says what follows from it. After
   * `unsaid` the line is due at once, unless another check of the day counts more. When the browser refuses to write, the
   * check counts until the app closes.
   */
  record(id: string, result: CheckResult): void;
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
}

export interface KnownLine {
  readonly steps: LineSteps;
  /** Whether it should come back today. */
  readonly isDue: boolean;
  /** True until the first check, also for a line that was heard on one day. One that was heard on more days is known. */
  readonly isNew: boolean;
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
    record(anyId, result) {
      const id = currentLineId(anyId);
      const today = metDays.today();
      const before = lines();
      const line = withDaysMet(before.get(id), metLinesIn(metDays.read(), today).get(id));
      const next = new Map([...before, [id, addCheck(line, result, today)]]);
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
      const line = standing(currentLineId(anyId));
      if (line === undefined) return { steps: 0, isDue: false, isNew: true };
      return { steps: line.steps, isDue: line.dueOn <= today, isNew: false };
    },
    due() {
      const all = [...new Set([...lines.keys(), ...met.keys()])].flatMap((id) => {
        const line = standing(id);
        return line === undefined ? [] : [{ ...line, id, isChecked: lines.has(id) }];
      });
      const away = Math.min(daysAway, daysSinceCheckBeforeToday(lines, today));
      return inOrderOfReturn(all, today, away).map(({ id }) => id);
    },
  };
}

function daysSinceCheckBeforeToday(lines: KeptLines, today: string): number {
  const last = [...lines.values()]
    .flatMap((line) => checkResults.flatMap((result) => line[result]))
    .reduce((latest, day) => (day < today && day > latest ? day : latest), "");
  return last === "" ? Infinity : (Date.parse(today) - Date.parse(last)) / dayLength;
}

const dayLength = 86_400_000;
