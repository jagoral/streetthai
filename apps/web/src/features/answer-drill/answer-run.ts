import type { VendorLine, Voice } from "@streetthai/content";
import type { StageMemory } from "../../stage/stage-memory.ts";
import type { RunCounts } from "./answers-words.ts";
import type { Missed } from "./missed-store.ts";
import { highPoliteReason, type HighPoliteReason } from "../../lib/high-polite-word.ts";
import { reordered, type Random } from "../../lib/shuffled.ts";
import type { AnswerQuestion, HeardAnswer } from "./answer-questions.ts";

/** An answer in the voice that says it now. */
export interface AskedAnswer extends AnswerQuestion {
  readonly voice: Voice;
}

/** One run of Listen to answers. After the end the missed answers can be asked again. */
export interface AnswerRun {
  /** Every answer of the run, without the skipped ones. */
  readonly questions: readonly AskedAnswer[];
  /** The meaning that was picked last for each answer, by the id of its phrase. */
  readonly lastPicks: ReadonlyMap<string, string>;
  /** The ids of the answers that were not understood at the first try. They come back in the next run. */
  readonly comeBack: ReadonlySet<string>;
  /** The answers asked now: all of them, or the missed ones again. */
  readonly round: AnswerRound;
}

export interface AnswerRound {
  readonly ids: readonly string[];
  /** The open answer, or the number of answers when the end shows. */
  readonly index: number;
  /** What was picked for the open answer. */
  readonly pick?: string | undefined;
}

/** Starts a run in which the voices take turns, a woman first. */
export function startRun(questions: readonly AnswerQuestion[]): AnswerRun {
  return {
    questions: questions.map((question, index) => ({
      ...question,
      voice: index % 2 === 0 ? "female" : "male",
    })),
    lastPicks: new Map(),
    comeBack: new Set(),
    round: { ids: questions.map(({ id }) => id), index: 0 },
  };
}

/** The open answer, or `undefined` at the end. */
export function openAnswer({ questions, round }: AnswerRun): AskedAnswer | undefined {
  const id = round.ids[round.index];
  return questions.find((question) => question.id === id);
}

export function lineOf({ lines, voice }: AskedAnswer): VendorLine {
  return lines[voice];
}

/** Why the open answer ends in ká, but only at the first answer of the round with this reason. */
export function newHighPoliteReason(run: AnswerRun): HighPoliteReason | undefined {
  const reasons = run.round.ids.map((_id, index) => {
    const question = openAnswer({ ...run, round: { ...run.round, index } });
    return question && highPoliteReason(lineOf(question));
  });
  const reason = reasons[run.round.index];
  return reasons.indexOf(reason) === run.round.index ? reason : undefined;
}

export function pickMeaning(run: AnswerRun, meaning: string): AnswerRun {
  const question = openAnswer(run);
  if (question === undefined || run.round.pick !== undefined) return run;
  const isMissedAtFirst = !run.lastPicks.has(question.id) && meaning !== question.meaning;
  return {
    ...run,
    comeBack: isMissedAtFirst ? new Set(run.comeBack).add(question.id) : run.comeBack,
    lastPicks: new Map(run.lastPicks).set(question.id, meaning),
    round: { ...run.round, pick: meaning },
  };
}

export function nextAnswer({ round: { ids, index }, ...run }: AnswerRun): AnswerRun {
  return { ...run, round: { ids, index: index + 1 } };
}

/** Leaves the open answer out of the run. One that was missed before stays missed. */
export function skipAnswer({ questions, round, ...run }: AnswerRun): AnswerRun {
  const skipped = round.ids[round.index];
  return {
    ...run,
    questions: questions.filter(({ id }) => id !== skipped || run.lastPicks.has(id)),
    round: { ids: round.ids.filter((id) => id !== skipped), index: round.index },
  };
}

/**
 * Asks only the missed answers again in another order, each in the other voice and with its choices in other
 * places.
 */
