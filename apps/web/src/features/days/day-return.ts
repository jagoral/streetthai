import type { LineMemory } from "../daily-talk/line-memory.ts";
import type { LocalDay } from "../old-lines/met-days.ts";

export interface SaidDay {
  readonly line: string;
  readonly today: LocalDay;
  /** Whether the first word stood there before they said it. */
  readonly hadHelp: boolean;
}

/**
 * Counts a day that the Learner has said from memory as a return of its line, like one in a talk. It counts when the
 * line was due, or when nobody has asked for it today. So to say it again changes nothing, and nor does listening.
 */
export function noteReturn(memory: LineMemory, { line, today, hadHelp }: SaidDay): void {
  const known = memory.read();
  const last = known.asked().find(({ id }) => id === line)?.last;
  if (last !== undefined && last >= today && !known.knownLine(line).isDue) return;
  memory.record(line, hadHelp ? "unsure" : "passed");
}
