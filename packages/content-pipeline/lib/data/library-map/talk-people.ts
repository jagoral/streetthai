import type { Voice } from "@streetthai/content";

/** Who talks with the Learner in the talks. Each one has one voice, in every line. */
export const talkPeople = {
  ploy: {
    who: "Ploy, a friendly woman who works at the desk next to the learner's,",
    voice: "female",
  },
  landlady: {
    who: "The landlady, a woman of about 55 who chats with everybody in the building,",
    voice: "female",
  },
  cook: {
    who: "Aunt Noi, a warm woman of about 55 who cooks at the stall on the corner,",
    voice: "female",
  },
  mint: { who: "Mint, a woman at the learner's work who says little,", voice: "female" },
  colleague: {
    who: "A colleague of the learner, a woman who is some years older than the learner,",
    voice: "female",
  },
  guest: { who: "A Thai woman who meets the learner for the first time,", voice: "female" },
  golf: { who: "Golf, a young man who lives next door to the learner,", voice: "male" },
  driver: { who: "Uncle Chai, a motorbike taxi driver of about 60,", voice: "male" },
  bank: { who: "Bank, a young man who is Golf's best friend,", voice: "male" },
} as const satisfies Readonly<Record<string, TalkPerson>>;

interface TalkPerson {
  /** The beginning of "… wants to:", so it ends with a comma. */
  readonly who: string;
  readonly voice: Voice;
}
