/** A pause inside a clip, in seconds. */
export interface Pause {
  readonly start: number;
  readonly end: number;
}

/** Reads the pauses that ffmpeg's `silencedetect` filter prints in its log. */
export function parsePauses(log: string): readonly Pause[] {
  const found = log.matchAll(/silence_start: (-?[\d.]+)[\s\S]*?silence_end: ([\d.]+)/gu);
  return [...found].map(([, start, end]) => ({ start: Number(start), end: Number(end) }));
}
