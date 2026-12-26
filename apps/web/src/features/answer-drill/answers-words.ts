import type { ListAccess } from "../../billing/last-access.ts";

/** What the screens call the exercise. */
export const answersTitle = "Listen to answers";

/** The id of its picture. */
export const answersPicture = "answers-by-ear";

/** What stands over the choices: on the first answer how it works, and then the question alone. */
export const howItWorks =
  "Listen. Then pick what the answer means. A guess is fine: after it you see every word.";
export const asks = "What did they answer?";

/** What a screen reader calls the choices once the line over them holds the result. */
export const choicesName = "Choices";

/** What a screen reader says once the answer was heard and the choices can be used. */
export const nowPick = "Now pick what it means.";

export const couldNotPlay = "Couldn't play this answer.";

/**
 * Its second line. "Free" goes once the app knows that the Learner has the Thailand Pass. While the Learner
 * has met fewer phrases than a run needs, it says when the exercise opens.
 */
export function answersDetail(access: ListAccess | undefined, met: number): string {
  if (met < firstPhrases) return "Opens after your first phrases";
  const task = "Pick what it means";
  return access?.hasPaidAccess === true ? task : `Free. ${task}`;
}

/** Whether the exercise is still closed for a Learner who met this many phrases. Its row then has no arrow. */
export function opensLaterThan(met: number): boolean {
  return met < firstPhrases;
}

/** What a screen reader says for the way to it. */
export function answersLabel(access: ListAccess | undefined, met: number): string {
  return `${answersTitle}. ${answersDetail(access, met)}`;
}

/** After the third phrase of the library the first run opens. */
const firstPhrases = 3;

/** What stands over the phrase that the Learner says first. */
export function leadIn(said: string): string {
  return said.endsWith("?") ? "You ask" : "You say";
}

/** The whole result for a screen reader. The page shows the first words of it and marks the choices. */
export function spokenResult(meaning: string, pick: string): string {
  return pick === meaning
    ? `Right. They answered: ${meaning}`
    : `Not quite. They answered: ${meaning} You picked: ${pick}`;
}

/** What stands there while the Learner met too few phrases for a run, and the way on. */
export const opensLater =
  "Here you hear answers to the phrases you have listened to. Listen to about five phrases first, then come back.";
export const toNextPhrase = "Go to your next phrase";

/** How a run went, in numbers of answers. */
export interface RunCounts {
  readonly total: number;
  /** Not understood yet. */
  readonly missed: number;
  /** Not understood at the first try, whatever came after it. */
  readonly comeBack: number;
}

/**
 * The title of the end. It says "understood" only for the first try, because after it the meaning of the
 * answer stood on the screen.
 */
export function endTitle({ total, missed, comeBack }: RunCounts): string {
  if (missed > 0) return `${asTitle(inWords(missed))} to hear again`;
  const all = total === 2 ? "both" : `all ${inWords(total)}`;
  if (comeBack === 0) return `You understood ${all}`;
  if (comeBack === total) return `You got ${all} after another try`;
  const which = asTitle(inWords(comeBack));
  return `You got ${all}. ${which} of them needed another try.`;
}

/** What happens to the answers that needed another try, or `undefined` when there are none or some are missed. */
export function comeBackNote({ missed, comeBack }: RunCounts): string | undefined {
  if (comeBack === 0 || missed > 0) return undefined;
  const which = comeBack === 1 ? "this one" : `these ${inWords(comeBack)}`;
  return `You will hear ${which} again later.`;
}

/** Starts another run. The questions are not the same. */
export const moreAnswers = "More answers";

function inWords(count: number): string {
  return countWords[count - 1] ?? `${count}`;
}

function asTitle(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

const countWords = ["one", "two", "three", "four", "five", "six"] as const;
