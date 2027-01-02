import type { DishSummary } from "@streetthai/content";
import { mostLettersOfOwnWord } from "@streetthai/talk";
import type { DayTold } from "./diary-entry.ts";
import type { OtherAnswer } from "./diary.ts";

/** Whether a picture shows what somebody ate, and not what they did. */
export function isMeal(picture: string): boolean {
  return !picture.startsWith("days/");
}

/** What the Learner wrote, in the place of a recorded line, or `undefined` when they wrote nothing. */
export function ownAnswer(text: string, before: DayTold["picture"]): OtherAnswer | undefined {
  const words = text.trim().slice(0, mostLettersOfOwnWord).trim();
  if (words === "") return undefined;
  const sentence = `${words.slice(0, 1).toUpperCase()}${words.slice(1)}`;
  return {
    picture: isMeal(before) ? "food/own-dish" : "days/nothing-special",
    word: words,
    english: /[.!?]$/.test(sentence) ? sentence : `${sentence}.`,
    ownWord: words,
  };
}

/** The picture of a dish of Food, and its name as it stands within a sentence. */
export function otherDish({
  slug,
  name,
}: Pick<DishSummary, "slug" | "name">): Pick<OtherAnswer, "picture" | "word"> {
  return { picture: `dish/${slug}`, word: `${name.slice(0, 1).toLowerCase()}${name.slice(1)}` };
}
