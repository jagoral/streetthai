import type { Voice } from "@streetthai/content";

export const talkPeople = {
  ploy: {
    speaker: "Ploy, a friendly woman who works at the desk next to the learner's",
    voice: "female",
  },
  landlady: {
    speaker: "The landlady, a woman of about 55 who chats with everybody in the building",
    voice: "female",
  },
  cook: {
    speaker: "Aunt Noi, a warm woman of about 55 who cooks at the stall on the corner",
    voice: "female",
  },
  mint: { speaker: "Mint, a woman at the learner's work who says little", voice: "female" },
  colleague: {
    speaker: "A colleague of the learner, a woman who is some years older than the learner",
    voice: "female",
  },
  guest: { speaker: "A Thai woman who meets the learner for the first time", voice: "female" },
  seller: {
    speaker: "A woman who sells small wrapped pineapple pies at the evening market",
    voice: "female",
  },
  golf: { speaker: "Golf, a young man who lives next door to the learner", voice: "male" },
  driver: { speaker: "Uncle Chai, a motorbike taxi driver of about 60", voice: "male" },
  bank: { speaker: "Bank, a young man who is Golf's best friend", voice: "male" },
} as const satisfies Readonly<Record<string, TalkPerson>>;

interface TalkPerson {
  readonly speaker: string;
  readonly voice: Voice;
}
