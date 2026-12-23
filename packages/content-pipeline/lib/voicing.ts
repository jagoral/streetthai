import { voices, type Clip, type Voice } from "@streetthai/content";
import type { ClipAttempt, PipelineAdapters } from "./pipeline.ts";
import { saysTheSame } from "./transcript.ts";

/** Clips are mastered to this integrated loudness, in LUFS. */
export const targetLufs = -16;

/** Largest accepted distance from `targetLufs`, in LU. */
export const lufsTolerance = 0.5;

export interface Voicing {
  readonly adapters: PipelineAdapters;
  readonly maxAttempts: number;
  /** Collects every take, by clip name. */
  readonly takes: Record<string, readonly ClipAttempt[]>;
}

interface VoicedLine {
  readonly thai: string;
  readonly clip?: Clip | undefined;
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
  const [male, female] = await Promise.all(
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
  { adapters, maxAttempts, takes }: Voicing,
): Promise<Clip> {
  const attempts: ClipAttempt[] = [];
  takes[name] = attempts;
  while (attempts.length < maxAttempts) {
    const seed = attempts.length + 1;
    const speech = await adapters.speak(thai, voice, seed);
    const { mp3, lufs, durationMs } = await adapters.master(speech.mp3);
    const transcript = await adapters.transcribe(mp3);
    const problems = [
      ...(saysTheSame(thai, transcript) ? [] : ["The transcript differs from the Thai."]),
      ...(Math.abs(lufs - targetLufs) <= lufsTolerance ? [] : [`The clip is at ${lufs} LUFS.`]),
    ];
    attempts.push({ seed, thai, transcript, lufs, durationMs, credits: speech.credits, problems });
    if (problems.length === 0) {
      const url = `clips/${name}.mp3`;
      await adapters.save(url, mp3);
      return { url, source: "preview" };
    }
    await adapters.save(`rejected/${name}-${seed}.mp3`, mp3);
  }
  throw new ClipRejectedError(name);
}
