import type { SoundIntroWordId } from "@streetthai/content";
import type { Tone } from "@streetthai/ui";
import type { TrailStep } from "../steps/trail.ts";
import type { NewVowel } from "./vowel-help.ts";

/** A piece of English copy. `sound` sets it as Sound Spelling, and `under` marks the letter to listen for. */
export interface CopyPart {
  readonly text: string;
  readonly look?: "sound" | "under";
}

/** What stands under a word of the intro. */
export interface WordLabel {
  /** The word in ink: its meaning, or the English word with the same sound. */
  readonly parts: readonly CopyPart[];
  /** A quiet note before it, such as "b as in". */
  readonly before?: string;
  /** A quiet note after it, such as "falling tone". */
  readonly after?: string;
  /** What a screen reader hears between the Sound Spelling and the tone. */
  readonly spoken?: string;
  /** The vowel letter of the word that English does not have. How to say it stands under the word. */
  readonly vowel?: NewVowel;
}

export interface SoundScreen {
  readonly title: string;
  readonly text: readonly CopyPart[];
  /** The tone of its stroke at the top. */
  readonly tone: Tone;
  /** Whether Play leaves time to repeat each word. */
  readonly isRepeated: boolean;
  readonly labels: Readonly<Partial<Record<SoundIntroWordId, WordLabel>>>;
}

/** The English copy of the four screens, in the order of `soundIntroScreens`. */
export const soundScreens: readonly SoundScreen[] = [
  {
    title: "Tone changes meaning",
    text: [
      {
        text: "The line and its colour show the tone. Only a rising tone dips first.",
      },
    ],
    tone: "falling",
    isRepeated: false,
    labels: {
      "intro-rice": { parts: [{ text: "rice" }], after: "falling tone" },
      "intro-white": { parts: [{ text: "white" }], after: "rising tone" },
    },
  },
  {
    title: "Short and long vowels",
    text: [{ text: "A vowel written twice is long." }],
    tone: "low",
    isRepeated: false,
    labels: {
      "intro-card": { parts: [{ text: "card" }], after: "short vowel", spoken: "short vowel" },
      "intro-baht": { parts: [{ text: "baht" }], after: "long vowel", spoken: "long vowel" },
    },
  },
  {
    title: "Similar consonants",
    text: [
      { text: "Listen and repeat. Say bp and g with no puff of air, as in s" },
      { text: "p", look: "under" },
      { text: "ot and s" },
      { text: "k", look: "under" },
      { text: "y." },
    ],
    tone: "low",
    isRepeated: true,
    labels: {
      "intro-shoulder": likeEnglish("b", "", "b", "ed"),
      "intro-forest": likeEnglish("bp", "s", "p", "ot"),
      "intro-cut-as-in-surgery": likeEnglish("p", "", "p", "et"),
      "intro-chicken": likeEnglish("g", "s", "k", "y"),
      "intro-egg": likeEnglish("k", "", "k", "iss"),
    },
  },
  {
    title: "Four new vowel letters",
    text: [
      { text: "Listen to " },
      { text: "ʉ", look: "sound" },
      { text: ", " },
      { text: "ɛ", look: "sound" },
      { text: ", " },
      { text: "ɔ", look: "sound" },
      { text: " and " },
      { text: "ə", look: "sound" },
      { text: ", and repeat." },
    ],
    tone: "mid",
    isRepeated: true,
    labels: {
      "intro-return": { parts: [{ text: "give back" }], after: "mid tone", vowel: "ʉ" },
      "intro-already": { parts: [{ text: "already" }], after: "high tone", vowel: "ɛ" },
      "intro-tell": { parts: [{ text: "tell" }], after: "low tone", vowel: "ɔ" },
      "intro-you-to-a-close-friend": {
        parts: [{ text: "you (to a close friend)" }],
        after: "mid tone",
        vowel: "ə",
      },
    },
  },
];

/** The text of some copy, for a screen reader. */
export function plainText(parts: readonly CopyPart[]): string {
  return parts.map(({ text }) => text).join("");
}

/** What stands under a word of the pack on its screen. */
export function labelOf(screen: number, id: string): WordLabel | undefined {
  return Object.entries(soundScreens[screen]?.labels ?? {}).find(([word]) => word === id)?.[1];
}

/** The strokes at the top, one for each screen. */
export const screenTrail: readonly TrailStep[] = soundScreens.map(({ title, tone }, index) => ({
  name: `Screen ${index + 1}, ${title}`,
  tone,
}));

/** What a screen reader hears about a screen. */
export function spokenScreen(screen: number): string {
  const { title = "", text = [] } = soundScreens[screen] ?? {};
  return `${title}. Screen ${screen + 1} of ${soundScreens.length}. ${plainText(text)}`;
}

/** A Thai consonant beside the English word that has its sound, with that letter underlined. */
function likeEnglish(sound: string, start: string, letter: string, end: string): WordLabel {
  const parts: readonly CopyPart[] = [
    { text: start },
    { text: letter, look: "under" },
    { text: end },
  ];
  const before = `${sound} as in`;
  return { before, parts, spoken: `${before} ${plainText(parts)}` };
}
