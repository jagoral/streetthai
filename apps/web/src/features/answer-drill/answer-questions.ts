import {
  voices,
  type PhraseLine,
  type TopicPhrase,
  type VendorLine,
  type Voice,
} from "@streetthai/content";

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

/** One run asks this many answers, each with `choiceCount` choices. */
export const runLength = 6;
export const choiceCount = 3;

/** The longest answer, in syllables without its polite particle. */
const longestAnswer = 5;

/** A number from 0 up to 1, as `Math.random` gives it. */
export type Random = () => number;

export interface AnswerSource {
  /** The phrases the Learner met. */
  readonly met: readonly AskedPhrase[];
  /** The first phrases of the library, for a Learner who met too few. */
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
 * before it. After them come phrases with two clearly different answers, because both of them fit the phrase
 * and only the ear can tell which one it was. `starters`, in the order of the library, fill a run that the
 * phrases the Learner met cannot fill. A run opens with a new phrase, so that it does not look like the last
 * one. When none of them is
 * new any more, the new phrases with one answer take turns with the understood ones that have two, so that
 * a run never is only guessing. A phrase that comes back gets its other answer.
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
  const isEnough = met.filter(hasTwoAnswers).length >= runLength;
  const rest = starters.filter((it) => !metIds.has(it.id) && (!isEnough || isMissed(it)));
  const pool = [...met, ...rest].flatMap(answersOf);
  const groups = [shuffled(met, random), rest].map((phrases) =>
    phrases.filter(({ id }) => !namesNoTopic.has(id)),
  );
  const heardIds = [...heard.keys()];
  const waiting = groups
    .flat()
    .filter((phrase) => !isMissed(phrase))
    .toSorted((one, other) => heardIds.indexOf(one.id) - heardIds.indexOf(other.id));
  const inOrder = [
    ...groups.flat().filter(isMissed),
    ...waiting.filter((phrase) => isNew(phrase) && hasTwoAnswers(phrase)),
    ...inTurns(
      waiting.filter((phrase) => isNew(phrase) && !hasTwoAnswers(phrase)),
      waiting.filter((phrase) => !isNew(phrase) && hasTwoAnswers(phrase)),
    ),
    ...waiting.filter((phrase) => !isNew(phrase) && !hasTwoAnswers(phrase)),
  ];
  const questions: AnswerQuestion[] = [];
  for (const mayRepeat of [false, true]) {
    for (const phrase of inOrder) {
      if (questions.length === runLength) break;
      if (questions.some(({ id }) => id === phrase.id)) continue;
      const asked = new Set(questions.map(({ meaning }) => meaning));
      const last = heard.get(phrase.id);
      const question = questionFor({ phrase, pool, asked, last, mayRepeat, random });
      if (question !== undefined) questions.push(question);
    }
  }
  const inRun = shuffled(questions, random);
  const opening = inRun.find(isNew);
  return opening === undefined ? inRun : [opening, ...inRun.filter((one) => one !== opening)];
}

/** Whether both answers to a phrase can stand side by side, so that the ear has to decide. */
export function hasTwoAnswers(phrase: AskedPhrase): boolean {
  const [one, other] = answersOf(phrase);
  return one !== undefined && other !== undefined && areClearlyDifferent(one, other);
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
}

/**
 * The answers to a phrase that are short enough, have a clip in both voices and do not repeat a word of the
 * phrase, which would give them away.
 */
export function answersOf({ id, topicId, meaning: said, replyVariants }: AskedPhrase): Answer[] {
  const saidWords = wordsOf(said);
  return replyVariants.flatMap(({ meaning, lines }) => {
    const words = wordsOf(meaning);
    const isAskable =
      !overlaps(words, saidWords) &&
      voices.every((voice) => lines[voice].clip !== undefined && isShort(lines[voice]));
    return isAskable
      ? [{ phraseId: id, topicId, meaning, lines, sounds: soundsOf(lines), words }]
      : [];
  });
}

/** The same items in another order. */
export function shuffled<Item>(items: readonly Item[], random: Random): Item[] {
  return items
    .map((item) => ({ item, place: random() }))
    .toSorted((one, other) => one.place - other.place)
    .map(({ item }) => item);
}

interface NextQuestion {
  readonly phrase: AskedPhrase;
  readonly pool: readonly Answer[];
  /** The meanings that this run asks already. */
  readonly asked: ReadonlySet<string>;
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
  last,
  mayRepeat,
  random,
}: NextQuestion): AnswerQuestion | undefined {
  const answers = shuffled(answersOf(phrase), random);
  const open = answers.filter(({ meaning }) => !asked.has(meaning));
  const isLast = ({ meaning }: Answer) => meaning === last?.meaning;
  const answer =
    last?.isMissed === true && last.isHeld !== true
      ? (open.find(isLast) ?? open[0])
      : (open.find((one) => !isLast(one)) ??
        (mayRepeat && last?.isHeld !== true ? open[0] : undefined));
  if (answer === undefined) return undefined;
  const others = shuffled(
    pool.filter(({ phraseId }) => phraseId !== phrase.id),
    random,
  ).toSorted((one, other) => likeness(other, answer) - likeness(one, answer));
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

/** How well a choice from another phrase hides beside the right one: the same Topic, then the same form. */
function likeness(other: Answer, answer: Answer): number {
  const isLikeInForm = other.meaning.endsWith("?") === answer.meaning.endsWith("?");
  return (other.topicId === answer.topicId ? 2 : 0) + (isLikeInForm ? 1 : 0);
}

function isShort({ syllables, particle }: VendorLine): boolean {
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

/** One of each list after the other, and then the rest of the longer one. */
function inTurns<Item>(one: readonly Item[], other: readonly Item[]): Item[] {
  const longest = one.length > other.length ? one : other;
  return longest.flatMap((_item, index) => [
    ...one.slice(index, index + 1),
    ...other.slice(index, index + 1),
  ]);
}

function overlaps(one: ReadonlySet<string>, other: ReadonlySet<string>): boolean {
  return [...one].some((item) => other.has(item));
}

/** Phrases that say nothing alone, because they lean on what was said before. */
const namesNoTopic: ReadonlySet<string> = new Set([
  "and-you",
  "sorry-what",
  "say-that-again",
  "not-yet-hungry",
  "im-good",
  "because-its-fun",
  "it-isnt",
  "yes-i-have",
  "never-been",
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
