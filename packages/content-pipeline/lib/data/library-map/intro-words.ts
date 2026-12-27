import type { IntroWord } from "./types.ts";

/**
 * The words that were recorded for the Sound Spelling intro. `soundIntroScreens` has those that it says. "You, to a close
 * friend" is not among them, because beginners took it for the usual "you": "walk" of a Word Set has the same vowel.
 */
export const introWords: readonly IntroWord[] = [
  { id: "intro-rice", screen: "Tone changes meaning", meaning: "rice", soundSpelling: "kâao" },
  { id: "intro-white", screen: "Tone changes meaning", meaning: "white", soundSpelling: "kǎao" },
  { id: "intro-card", screen: "Short and long vowels", meaning: "card", soundSpelling: "bàt" },
  { id: "intro-baht", screen: "Short and long vowels", meaning: "baht", soundSpelling: "bàat" },
  {
    id: "intro-shoulder",
    screen: "Similar consonants",
    meaning: "shoulder",
    soundSpelling: "bàa",
  },
  { id: "intro-forest", screen: "Similar consonants", meaning: "forest", soundSpelling: "bpàa" },
  {
    id: "intro-cut-as-in-surgery",
    screen: "Similar consonants",
    meaning: "cut, as in surgery",
    soundSpelling: "pàa",
  },
  {
    id: "intro-chicken",
    screen: "Similar consonants",
    meaning: "chicken",
    soundSpelling: "gài",
  },
  { id: "intro-egg", screen: "Similar consonants", meaning: "egg", soundSpelling: "kài" },
  {
    id: "intro-return",
    screen: "Four new vowel letters",
    meaning: "give back",
    soundSpelling: "kʉʉn",
  },
  {
    id: "intro-already",
    screen: "Four new vowel letters",
    meaning: "already",
    soundSpelling: "lɛ́ɛo",
  },
  { id: "intro-tell", screen: "Four new vowel letters", meaning: "tell", soundSpelling: "bɔ̀ɔk" },
  {
    id: "intro-you-to-a-close-friend",
    screen: "Four new vowel letters",
    meaning: "you, to a close friend",
    soundSpelling: "təə",
  },
  {
    id: "intro-exchange",
    screen: "Four new vowel letters",
    meaning: "exchange",
    soundSpelling: "lɛ̂ɛk",
  },
];
