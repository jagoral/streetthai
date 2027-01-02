import type { LineId } from "../lines.ts";
import type { Belief } from "../script.ts";

const eating = ["at the stall", "at a table"] as const;

const hungry: Belief = {
  fits: eating,
  who: ["cook"],
  line: "not-yet-hungry#1",
  believes: "You have eaten nothing.",
  truth: "You ate at home an hour ago.",
};
const veryHot: Belief = {
  fits: eating,
  who: ["cook"],
  line: "can-eat-spicy#2",
  believes: "You like it very hot.",
  truth: "You don't want any chilies.",
};
const noMango: Belief = {
  who: ["landlady"],
  line: "dont-you-like-mango",
  believes: "You don't like mango.",
  truth: "You love mango.",
};
const bad: Belief = {
  fits: eating,
  who: ["cook"],
  line: "wasnt-it-good",
  believes: "You didn't like it.",
  truth: "You liked every spoon of it.",
};
const trip = (truth: string): Belief => ({
  fits: ["at home"],
  who: ["landlady", "golf"],
  line: "core-where-did-you-go-trip",
  believes: "You were away on a trip.",
  truth,
});
const wrongPlace: Belief = {
  who: ["driver"],
  line: "to-this-place#1",
  believes: "He can find it without your map.",
  truth: "You show him the map.",
};
const further: Belief = {
  who: ["driver"],
  line: "go-straight#2",
  believes: "You want to go further.",
  truth: "You want to buy some water at this corner.",
};
const stillHungry: Belief = {
  fits: eating,
  who: ["golf", "cook"],
  line: "delicious#2",
  believes: "You are still hungry.",
  truth: "You can't eat any more.",
};
const fineWeather: Belief = {
  who: ["golf"],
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
  "not-spicy": [veryHot],
  "to-this-place": [wrongPlace],
  "stop-here": [further],
  "out-for-walk": [trip("You were on no trip. You only went around the block.")],
  "went-to-work": [trip("You were on no trip. You were at work, as always.")],
  "went-to-7-eleven": [trip("You were on no trip. You only bought some milk.")],
  "what-did-you-do-yesterday#1": [trip("You were on no trip. You were in your room all day.")],
  "friends-birthday": [
    { who: ["landlady", "cook"], line: "happy-birthday", believes: "It was your own birthday." },
  ],
  "at-the-weekend#2": [
    {
      who: ["landlady", "cook"],
      line: "came-alone#2",
      believes: "You were out alone.",
      truth: "Three friends were with you.",
    },
  ],
  "hows-it-going#2": [
    {
      who: ["golf", "landlady"],
      line: "core-are-you-free-now",
      believes: "You have time.",
      truth: "You still have a lot of work today.",
    },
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
    {
      who: ["landlady"],
      line: "came-with-partner#1",
      believes: "You have a partner.",
      truth: "You have no husband and no wife.",
    },
  ],
  "im-married": [
    {
      who: ["landlady"],
      line: "not-married-yet#1",
      believes: "You have no partner yet.",
      truth: "You have a husband or a wife.",
    },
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
