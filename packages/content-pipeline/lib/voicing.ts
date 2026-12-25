import type { Clip, Voice } from "@streetthai/content";
import type { ClipAttempt, RecordingAdapters, Speech } from "./adapters.ts";
import type { LinePlace, VoicedLine } from "./map-lines.ts";
import type { EarlierReport } from "./parse/item-report.ts";
import { LoudnessReportError } from "./parse/loudness.ts";
import { wordOpening } from "./data/thai-rules.ts";
import { saysItTwice, saysTheSame } from "./transcript.ts";

/** Clips are mastered to this integrated loudness, in LUFS. */
export const targetLufs = -16;

/** Largest accepted distance from `targetLufs`, in LU. */
export const lufsTolerance = 0.5;

export interface Voicing {
  readonly adapters: RecordingAdapters;
  readonly maxAttempts: number;
  /** Collects every take, earlier ones included, by clip name. */
  readonly takes: Record<string, readonly ClipAttempt[]>;
  /** Takes from a run that did not finish. A good one is used again; new takes get new seeds. */
  readonly earlierTakes: EarlierReport["takes"];
  /** A single word is said at the end of a short sentence, and only the word is kept. */
  readonly isWord?: boolean;
}

/** Thrown when a line has no passing take after the allowed attempts. */
export class ClipRejectedError extends Error {
  constructor(name: string) {
    super(`No take of ${name} passed its checks.`);
    this.name = "ClipRejectedError";
  }
}

/** Gives a line a passing clip. A line that already has one keeps it. */
export async function voiceLine<Line extends VoicedLine>(
  line: Line,
  { name, voice }: LinePlace,
  voicing: Voicing,
): Promise<Line> {
  if (line.clip !== undefined) return line;
  return { ...line, clip: await makeClip(name, line.thai, voice, voicing) };
}

async function makeClip(
  name: string,
  thai: string,
  voice: Voice,
  { adapters, maxAttempts, takes, earlierTakes, isWord = false }: Voicing,
): Promise<Clip> {
  const url = `clips/${name}.mp3`;
  const attempts = [...(earlierTakes[name] ?? [])];
  takes[name] = attempts;
  const lastTake = attempts.at(-1);
  if (lastTake?.thai === thai && lastTake.problems.length === 0) return { url, source: "preview" };
  for (let tries = 0; tries < maxAttempts; tries += 1) {
    const seed = attempts.length + 1;
    const speech = await adapters.speak(isWord ? inSentence(thai) : thai, voice, seed);
    const judge = isWord ? judgeWord : judgeTake;
    const { mp3, ...take } = await judge(thai, speech.mp3, adapters);
    attempts.push({ seed, thai, credits: speech.credits, ...take });
    if (take.problems.length === 0) {
      await adapters.save(url, mp3);
      return { url, source: "preview" };
    }
    await adapters.save(`rejected/${name}-${seed}.mp3`, mp3);
  }
  throw new ClipRejectedError(name);
}

/** Judges a take. Of one that says the line twice it judges the first half as well, and keeps it if it passes. */
async function judgeTake(
  thai: string,
  spoken: Uint8Array,
  adapters: RecordingAdapters,
): Promise<JudgedTake> {
  const whole = await listenTo(thai, spoken, adapters);
  if (whole.transcript === null || !saysItTwice(thai, whole.transcript)) return whole;
  const parts = await adapters.splitAtPause(whole.mp3);
  if (parts === undefined) return whole;
  const half = await listenTo(thai, parts.before, adapters);
  return half.problems.length === 0 ? { ...half, isFirstHalf: true } : whole;
}

function inSentence(word: string): string {
  return `${wordOpening} ... ${word}`;
}

/** Listens to the whole sentence, because nobody can tell one short word alone, and keeps what follows the pause. */
async function judgeWord(
  word: string,
  spoken: Uint8Array,
  adapters: RecordingAdapters,
): Promise<JudgedTake> {
  const sentence = await listenTo(inSentence(word), spoken, adapters);
  if (sentence.problems.length > 0) return sentence;
  const parts = await adapters.splitAtPause(sentence.mp3);
  if (parts === undefined) {
    return { ...sentence, problems: ["There is no pause before the word."] };
  }
  const { mp3, lufs, durationMs } = await adapters.master(parts.after);
  const { transcript } = sentence;
  return {
    mp3,
    transcript,
    lufs,
    durationMs,
    problems: loudnessProblems(lufs),
    isFromSentence: true,
  };
}

function loudnessProblems(lufs: number): readonly string[] {
  return Math.abs(lufs - targetLufs) <= lufsTolerance ? [] : [`The clip is at ${lufs} LUFS.`];
}

async function listenTo(
  thai: string,
  spoken: Uint8Array,
  adapters: RecordingAdapters,
): Promise<JudgedTake> {
  try {
    const { mp3, lufs, durationMs } = await adapters.master(spoken);
    const transcript = await adapters.transcribe(mp3);
    const problems = [
      ...(saysTheSame(thai, transcript) ? [] : ["The transcript differs from the Thai."]),
      ...loudnessProblems(lufs),
    ];
    return { mp3, transcript, lufs, durationMs, problems };
  } catch (error) {
    if (!(error instanceof LoudnessReportError)) throw error;
    const problems = ["The clip is silent."];
    return { mp3: spoken, transcript: null, lufs: null, durationMs: null, problems };
  }
}

type JudgedTake = Omit<ClipAttempt, "seed" | "thai" | "credits"> & Pick<Speech, "mp3">;
