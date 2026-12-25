import type { VendorLine, Voice } from "@streetthai/content";
import type { StageMemory } from "../../stage/stage-memory.ts";
import type { RunCounts } from "./answers-words.ts";
import type { Missed } from "./missed-store.ts";
import {
  shuffled,
  type AnswerQuestion,
  type HeardAnswer,
  type Random,
} from "./answer-questions.ts";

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

export interface MissedAnswer {
  /** Its place in the whole run. */
  readonly index: number;
  readonly question: AskedAnswer;
  readonly picked: string;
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

/** Asks only the missed answers again, each in the other voice and with its choices in another order. */
export function retryMissed(run: AnswerRun, random: Random): AnswerRun {
  const ids = missedAnswers(run).map(({ question }) => question.id);
  return {
    ...run,
    questions: run.questions.map((question) =>
      ids.includes(question.id)
        ? {
            ...question,
            voice: otherVoice[question.voice],
            choices: shuffled(question.choices, random),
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
export function missedAnswers({ questions, lastPicks }: AnswerRun): readonly MissedAnswer[] {
  return questions.flatMap((question, index) => {
    const picked = lastPicks.get(question.id);
    return picked === undefined || picked === question.meaning ? [] : [{ index, question, picked }];
  });
}

/** The numbers that the end tells. */
export function countsOf(run: AnswerRun): RunCounts {
  return {
    total: run.questions.length,
    missed: missedAnswers(run).length,
    comeBack: run.comeBack.size,
  };
}

/** What was asked in this visit, the oldest first, and every missed answer that the device keeps. */
export function heardBefore(memory: StageMemory, missed: Missed): ReadonlyMap<string, HeardAnswer> {
  const all = new Map<string, HeardAnswer>();
  for (const [id, meaning] of askedBefore.get(memory) ?? []) {
    all.set(id, { meaning, isMissed: false });
  }
  for (const [id, meaning] of missed) all.set(id, { meaning, isMissed: true });
  return all;
}

/** Remembers what was asked, so that the next run asks something else. */
export function keepAsked(memory: StageMemory, { id, meaning }: AnswerQuestion): void {
  const next = new Map(askedBefore.get(memory));
  next.delete(id);
  next.set(id, meaning);
  askedBefore.set(memory, next);
}

/** Keeps an unfinished run for this visit. A finished one is forgotten, so the next starts at 1. */
export function keepRun(memory: StageMemory, run: AnswerRun): void {
  if (openAnswer(run) === undefined) keptRuns.delete(memory);
  else keptRuns.set(memory, run);
}

export function keptRun(memory: StageMemory): AnswerRun | undefined {
  return keptRuns.get(memory);
}

const otherVoice = { female: "male", male: "female" } as const satisfies Record<Voice, Voice>;
const askedBefore = new WeakMap<StageMemory, ReadonlyMap<string, string>>();
const keptRuns = new WeakMap<StageMemory, AnswerRun>();
