import { voices, type Clip, type Voice } from "@streetthai/content";
import type { ClipAttempt, PipelineAdapters, Speech } from "./adapters.ts";
import type { EarlierReport } from "./parse/item-report.ts";
import { LoudnessReportError } from "./parse/loudness.ts";
import { settleAll } from "./settle.ts";
import { saysTheSame } from "./transcript.ts";

/** Clips are mastered to this integrated loudness, in LUFS. */
export const targetLufs = -16;

/** Largest accepted distance from `targetLufs`, in LU. */
export const lufsTolerance = 0.5;

export interface Voicing {
  readonly adapters: PipelineAdapters;
  readonly maxAttempts: number;
  /** Collects every take, earlier ones included, by clip name. */
  readonly takes: Record<string, readonly ClipAttempt[]>;
  /** Takes from a run that did not finish. A good one is used again; new takes get new seeds. */
  readonly earlierTakes: EarlierReport["takes"];
}

/** Thrown when a line has no passing take after the allowed attempts. */
export class ClipRejectedError extends Error {
  constructor(name: string) {
    super(`No take of ${name} passed its checks.`);
    this.name = "ClipRejectedError";
  }
}

/** Gives each voice's line a passing clip. A line that already has one keeps it. */
export async function voiceLines<Line extends VoicedLine>(
  name: string,
  lines: Partial<Record<Voice, Line>>,
  voicing: Voicing,
): Promise<Record<Voice, Line>> {
  const [male, female] = await settleAll(
    voices.map(async (voice) => {
      const line = lines[voice];
      if (line === undefined) throw new ClipRejectedError(`${name}-${voice}`);
      return line.clip === undefined
        ? { ...line, clip: await makeClip(`${name}-${voice}`, line.thai, voice, voicing) }
        : line;
    }),
  );
  if (male === undefined || female === undefined) throw new ClipRejectedError(name);
  return { male, female };
}

async function makeClip(
  name: string,
  thai: string,
  voice: Voice,
  { adapters, maxAttempts, takes, earlierTakes }: Voicing,
): Promise<Clip> {
  const url = `clips/${name}.mp3`;
  const attempts = [...(earlierTakes[name] ?? [])];
  takes[name] = attempts;
  const lastTake = attempts.at(-1);
  if (lastTake?.thai === thai && lastTake.problems.length === 0) return { url, source: "preview" };
  for (let tries = 0; tries < maxAttempts; tries += 1) {
    const seed = attempts.length + 1;
    const speech = await adapters.speak(thai, voice, seed);
    const { mp3, ...take } = await judgeTake(thai, speech.mp3, adapters);
    attempts.push({ seed, thai, credits: speech.credits, ...take });
    if (take.problems.length === 0) {
      await adapters.save(url, mp3);
      return { url, source: "preview" };
    }
    await adapters.save(`rejected/${name}-${seed}.mp3`, mp3);
  }
  throw new ClipRejectedError(name);
}

async function judgeTake(
  thai: string,
  spoken: Uint8Array,
  adapters: PipelineAdapters,
): Promise<JudgedTake> {
  try {
    const { mp3, lufs, durationMs } = await adapters.master(spoken);
    const transcript = await adapters.transcribe(mp3);
    const problems = [
      ...(saysTheSame(thai, transcript) ? [] : ["The transcript differs from the Thai."]),
      ...(Math.abs(lufs - targetLufs) <= lufsTolerance ? [] : [`The clip is at ${lufs} LUFS.`]),
    ];
    return { mp3, transcript, lufs, durationMs, problems };
  } catch (error) {
    if (!(error instanceof LoudnessReportError)) throw error;
    const problems = ["The clip is silent."];
    return { mp3: spoken, transcript: null, lufs: null, durationMs: null, problems };
  }
}

type JudgedTake = Omit<ClipAttempt, "seed" | "thai" | "credits"> & Pick<Speech, "mp3">;

interface VoicedLine {
  readonly thai: string;
  readonly clip?: Clip | undefined;
}
