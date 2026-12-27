import type { WordCard } from "../schema.ts";

/** The pack that holds the words that only the Sound Spelling intro has. */
export const soundIntroPack = "sound-spelling-intro";

/** The words of each of its four screens, in the order they are said. One of them comes from a Word Set. */
export const soundIntroScreens = [
  ["intro-rice", "intro-white"],
  ["intro-card", "intro-baht"],
  ["intro-shoulder", "intro-forest", "intro-cut-as-in-surgery", "intro-chicken", "intro-egg"],
  ["intro-return", "intro-already", "intro-tell", "word-do-walk"],
] as const;

export type SoundIntroWordId = (typeof soundIntroScreens)[number][number];

const introWordIds: ReadonlySet<string> = new Set(soundIntroScreens.flat());

/** Whether the Sound Spelling intro says this word, whatever pack holds it. */
export function isSoundIntroWord({ id }: Pick<WordCard, "id">): boolean {
  return introWordIds.has(id);
}
