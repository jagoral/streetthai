export function startingLarge(words: string): string {
  return `${words.slice(0, 1).toUpperCase()}${words.slice(1)}`;
}

export function startingSmall(words: string): string {
  return `${words.slice(0, 1).toLowerCase()}${words.slice(1)}`;
}

/** The name of a person in the middle of a sentence: "your landlady", and "Ploy" as it is. */
export function inSentence(name: string): string {
  return /^(The|Your|A|Somebody)\b/.test(name) ? startingSmall(name) : name;
}

/** The line that says where the Learner is from, in the place of the one that the talks name. */
export function ownLinesOf(country = "country-not-chosen"): Readonly<Record<string, string>> {
  return { "from-uk": country };
}

/** Stands where somebody speaks for the first time. The app hears nobody, so it never says anything about their voice. */
export const toTheRoom = "Say it aloud, to the room. The app can't hear you.";
