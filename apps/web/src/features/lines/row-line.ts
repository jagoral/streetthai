import { voices, type PhraseLine, type Voice } from "@streetthai/content";
import type { TalkLines } from "@streetthai/content";

/** What a row needs of one recorded line to show and to play it. */
export type HeardLine = Pick<PhraseLine, "thai" | "syllables" | "clip">;

/** A line as a page carries it, in both voices. */
export interface StoredLine {
  readonly id: string;
  readonly meaning: string;
  readonly lines: Readonly<Record<Voice, HeardLine>>;
}

/** A line in a list. Without `heard` its recording is not here yet, or cannot come without a signal. */
export interface RowLine {
  readonly id: string;
  readonly meaning: string;
  readonly heard: HeardLine | undefined;
}

/** The part of a line that a list needs, so that a page carries no more. */
export function storedLine({ id, meaning, lines }: StoredLine): StoredLine {
  return {
    id,
    meaning,
    lines: { male: heardLine(lines.male), female: heardLine(lines.female) },
  };
}

/** A line that is no phrase of its own, in the voice of the Learner, or in the other one when only that is recorded. */
export function looseLine(lines: TalkLines, id: string, voice: Voice): RowLine | undefined {
  const spoken = [voice, ...voices].flatMap((one) => lines.find(id, one) ?? [])[0];
  return spoken && { id, meaning: spoken.meaning, heard: heardLine(spoken.spoken) };
}

function heardLine({ thai, syllables, clip }: HeardLine): HeardLine {
  return clip === undefined ? { thai, syllables } : { thai, syllables, clip };
}
