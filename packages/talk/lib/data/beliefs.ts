import type { LineId } from "../lines.ts";
import type { Belief } from "../script.ts";

const eating = ["at the stall", "at a table"] as const;

const hungry: Belief = {
  fits: eating,
  who: ["cook"],
  line: "not-yet-hungry#1",
  believes: "You have eaten nothing.",
};
const fed: Belief = {
  fits: ["at home", "at work", "on the way"],
  who: ["landlady", "golf"],
  line: "eaten-already#1",
  believes: "You have eaten already.",
};
const veryHot: Belief = {
  fits: eating,
  who: ["cook"],
  line: "can-eat-spicy#2",
  believes: "You like it very hot.",
};
const noMango: Belief = {
  who: ["landlady"],
  line: "dont-you-like-mango",
  believes: "You don't like mango.",
};
const bad: Belief = {
  fits: eating,
  who: ["cook"],
  line: "wasnt-it-good",
  believes: "You didn't like it.",
};
const trip: Belief = {
  who: ["landlady", "golf", "cook"],
  line: "core-where-did-you-go-trip",
  believes: "You were away on a trip.",
};
const wrongPlace: Belief = {
  who: ["driver"],
  line: "to-this-place#1",
  believes: "He can find it without your map.",
};
const further: Belief = {
  who: ["driver"],
  line: "go-straight#2",
  believes: "You want to go further.",
};
const stillHungry: Belief = {
  fits: eating,
  who: ["golf", "cook"],
  line: "delicious#2",
  believes: "You are still hungry.",
};
const fineWeather: Belief = {
  who: ["golf", "cook"],
  line: "im-bored#1",
  believes: "The weather is fine.",
  situation: "It has just begun to rain.",
};
const besideIt: Belief = {
  fits: ["at the stall"],
  who: ["cook"],
  line: "see-that-one#1",
  believes: "You mean the one beside it.",
  near: { right: "have-this-one#1" },
};

export const beliefs: Readonly<Record<LineId, readonly Belief[]>> = {
  "ive-eaten": [hungry],
  "eaten-already": [hungry],
  "not-yet-hungry": [fed],
  "core-hungry-already": [fed],
  "not-spicy": [veryHot],
  "to-this-place": [wrongPlace],
  "stop-here": [further],
  "out-for-walk": [trip],
  "went-to-work": [trip],
  "went-to-7-eleven": [trip],
  "what-did-you-do-yesterday#1": [trip],
  "friends-birthday": [
    { who: ["landlady", "cook"], line: "happy-birthday", believes: "It was your own birthday." },
  ],
  "what-are-you-doing#1": [
    { who: ["landlady", "golf"], line: "are-you-tired", believes: "You worked all day." },
  ],
  "at-the-weekend#2": [
    { who: ["landlady", "cook"], line: "came-alone#2", believes: "You were out alone." },
  ],
  "hows-it-going#2": [
    { who: ["golf", "landlady"], line: "core-are-you-free-now", believes: "You have time." },
  ],
  "like-it-a-lot": [noMango],
  "thats-enough": [
    {
      who: ["ploy", "landlady"],
      line: "just-a-little#2",
      believes: "You would like more.",
      situation: "Your plate is full already.",
    },
  ],
  "so-full": [stillHungry],
  "core-already-full": [stillHungry],
  delicious: [bad],
  "core-delicious-but-spicy": [bad],
  "too-spicy": [veryHot],
  "have-this-one": [besideIt],
  "not-married-yet": [
    { who: ["landlady"], line: "came-with-partner#1", believes: "You have a partner." },
  ],
  "im-married": [
    { who: ["landlady"], line: "not-married-yet#1", believes: "You have no partner yet." },
  ],
  "its-raining": [fineWeather],
  "core-raining-again": [fineWeather],
  "they-said-eaten": [
    {
      who: ["landlady"],
      line: "hasnt-your-colleague-eaten",
      believes: "Your colleague has eaten nothing.",
    },
  ],
};
