import type { ListAccess } from "../../billing/last-access.ts";
import type { AnswerQuestion } from "./answer-questions.ts";

/** What the screens call the exercise. */
export const answersTitle = "Listen to answers";

/** What the Learner does there. */
export const answersTask = "Pick what it means";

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
  if (met < firstPhrases) {
    const opens = `Opens after ${inWords(firstPhrases)} phrases`;
    return met === 0 ? opens : `${opens}. ${asTitle(inWords(met))} done`;
  }
  return access?.hasPaidAccess === true ? answersTask : `Free. ${answersTask}`;
}

/** Whether the exercise is still closed for a Learner who met this many phrases. Its row then has no arrow. */
export function opensLaterThan(met: number): boolean {
  return met < firstPhrases;
}

/** What a screen reader says for the way to it. */
export function answersLabel(access: ListAccess | undefined, met: number): string {
  return `${answersTitle}. ${answersDetail(access, met)}`;
}

/** Where the Learner says a phrase, when its answer fits only one place. A seller says "Come again!", and a friend does not. */
export const saidWhere: Readonly<Record<string, string>> = {
  "thank-you": "You say to a seller",
};

/** After this many phrases the first run opens. */
export const firstPhrases = 6;

/** What stands over the phrase that the Learner says first. Only where the answer needs one, it names the place. */
export function leadIn({ id, said }: Pick<AnswerQuestion, "id" | "said">): string {
  return saidWhere[id] ?? (said.endsWith("?") ? "You ask" : "You say");
}

/** What stands over the words of the answer after the pick, so that nobody takes them for the own line. */
export const theyAnswered = "They answered";

/** The whole result for a screen reader. The page shows the first words of it and marks the choices. */
export function spokenResult(meaning: string, pick: string): string {
  return pick === meaning
    ? `Right. They answered: ${meaning}`
    : `Not quite. They answered: ${meaning} You picked: ${pick}`;
}

/** What stands there while the Learner met too few phrases for a run. */
export function opensLater(met: number): string {
  const what = "You say something, a Thai person answers, and you pick what the answer means.";
  if (!opensLaterThan(met)) return `${what} Listen to a few more phrases first.`;
  const so = met === 0 ? "" : ` You have listened to ${inWords(met)} so far.`;
  return `${what} It opens after ${inWords(firstPhrases)} phrases.${so}`;
}

/** The way on from there. */
export const toNextPhrase = "Go to your next phrase";
export const toToday = "Go to Today";

/** How a run went, in numbers of answers. */
export interface RunCounts {
  readonly total: number;
  /** Not understood yet. */
  readonly missed: number;
  /** Not understood at the first try, whatever came after it. */
  readonly comeBack: number;
}

/**
 * The title of the end. It says what was picked and not what was understood, because a guess can be right too.
 */
export function endTitle({ total, missed, comeBack }: RunCounts): string {
  if (missed > 0) return `${asTitle(inWords(missed))} to hear again`;
  const all = total === 2 ? "both" : `all ${inWords(total)}`;
  if (comeBack === 0) return `${asTitle(all)} were right`;
  if (comeBack === total) return `You got ${all} after another try`;
  const which = asTitle(inWords(comeBack));
  return `You got ${all}. ${which} of them needed another try.`;
}

/** What the list under the title is for, or `undefined` when some are missed and the title says it. */
export function endNote({ missed, comeBack }: RunCounts): string | undefined {
  if (missed > 0) return undefined;
  if (comeBack === 0) return "Hear them again, word by word.";
  const which = comeBack === 1 ? "this one" : `these ${inWords(comeBack)}`;
  return `You will hear ${which} again later.`;
}

/** Starts another run while there are phrases that were not asked before. */
export const moreAnswers = "More answers";

function inWords(count: number): string {
  return countWords[count - 1] ?? `${count}`;
}

function asTitle(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

const countWords = ["one", "two", "three", "four", "five", "six", "seven", "eight"] as const;