export function retryMissed(run: AnswerRun, random: Random): AnswerRun {
  const missed = new Set(missedAnswers(run).map(({ id }) => id));
  const ids = reordered(
    [...new Set([...run.round.ids, ...missed])].filter((id) => missed.has(id)),
    random,
  );
  return {
    ...run,
    questions: run.questions.map((question) =>
      missed.has(question.id)
        ? {
            ...question,
            voice: otherVoice[question.voice],
            choices: reordered(question.choices, random),
          }
        : question,
    ),
    round: { ids, index: 0 },
  };
}

/** Lets every answer that is still to come speak in one voice. */
export function inVoice(run: AnswerRun, voice: Voice): AnswerRun {
  return { ...run, questions: run.questions.map((question) => ({ ...question, voice })) };
}

/** The answers of the whole run that were not understood yet. */
export function missedAnswers({ questions, lastPicks }: AnswerRun): readonly AskedAnswer[] {
  return questions.filter(({ id, meaning }) => {
    const picked = lastPicks.get(id);
    return picked !== undefined && picked !== meaning;
  });
}

/** What the end lists: the missed answers, or those that needed another try, or all of them, because some were guessed. */
export function answersToHear(run: AnswerRun): readonly AskedAnswer[] {
  const missed = missedAnswers(run);
  if (missed.length > 0) return missed;
  return run.comeBack.size === 0
    ? run.questions
    : run.questions.filter(({ id }) => run.comeBack.has(id));
}

/** How far an answer got: understood at the first try, right after another one, or still missed. */
export function stateOf({ lastPicks, comeBack }: AnswerRun, { id, meaning }: AskedAnswer) {
  if (!comeBack.has(id)) return "understood";
  return lastPicks.get(id) === meaning ? "later" : "missed";
}

/** The numbers that the end tells. */
export function countsOf(run: AnswerRun): RunCounts {
  return {
    total: run.questions.length,
    missed: missedAnswers(run).length,
    comeBack: run.comeBack.size,
  };
}

/**
 * What was asked in this visit, the oldest first, and the missed answers that the device keeps. Of two for one
 * phrase it takes the older one, unless that has to wait.
 */
export function heardBefore(memory: StageMemory, missed: Missed): ReadonlyMap<string, HeardAnswer> {
  const all = new Map<string, HeardAnswer>();
  for (const [id, meaning] of askedBefore.get(memory) ?? []) {
    all.set(id, { meaning, isMissed: false });
  }
  for (const [id, meaning] of missed) {
    const isHeld = wasJustMissed(memory, { id, meaning });
    const before = all.get(id);
    if (before?.isMissed !== true || (before.isHeld === true && !isHeld)) {
      all.set(id, { meaning, isMissed: true, isHeld });
    }
  }
  return all;
}

/** Remembers what was asked, so that the next run asks something else. */
export function keepAsked(memory: StageMemory, { id, meaning }: AnswerQuestion): void {
  const next = new Map(askedBefore.get(memory));
  next.delete(id);
  next.set(id, meaning);
  askedBefore.set(memory, next);
}

/**
 * Keeps an unfinished run for this visit. A finished one is forgotten, so the next starts at 1, but for the
 * answers it missed at the first try.
 */
export function keepRun(memory: StageMemory, run: AnswerRun): void {
  if (openAnswer(run) !== undefined) {
    keptRuns.set(memory, run);
    return;
  }
  keptRuns.delete(memory);
  justMissed.set(
    memory,
    run.questions.filter(({ id }) => run.comeBack.has(id)),
  );
}

/** Whether the run that ended last missed this answer. Picking it right now would only show a good memory. */
export function wasJustMissed(
  memory: StageMemory,
  { id, meaning }: Pick<AnswerQuestion, "id" | "meaning">,
): boolean {
  const missed = justMissed.get(memory) ?? [];
  return missed.some((one) => one.id === id && one.meaning === meaning);
}

export function keptRun(memory: StageMemory): AnswerRun | undefined {
  return keptRuns.get(memory);
}

const otherVoice = { female: "male", male: "female" } as const satisfies Record<Voice, Voice>;
const askedBefore = new WeakMap<StageMemory, ReadonlyMap<string, string>>();
const keptRuns = new WeakMap<StageMemory, AnswerRun>();
const justMissed = new WeakMap<StageMemory, readonly AnswerQuestion[]>();
