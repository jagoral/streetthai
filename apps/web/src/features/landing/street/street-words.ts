import { politeWords, type Voice } from "@streetthai/content";
import { FREE_TRIAL_DAYS } from "@streetthai/entitlements/client";
import { highPoliteWord } from "../../../lib/high-polite-word.ts";
import { PASS_PRICE } from "../../paywall/offer.ts";
import type { StreetContent, StreetTopic } from "./street-content.ts";

export const streetWords = {
  start: "Start free",
  goOn: "Go on",
  title: ["Learn the Thai you", "need to live in Thailand"],
  what: "StreetThai teaches you everyday phrases, right in your browser.",
  examples: "Order a drink, tell the driver where to stop, and chat with the neighbours.",
  hear: "Hear it",
  sound: { on: "Turn on sound", off: "Turn off sound" },
  app: "The line under each word shows how your voice moves",
  stall: ["Learn what to say,", "and what you’ll hear back"],
  ride: ["Get dropped off", "where you want"],
  tone: { title: ["One tone turns", "far into near"], hint: "Pull the ball down" },
  bee: {
    title: ["Your neighbour Bee asks", "if you’ve eaten"],
    aside: "It’s another way of saying hello.",
  },
  lights: {
    further: {
      roof: ["Buses, hotels", "and rainy days"],
      "last-light": ["Friends, beach days", "and birthdays"],
    },
    hint: {
      what: "Each light is a topic.",
      mouse: "Click one to hear a phrase.",
      touch: "Tap one to hear a phrase.",
      further: "Tap a light to hear a phrase.",
    },
    string: "Topics, one light each",
    chosen: "The topic you chose",
  },
  list: {
    how: "Here’s one phrase from each. Press Play to hear it.",
    free: "Free, no account needed",
  },
  before: "Before you start",
  politeWord: "polite word",
} as const;

export const forWhom = {
  male: "for men",
  female: "for women",
} as const satisfies Readonly<Record<Voice, string>>;

export const freePhrasesNote = (count: number) =>
  [`${count} free phrases,`, "no account needed"] as const;

export const swapLabel = (meaning: string) => `Or say: “${typeset(meaning)}”`;

export function countedWords(street: StreetContent, freePhrases: number) {
  const free = street.topics.filter(({ isFree }) => isFree).map(({ title }) => title);
  const all = street.topics.length;
  const first = `The first ${spelled(free.length)}`;
  return {
    lights: [`${all} topics.`, `${capital(spelled(free.length))} are free.`],
    free: `${free.length} free topics`,
    which: { roof: "Topics 8 to 17.", "last-light": `Topics 18 to ${all}.` },
    all: `All ${all} topics`,
    seeAll: `See all ${all} topics`,
    withPass: `Free for ${FREE_TRIAL_DAYS} days, then ${PASS_PRICE} a month`,
    end: {
      title: `Start with ${freePhrases} free phrases`,
      line: `${first} topics are free, and you don’t need an account.`,
      trial: `Want all ${all} topics? Try them free for ${FREE_TRIAL_DAYS} days, then it’s ${PASS_PRICE} a month. You need an account and a card or PayPal.`,
    },
    questions: [
      {
        ask: "What do I get for free?",
        answer: `${first} topics: ${listed.format(free)}. That’s ${freePhrases} phrases. Tap “${streetWords.start}” to open the app. You don’t need an account.`,
      },
      {
        ask: "What does the rest cost?",
        answer: `${PASS_PRICE} a month for all ${all} topics, ${street.phrases} phrases in all, after a free ${FREE_TRIAL_DAYS}-day trial. To start the trial, you need an account and a card or PayPal. We email you two days before the first payment, and you can cancel in Settings.`,
      },
      ...sameQuestions,
    ],
  } as const;
}

export const countPhrases = (count: number) => `${count} phrases`;

export const trialWords = `${FREE_TRIAL_DAYS}-day free trial`;

export const seePhrases = ({ phrases, isFree }: Pick<StreetTopic, "phrases" | "isFree">) =>
  `See all ${phrases}${isFree ? " free" : ""} phrases`;

export function lightLabel({ title, isFree }: StreetTopic, meaning: string | undefined): string {
  const name = isFree ? `${title}, free` : title;
  return meaning === undefined ? name : `${name}: hear “${typeset(meaning)}”`;
}

export function typeset(text: string): string {
  return text.replaceAll("'", "’");
}

const { male, female } = politeWords;

const sameQuestions = [
  {
    ask: "Why not just use a translation app?",
    answer:
      "Translation apps are great for anything complicated. But for a drink, a taxi or a chat with your neighbour, it’s nicer to say it yourself and understand the usual replies.",
  },
  {
    ask: "Do I need to read Thai?",
    answer:
      "No. Phrases are written in the Latin alphabet, and a short guide explains the unusual letters. If you get stuck, show the other person the Thai on your screen.",
  },
  {
    ask: "Do men and women say different things?",
    answer: `Mostly just the polite word at the end: ${male.syllable.soundSpelling} for men, ${female.syllable.soundSpelling} for women, or ${highPoliteWord} in a question. Choose yours once, and the app uses it in every phrase.`,
  },
  {
    ask: "Are the voices real people?",
    answer: "No. They’re AI voices, one male and one female, and you can slow them down.",
  },
  {
    ask: "Does it check my pronunciation?",
    answer: "No. Listen, follow the line under each word and say it out loud.",
  },
  {
    ask: "Do I have to install anything?",
    answer: "No. StreetThai runs in your browser. Phrases you’ve already played work offline too.",
  },
] as const;

const listed = new Intl.ListFormat("en-US", { type: "conjunction" });

function capital(word: string): string {
  return `${word.charAt(0).toUpperCase()}${word.slice(1)}`;
}

function spelled(count: number): string {
  return ["no", "one", "two", "three", "four", "five", "six"][count] ?? `${count}`;
}
