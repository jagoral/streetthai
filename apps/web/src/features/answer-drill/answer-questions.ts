import {
  voices,
  type PhraseLine,
  type TopicPhrase,
  type VendorLine,
  type Voice,
} from "@streetthai/content";
import { shuffled, type Random } from "../../lib/shuffled.ts";
import { firstPhrases } from "./answers-words.ts";
import { believableAnswers } from "./believable-answers.ts";
import { choiceCount } from "./choice-count.ts";

/** A Phrase Card as this exercise needs it. */
export type AskedPhrase = Pick<
  TopicPhrase,
  "id" | "topicId" | "meaning" | "lines" | "replyVariants"
>;

export interface AnswerQuestion {
  /** The id of the phrase, which is asked at most once in a run. */
  readonly id: string;
  /** What the Learner says first, in English. */
  readonly said: string;
  /** The same in Thai, in the voice of the Learner. */
  readonly own: Readonly<Record<Voice, PhraseLine>>;
  /** What the answer means, which is the right choice. */
  readonly meaning: string;
  readonly lines: Readonly<Record<Voice, VendorLine>>;
  /** The meanings to pick from, in the order they show. */
  readonly choices: readonly string[];
}

/** One run asks at most this many answers, each with `choiceCount` choices. */
export const runLength = 6;

/** A run with fewer answers than this does not open. */
export const shortestRun = 3;

/** The longest answer, in syllables without its polite particle. */
const longestAnswer = 5;

export interface AnswerSource {
  /** The phrases the Learner met. Only these are asked about. */
  readonly met: readonly AskedPhrase[];
  /** The first phrases of the library, whose answers are only choices. */
  readonly starters: readonly AskedPhrase[];
  /** What was asked before, by the id of the phrase, the oldest first. */
  readonly heard?: ReadonlyMap<string, HeardAnswer>;
}

/** The answer that a phrase got last. */
export interface HeardAnswer {
  readonly meaning: string;
  /** Whether the Learner picked another meaning. */
  readonly isMissed: boolean;
  /** Whether it was missed in the run before, so the Learner still knows its meaning from the screen. */
  readonly isHeld?: boolean;
}

/**
 * The questions of one run. It takes the missed answers of earlier runs first, but not those of the run right
 * before it. After them come the phrases that were not asked before, and then the others, the one asked longest
 * ago first. It never asks about a phrase that the Learner did not meet, so it is shorter while they met few,
 * and empty below `shortestRun`. A run opens with a new phrase, so that it does not look like the last one. A
 * phrase that comes back gets its other answer. After `firstPhrases` the way to the exercise says that it is open, so
 * a run with too few phrases that need the ear is filled with easier ones.
 */
export function answerQuestions(
  { met, starters, heard = new Map() }: AnswerSource,
  random: Random,
): AnswerQuestion[] {
  const metIds = new Set(met.map(({ id }) => id));
  const isMissed = ({ id }: AskedPhrase) => {
    const last = heard.get(id);
    return last?.isMissed === true && last.isHeld !== true;
  };
  const isNew = ({ id }: Pick<AskedPhrase, "id">) => !heard.has(id);
  const others = starters.filter(({ id }) => !metIds.has(id));
  const pool = [...met, ...others].flatMap(answersOf).filter(({ isShort }) => isShort);
  const mixed = shuffled(met, random);
  const best = mixed.filter(needsTheEar);
  const isEnough = best.length >= shortestRun || met.length < firstPhrases;
  const askable = isEnough ? best : [...best, ...mixed.filter(isEasier)];
  const heardIds = [...heard.keys()];
  const waiting = askable
    .filter((phrase) => !isMissed(phrase))
    .toSorted((one, other) => heardIds.indexOf(one.id) - heardIds.indexOf(other.id));
  const inOrder = [
    ...askable.filter(isMissed),
    ...waiting.filter(isNew),
    ...waiting.filter((phrase) => !isNew(phrase)),
  ];
  const questions: AnswerQuestion[] = [];
  for (const mayRepeat of [false, true]) {
    for (const phrase of inOrder) {
      if (questions.length === runLength) break;
      if (questions.some(({ id }) => id === phrase.id)) continue;
      const asked = new Set(questions.map(({ meaning }) => meaning));
      const last = heard.get(phrase.id);
      const shown = new Set(questions.flatMap(({ choices }) => choices));
      const question = questionFor({ phrase, pool, asked, shown, last, mayRepeat, random });
      if (question !== undefined) questions.push(question);
    }
  }
  if (questions.length < shortestRun) return [];
  const inRun = shuffled(questions, random);
  const opening = inRun.find(isNew);
  return opening === undefined ? inRun : [opening, ...inRun.filter((one) => one !== opening)];
}

