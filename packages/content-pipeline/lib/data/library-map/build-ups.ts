import type { MapBuildUp } from "./types.ts";

/** In the order they ship: "eat" and "go" first. */
export const buildUps: readonly MapBuildUp[] = [
  {
    verb: "eat",
    steps: [
      { id: "build-eat", meaning: "eat" },
      { id: "build-eat-a-meal", meaning: "eat (a meal)" },
      { phraseId: "eaten-already" },
      { phraseId: "eaten-yet" },
    ],
  },
  {
    verb: "go",
    steps: [
      { id: "build-go", meaning: "go" },
      { id: "build-go-walking", meaning: "go walking" },
      { phraseId: "out-for-walk" },
    ],
  },
  {
    verb: "can",
    steps: [
      { id: "build-can", meaning: "can" },
      { id: "build-can-i", meaning: "Can I?" },
      { phraseId: "can-i-pay-by-card" },
    ],
  },
  {
    verb: "speak",
    steps: [
      { id: "build-speak", meaning: "speak" },
      { id: "build-speak-thai", meaning: "speak Thai" },
      { id: "build-can-speak-thai", meaning: "can speak Thai" },
      { phraseId: "speak-a-little-thai" },
    ],
  },
  {
    verb: "want",
    steps: [
      { id: "build-want", meaning: "want to" },
      { id: "build-want-to-try", meaning: "want to try" },
      { phraseId: "want-to-try-this" },
    ],
  },
  {
    verb: "have",
    steps: [
      { id: "build-have", meaning: "have" },
      { id: "build-have-sunscreen", meaning: "have sunscreen" },
      { phraseId: "have-sunscreen" },
    ],
  },
  {
    verb: "like",
    steps: [
      { id: "build-like", meaning: "like" },
      { id: "build-like-mango", meaning: "I like mango." },
      { phraseId: "like-mango-best" },
    ],
  },
  {
    verb: "do",
    steps: [
      { id: "build-do", meaning: "do" },
      { id: "build-do-what", meaning: "do what?" },
      { phraseId: "what-are-you-doing" },
    ],
  },
  {
    verb: "be-at",
    steps: [
      { id: "build-be-at", meaning: "is at" },
      { id: "build-where-is-it", meaning: "Where is it?" },
      { phraseId: "where-toilet" },
    ],
  },
  {
    verb: "put-in",
    steps: [
      { id: "build-put-in", meaning: "put in" },
      { id: "build-leave-out", meaning: "leave out" },
      { phraseId: "no-chili" },
    ],
  },
  {
    verb: "pay",
    steps: [
      { id: "build-pay", meaning: "pay" },
      { id: "build-pay-separately", meaning: "pay separately" },
      { id: "build-can-pay-separately", meaning: "can pay separately" },
      { phraseId: "split-bill" },
    ],
  },
];
