/** The pack that holds the words of the Sound Spelling intro. */
export const soundIntroPack = "sound-spelling-intro";

/** The words of each of its four screens, in the order they are said. */
export const soundIntroScreens = [
  ["intro-rice", "intro-white"],
  ["intro-card", "intro-baht"],
  ["intro-shoulder", "intro-forest", "intro-cut-as-in-surgery", "intro-chicken", "intro-egg"],
  ["intro-return", "intro-exchange", "intro-tell", "intro-you-to-a-close-friend"],
] as const;

export type SoundIntroWordId = (typeof soundIntroScreens)[number][number];