/**
 * Whether the ear is needed to tell what somebody answered. The Learner has read the answers to a phrase on its
 * page, so a phrase with one answer among the choices needs only a good memory.
 */
export function needsTheEar(phrase: AskedPhrase): boolean {
  return !neverAsked.has(phrase.id) && hasTwoAnswers(phrase);
}

/** Whether a phrase can be asked although only one of its answers can stand among the choices. */
function isEasier(phrase: AskedPhrase): boolean {
  return (
    !neverAsked.has(phrase.id) &&
    !needsTheEar(phrase) &&
    answersOf(phrase).some(({ isShort }) => isShort)
  );
}

/** Whether both answers to a phrase can stand side by side, and one of them is short enough to be asked. */
export function hasTwoAnswers(phrase: AskedPhrase): boolean {
  const [one, other] = answersOf(phrase);
  if (one === undefined || other === undefined) return false;
  return (one.isShort || other.isShort) && areClearlyDifferent(one, other);
}

/** Whether two answers share no syllable but the polite particle, and no English word that carries meaning. */
export function areClearlyDifferent(one: Answer, other: Answer): boolean {
  return !overlaps(one.sounds, other.sounds) && !overlaps(one.words, other.words);
}

export interface Answer {
  readonly phraseId: string;
  readonly topicId: string;
  readonly meaning: string;
  readonly lines: Readonly<Record<Voice, VendorLine>>;
  readonly sounds: ReadonlySet<string>;
  readonly words: ReadonlySet<string>;
  /** Whether it is short enough to be asked. A long one is only a choice beside the other answer. */
  readonly isShort: boolean;
}

/** The answers to a phrase that have a clip in both voices. They are kept, because a run asks for them many times. */
export function answersOf(phrase: AskedPhrase): readonly Answer[] {
  const answers = answersByPhrase.get(phrase) ?? readAnswers(phrase);
  answersByPhrase.set(phrase, answers);
  return answers;
}

const answersByPhrase = new WeakMap<AskedPhrase, readonly Answer[]>();

function readAnswers({ id, topicId, replyVariants }: AskedPhrase): readonly Answer[] {
  return replyVariants
    .filter(({ lines }) => voices.every((voice) => lines[voice].clip !== undefined))
    .map(({ meaning, lines }) => ({
      phraseId: id,
      topicId,
      meaning,
      lines,
      sounds: soundsOf(lines),
      words: wordsOf(meaning),
      isShort: voices.every((voice) => hasFewSyllables(lines[voice])),
    }));
}

interface NextQuestion {
  readonly phrase: AskedPhrase;
  readonly pool: readonly Answer[];
  /** The meanings that this run asks already. */
  readonly asked: ReadonlySet<string>;
  /** The meanings that stood among the choices of this run already. */
  readonly shown: ReadonlySet<string>;
  /** The answer that the phrase got last. */
  readonly last: HeardAnswer | undefined;
  /** Whether an answer that was understood may be asked again. */
  readonly mayRepeat: boolean;
  readonly random: Random;
}

