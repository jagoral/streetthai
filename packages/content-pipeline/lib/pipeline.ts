import { voices, type PhraseCard, type StudioPack, type Voice } from "@streetthai/content";
import { checkPhrase } from "./check-phrase.ts";
import type { ReplyVariantDraft } from "./parse/generated-phrase.ts";
import type { PhraseBrief } from "./phrase-brief.ts";
import { saysTheSame } from "./transcript.ts";

/** Clips are mastered to this integrated loudness, in LUFS. */
export const targetLufs = -16;

/** Largest accepted distance from `targetLufs`, in LU. */
export const lufsTolerance = 0.5;

export interface Generation {
  readonly text: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
}

/** Writes one phrase. `problems` holds what failed in the previous attempt, if any. */
export type WritePhrase = (brief: PhraseBrief, problems: readonly string[]) => Promise<Generation>;

export interface Speech {
  readonly mp3: Uint8Array;
  readonly credits: number | null;
}

/** Speaks one whole sentence. A new `seed` asks for a new take. */
export type Speak = (thai: string, voice: Voice, seed: number) => Promise<Speech>;

export interface MasteredClip {
  readonly mp3: Uint8Array;
  readonly lufs: number;
  readonly durationMs: number;
}

/** Trims silence, sets loudness and tags a clip as AI voice. */
export type Master = (mp3: Uint8Array) => Promise<MasteredClip>;

export type Transcribe = (mp3: Uint8Array) => Promise<string>;

/** Saves one draft file and returns nothing; paths are relative to the pack's draft folder. */
export type SaveDraft = (path: string, content: string | Uint8Array) => Promise<void>;

export interface PipelineAdapters {
  readonly write: WritePhrase;
  readonly speak: Speak;
  readonly master: Master;
  readonly transcribe: Transcribe;
  readonly save: SaveDraft;
}

export interface PipelineRequest {
  readonly packId: string;
  readonly briefs: readonly PhraseBrief[];
  readonly maxAttempts: number;
}

export interface PhraseAttempt extends Generation {
  readonly problems: readonly string[];
}

export interface ClipAttempt {
  readonly seed: number;
  readonly transcript: string;
  readonly lufs: number;
  readonly durationMs: number;
  readonly credits: number | null;
  readonly problems: readonly string[];
}

export interface PhraseReport {
  readonly id: string;
  readonly passed: boolean;
  readonly attempts: readonly PhraseAttempt[];
  readonly replyVariants: readonly ReplyVariantDraft[];
  readonly clips: Partial<Record<Voice, readonly ClipAttempt[]>>;
}

export interface PipelineResult {
  readonly pack: StudioPack;
  readonly reports: readonly PhraseReport[];
}

/**
 * Takes briefs through generation, the automated checks and Preview Audio, and stages everything as
 * drafts. A card or clip that fails is made again, up to `maxAttempts` times, and never patched. The
 * pack holds only cards that passed with both clips.
 */
export async function runPipeline(
  request: PipelineRequest,
  adapters: PipelineAdapters,
): Promise<PipelineResult> {
  const made: MadePhrase[] = [];
  for (let start = 0; start < request.briefs.length; start += phrasesAtOnce) {
    const batch = request.briefs.slice(start, start + phrasesAtOnce);
    made.push(
      ...(await Promise.all(
        batch.map((brief) => makePhrase(brief, request.maxAttempts, adapters)),
      )),
    );
  }
  const phrases = made.flatMap(({ card }) => (card === undefined ? [] : [card]));
  const reports = made.map(({ report }) => report);
  const pack: StudioPack = {
    id: request.packId,
    automatedChecksPassed: phrases.length === request.briefs.length,
    spotCheck: null,
    phrases,
    prices: [],
    dishes: [],
  };
  await adapters.save("pack.json", toJson(pack));
  await adapters.save("report.json", toJson(reports));
  return { pack, reports };
}

const phrasesAtOnce = 3;

/** Keeps already accepted raw texts, by brief id, and sends every other brief to `write`. */
export function reuseTexts(texts: ReadonlyMap<string, string>, write: WritePhrase): WritePhrase {
  return async (brief, problems) => {
    const text = problems.length === 0 ? texts.get(brief.id) : undefined;
    return text === undefined ? write(brief, problems) : { text, inputTokens: 0, outputTokens: 0 };
  };
}

interface MadePhrase {
  readonly card: PhraseCard | undefined;
  readonly report: PhraseReport;
}

async function makePhrase(
  brief: PhraseBrief,
  maxAttempts: number,
  adapters: PipelineAdapters,
): Promise<MadePhrase> {
  const attempts: PhraseAttempt[] = [];
  let problems: readonly string[] = [];
  while (attempts.length < maxAttempts) {
    const generation = await adapters.write(brief, problems);
    const check = checkPhrase(brief, generation.text);
    await adapters.save(`raw/${brief.id}-${attempts.length + 1}.json`, generation.text);
    problems = check.ok ? [] : check.problems;
    attempts.push({ ...generation, problems });
    if (check.ok) {
      const { lines, clips } = await addClips(check.card, maxAttempts, adapters);
      return {
        card: lines === undefined ? undefined : { ...check.card, lines },
        report: {
          id: brief.id,
          passed: lines !== undefined,
          attempts,
          replyVariants: check.replyVariants,
          clips,
        },
      };
    }
  }
  return {
    card: undefined,
    report: { id: brief.id, passed: false, attempts, replyVariants: [], clips: {} },
  };
}

interface VoicedCard {
  readonly lines: PhraseCard["lines"] | undefined;
  readonly clips: PhraseReport["clips"];
}

async function addClips(
  card: PhraseCard,
  maxAttempts: number,
  adapters: PipelineAdapters,
): Promise<VoicedCard> {
  const clips: Partial<Record<Voice, readonly ClipAttempt[]>> = {};
  const lines = { ...card.lines };
  let allPassed = true;
  for (const voice of voices) {
    const url = `clips/${card.id}-${voice}.mp3`;
    const attempts = await makeClip(card.lines[voice].thai, voice, url, maxAttempts, adapters);
    clips[voice] = attempts;
    if (attempts.at(-1)?.problems.length === 0) {
      lines[voice] = { ...card.lines[voice], clip: { url, source: "preview" } };
    } else {
      allPassed = false;
    }
  }
  return { lines: allPassed ? lines : undefined, clips };
}

async function makeClip(
  thai: string,
  voice: Voice,
  path: string,
  maxAttempts: number,
  adapters: PipelineAdapters,
): Promise<readonly ClipAttempt[]> {
  const attempts: ClipAttempt[] = [];
  while (attempts.length < maxAttempts) {
    const seed = attempts.length + 1;
    const speech = await adapters.speak(thai, voice, seed);
    const { mp3, lufs, durationMs } = await adapters.master(speech.mp3);
    const transcript = await adapters.transcribe(mp3);
    const problems = [
      ...(saysTheSame(thai, transcript) ? [] : ["The transcript differs from the card's Thai."]),
      ...(Math.abs(lufs - targetLufs) <= lufsTolerance ? [] : [`The clip is at ${lufs} LUFS.`]),
    ];
    attempts.push({ seed, transcript, lufs, durationMs, credits: speech.credits, problems });
    if (problems.length === 0) {
      await adapters.save(path, mp3);
      return attempts;
    }
    await adapters.save(path.replace("clips/", `rejected/${seed}-`), mp3);
  }
  return attempts;
}

function toJson(value: StudioPack | readonly PhraseReport[]): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
