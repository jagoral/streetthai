import { particleScript, type Clip, type Voice } from "@streetthai/content";
import type { Alignment, ClipAttempt, RecordingAdapters, Speech } from "./adapters.ts";
import type { LinePlace, VoicedLine } from "./map-lines.ts";
import type { EarlierReport } from "./parse/item-report.ts";
import { LoudnessReportError } from "./parse/loudness.ts";
import { otherWordOpenings, spokenSpellings, wordOpening } from "./data/thai-rules.ts";
import { saysTheSame } from "./transcript.ts";

/** Clips are mastered to this integrated loudness, in LUFS. */
export const targetLufs = -16;

/** Largest accepted distance from `targetLufs`, in LU. */
export const lufsTolerance = 0.5;

export interface Voicing {
  readonly adapters: RecordingAdapters;
  readonly maxAttempts: number;
  /** Collects every take, earlier ones included, by clip name. */
  readonly takes: Record<string, readonly ClipAttempt[]>;
  /** Called after every take, once its sound is saved, so that a run that ends early loses none. */
  readonly keepTakes: () => Promise<void>;
  /** Takes from a run that did not finish. A good one is used again; new takes get new seeds. */
  readonly earlierTakes: EarlierReport["takes"];
  /** Clips asked for again by name. An earlier take never stands in for them. */
  readonly retakes?: readonly string[];
  /** One or two syllables of a word are said at the end of a sentence, and only they are kept. */
  readonly isWord?: boolean;
}

/** Thrown when a line has no passing take after the allowed attempts. */
export class ClipRejectedError extends Error {
  constructor(name: string) {
    super(`No take of ${name} passed its checks.`);
    this.name = "ClipRejectedError";
  }
}

/** Whether an earlier run left a clip of exactly this Thai that passed, which is used again for nothing. */
export function hasGoodTake(takes: EarlierReport["takes"][string], thai: string): boolean {
  const last = takes.at(-1);
  return last?.thai === thai && last.problems.length === 0;
}

/** Gives a line a passing clip. A line that already has one keeps it. */
export async function voiceLine<Line extends VoicedLine>(
  line: Line,
  { name, voice }: LinePlace,
  voicing: Voicing,
): Promise<Line> {
  if (line.clip !== undefined) return line;
  return { ...line, clip: await makeClip(name, line, voice, voicing) };
}

async function makeClip(
  name: string,
  { thai, syllables }: VoicedLine,
  voice: Voice,
  { adapters, maxAttempts, takes, keepTakes, earlierTakes, retakes = [], isWord = false }: Voicing,
): Promise<Clip> {
  const url = `clips/${name}.mp3`;
  const attempts = [...(earlierTakes[name] ?? [])];
  takes[name] = attempts;
  const isRetake = retakes.includes(name);
  const standsAlone =
    !isWord || (!otherWordOpenings.has(thai) && syllables.length > (endsPolitely(thai) ? 1 : 2));
  if (!isRetake && hasGoodTake(attempts, thai)) return { url, source: "preview" };
  for (let tries = 0; tries < maxAttempts; tries += 1) {
    const seed = (attempts.at(-1)?.seed ?? (isRetake ? maxAttempts : 0)) + 1;
    const speech = await adapters.speak(
      standsAlone ? thai : inSentence(spokenWord(thai)),
      voice,
      seed,
    );
    const judge = standsAlone ? listenTo : judgeWord;
    const { mp3, ...take } = await judge(thai, speech.mp3, adapters);
    const isGood = take.problems.length === 0;
    await adapters.save(isGood ? url : `rejected/${name}-${seed}.mp3`, mp3);
    attempts.push({ seed, thai, credits: speech.credits, ...take });
    await keepTakes();
    if (isGood) return { url, source: "preview" };
  }
  throw new ClipRejectedError(name);
}

function endsPolitely(thai: string): boolean {
  return Object.values(particleScript).some((particle) => thai.endsWith(particle));
}

function inSentence(word: string): string {
  return `${otherWordOpenings.get(word) ?? wordOpening} ... ${word}`;
}

/** A single word as the voice must read it. */
function spokenWord(word: string): string {
  return spokenSpellings.get(word) ?? word;
}

/** Listens to the whole sentence, because nobody can tell one short word alone, and keeps the word. */
async function judgeWord(
  word: string,
  spoken: Uint8Array,
  adapters: RecordingAdapters,
): Promise<JudgedTake> {
  const sentence = await listenTo(inSentence(word), spoken, adapters);
  if (sentence.problems.length > 0) return sentence;
  const read = spokenWord(word);
  const start = startOf(read, await adapters.align(inSentence(read), sentence.mp3));
  if (start === undefined) {
    return { ...sentence, problems: ["The word does not stand apart in the sentence."] };
  }
  const { mp3, lufs, durationMs } = await adapters.master(
    await adapters.cutFrom(sentence.mp3, start),
  );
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

/** A moment in the pause before the last word of a sentence, or nothing when there is no clear pause. */
function startOf(word: string, alignment: Alignment): number | undefined {
  const said = alignment.filter(({ text }) => /[\p{L}\p{M}]/u.test(text));
  const letters = [...word].filter((letter) => /[\p{L}\p{M}]/u.test(letter)).length;
  const before = said.at(-letters - 1);
  const first = said.at(-letters);
  if (before === undefined || first === undefined) return undefined;
  if (first.start - before.end < shortestPause) return undefined;
  return Math.max((before.end + first.start) / 2, first.start - longestLead);
}

/**
 * The most, in seconds, kept before the time the alignment gives a word, so that it starts soon after the tap.
 * That time is where the vowel begins, and a long first sound such as "s" or "m" mostly starts 0.1 to 0.24 before it.
 */
const longestLead = 0.25;

/** The shortest pause, in seconds, at which a cut leaves both words whole. */
const shortestPause = 0.1;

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
