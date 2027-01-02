import type { LocalDay } from "../old-lines/met-days.ts";

/**
 * The lines that the Learner said aloud today, so that *Today* never claims it of a line that they only tapped. A check
 * counts the same either way. Nothing of it is stored: after a reload the page says that they know the line.
 */
export interface SpokenToday {
  note(line: string): void;
  has(line: string): boolean;
}

export function createSpokenToday(today: () => LocalDay): SpokenToday {
  let day = today();
  let lines = new Set<string>();
  const now = () => {
    if (day === today()) return lines;
    day = today();
    lines = new Set();
    return lines;
  };
  return {
    note: (line) => void now().add(line),
    has: (line) => now().has(line),
  };
}
