import type { SaidLine, StreetContent, StreetLineId } from "../street-content.ts";
import type { VoiceTimes } from "./tone-stroke.ts";

export interface ShownLine {
  readonly id: StreetLineId;
  readonly said: SaidLine;
  readonly times: VoiceTimes;
}

export function shownLine(line: HTMLElement, { lines }: StreetContent): ShownLine | undefined {
  const { line: id, voice } = line.dataset;
  if (id === undefined || !isLineId(id, lines)) return undefined;
  const { said: usual, other } = lines[id];
  const said = other !== undefined && other.voice === voice ? other : usual;
  return { id, said, times: timesOf(said) };
}

export function timesOf({ clip: { timing }, syllables }: SaidLine): VoiceTimes {
  if (timing !== undefined) return timing;
  const starts = syllables.map((_, index) => index * untimedSyllableSeconds);
  const ends = starts.map((start) => start + untimedSyllableSeconds);
  return { starts, ends, length: syllables.length * untimedSyllableSeconds };
}

export function openness(now: number, { starts, ends }: VoiceTimes): number {
  const at = starts.findLastIndex((start) => now >= start);
  const [start, end] = [starts[at], ends[at]];
  if (start === undefined || end === undefined || now > end) return 0;
  return Math.sin((Math.PI * (now - start)) / (end - start)) ** 0.6;
}

const untimedSyllableSeconds = 0.32;

function isLineId(id: string, lines: StreetContent["lines"]): id is StreetLineId {
  return id in lines;
}
