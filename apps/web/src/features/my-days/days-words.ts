import { where } from "../three-places/where.ts";

/** What the place is called, on its page and on the way back to it. */
export const daysName = "My days";

export const toDays = { name: daysName, link: { to: where.days } } as const;

/** The `state` of a link in the list, so that the way back opens the list where the Learner left it. */
export const fromDays = { cameFrom: { name: daysName, href: where.days } } as const;

export const sayItName = "Say it in Thai";
/** In its place for somebody who never wants to be asked to speak. */
export const openDayName = "Open this day";
export const hearItName = "Hear it";
export const keepCopyName = "Keep a copy";
export const openCopyName = "Open a copy";

/** What is true for everybody. Somebody with an account may think that it holds their days too. */
export const onlyHere = {
  phone:
    "This page keeps what you tell people in the story about your own day. It is only on this phone, and signing in does not save it.",
  laptop:
    "This page keeps what you tell people in the story about your own day. It is only in this browser. Clearing its data deletes it, and signing in does not save it.",
} as const;

/** "Your neighbour Golf", at the start of a sentence. */
export function startingLarge(words: string): string {
  return `${words.slice(0, 1).toUpperCase()}${words.slice(1)}`;
}