function questionFor({
  phrase,
  pool,
  asked,
  shown,
  last,
  mayRepeat,
  random,
}: NextQuestion): AnswerQuestion | undefined {
  const answers = shuffled(answersOf(phrase), random);
  const open = answers.filter(({ meaning, isShort }) => isShort && !asked.has(meaning));
  const isLast = ({ meaning }: Answer) => meaning === last?.meaning;
  const answer =
    last?.isMissed === true && last.isHeld !== true
      ? (open.find(isLast) ?? open[0])
      : (open.find((one) => !isLast(one)) ??
        (mayRepeat && last?.isHeld !== true ? open[0] : undefined));
  if (answer === undefined) return undefined;
  const believable = believableAnswers[phrase.id] ?? [];
  const fitness = (other: Answer) =>
    (believable.includes(other.meaning) ? 16 : 0) +
    likeness(other, answer) -
    (shown.has(other.meaning) ? 4 : 0);
  const others = shuffled(
    pool.filter(({ phraseId }) => phraseId !== phrase.id),
    random,
  )
    .map((other) => ({ other, fits: fitness(other) }))
    .toSorted((one, next) => next.fits - one.fits)
    .map(({ other }) => other);
  const choices = [answer];
  for (const other of [...answers, ...others]) {
    if (choices.length === choiceCount) break;
    if (choices.every((choice) => areClearlyDifferent(choice, other))) choices.push(other);
  }
  if (choices.length < choiceCount) return undefined;
  return {
    id: phrase.id,
    said: phrase.meaning,
    own: phrase.lines,
    meaning: answer.meaning,
    lines: answer.lines,
    choices: shuffled(
      choices.map(({ meaning }) => meaning),
      random,
    ),
  };
}

/**
 * How well a choice from another phrase hides beside the right one: the same Topic, then the same form, which is
 * a question or not, and somebody who speaks of themselves or not.
 */
function likeness(other: Answer, answer: Answer): number {
  const isLikeInForm = other.meaning.endsWith("?") === answer.meaning.endsWith("?");
  const isLikeInPerson = speaksOfSelf(other) === speaksOfSelf(answer);
  return (
    (other.topicId === answer.topicId ? 2 : 0) + (isLikeInForm ? 1 : 0) + (isLikeInPerson ? 1 : 0)
  );
}

function speaksOfSelf({ meaning }: Answer): boolean {
  return /^(?:I|My)\b/u.test(meaning);
}

function hasFewSyllables({ syllables, particle }: VendorLine): boolean {
  return syllables.length - (particle === undefined ? 0 : 1) <= longestAnswer;
}

function soundsOf(lines: Readonly<Record<Voice, VendorLine>>): Set<string> {
  return new Set(
    voices.flatMap((voice) => {
      const { syllables, particle } = lines[voice];
      return syllables
        .map(({ soundSpelling }) => soundSpelling)
        .filter((sound) => sound !== particle);
    }),
  );
}

function wordsOf(meaning: string): Set<string> {
  const text = meaning.toLowerCase();
  const words = text.match(/[\p{L}\p{N}]+(?:'\p{L}+)?/gu) ?? [];
  return new Set([
    ...words.filter((word) => !lightWords.has(word)),
    ...sameMeanings.flatMap((ways, family) =>
      ways.some((way) => text.includes(way)) ? [`same meaning ${family}`] : [],
    ),
  ]);
}

function overlaps(one: ReadonlySet<string>, other: ReadonlySet<string>): boolean {
  for (const item of one) if (other.has(item)) return true;
  return false;
}

/**
 * Phrases that say nothing alone, because they lean on what was said before, and one to which no other phrase of the
 * free Topics has a believable answer.
 */
const neverAsked: ReadonlySet<string> = new Set([
  "and-you",
  "sorry-what",
  "say-that-again",
  "not-yet-hungry",
  "im-good",
  "because-its-fun",
  "it-isnt",
  "yes-i-have",
  "never-been",
  "what-do-you-do",
]);

/** Different words with one meaning, so two of one row never stand side by side. */
const sameMeanings = [
  [
    ..."welcome|nothing|all right|i'm good|no problem|it's ok".split("|"),
    ..."ok.|great!|sure|of course|here you are|it's ready|take your time".split("|"),
  ],
  ["feels good", "not hot at all"],
  ["why not", "what happened"],
];

/** English words that say nothing about what an answer is about. */
const lightWords: ReadonlySet<string> = new Set(
  "a an and any are at be can did do does for from have here i i'll i'm i've in is it it's just me my of oh on please really so that that's the there this to too was we what where which will with would you you're your".split(
    " ",
  ),
);
