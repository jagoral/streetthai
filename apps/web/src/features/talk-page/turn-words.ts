import type { Clip, Moment, Speaker, Told, ToldVoice } from "@streetthai/talk";

/** The sentences of a story screen: some small ones, the large one, and what follows from it. */
export interface StoryWords {
  readonly over: string | undefined;
  readonly large: string | undefined;
  readonly after: readonly string[];
  /** Facts about Thailand, which are no part of the story. */
  readonly notes: readonly string[];
}

/** The screen with the short form of each sentence that has one. */
export function inFewWords<Shown extends Moment>(moment: Shown): Shown {
  return moment.told.some(hasShortForm)
    ? { ...moment, told: moment.told.map(inItsShortForm) }
    : moment;
}

export function sentencesOf(told: readonly Told[]): readonly string[] {
  return told.flatMap((one) => (one.is === "sentence" && !one.isNote ? [one.text] : []));
}

export function voicesOf(told: readonly Told[]): readonly ToldVoice[] {
  return told.filter((one) => one.is === "voice");
}

/**
 * The script says which sentence is the large one. Without that, one or two sentences begin large, and of three or more
 * the first one only says where things are.
 */
export function storyWords(told: readonly Told[]): StoryWords {
  const all = sentencesOf(told);
  const notes = told.flatMap((one) => (one.is === "sentence" && one.isNote ? [one.text] : []));
  const marked = told.find((one) => one.is === "sentence" && one.isLarge && !one.isNote);
  const at = marked?.is === "sentence" ? all.indexOf(marked.text) : all.length > 2 ? 1 : 0;
  const over = all.slice(0, at).join(" ");
  return {
    over: over === "" ? undefined : over,
    large: all[at] ?? notes[0],
    after: all.slice(at + 1),
    notes: all[at] === undefined ? notes.slice(1) : notes,
  };
}

/**
 * Puts what the Learner is asked behind the situation. The story gives the words, such as "Tell her:" or "What do you ask
 * him?", and leaves them out where it doesn't say to whom.
 */
export function withAsked(told: string, asks: string | undefined, usual: string): string {
  return `${told} ${asks ?? usual}`.trim();
}

/** The voices inside sentences before somebody speaks: “Only a little,” says Ploy. They sound before the card. */
export function quotedBefore(told: readonly Told[]): readonly Clip[] {
  const speaks = told.findIndex(({ is }) => is === "voice");
  return told
    .slice(0, Math.max(0, speaks))
    .flatMap((one) => (one.is === "sentence" && one.clip !== undefined ? [one.clip] : []));
}

/** What the two words that differ stand under. A plate was brought, and everything else was only said. */
export function labelsOfPair({ pronoun }: Pick<Speaker, "pronoun">, isPlate: boolean) {
  const who = pronoun === "her" ? "She" : "He";
  return isPlate
    ? { theirs: `${who} brought`, own: "You ordered" }
    : { theirs: `${who} said`, own: "You meant" };
}

function hasShortForm(one: Told): boolean {
  return one.is === "sentence" && one.brief !== undefined;
}

function inItsShortForm(one: Told): Told {
  return one.is === "sentence" && one.brief !== undefined ? { ...one, text: one.brief } : one;
}
