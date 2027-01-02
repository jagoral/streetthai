import { at, says, type Comeback } from "../script.ts";

export const comebacks: readonly Comeback[] = [
  {
    afterDays: 7,
    fromEvening: 2,
    first: ["The street has made up its mind: you were up north, and you bought a boat."],
    after: [],
    gecko: "I hear you have a boat now. Nobody tells me anything.",
  },
  {
    afterDays: 21,
    fromEvening: 2,
    first: [
      at("stall"),
      says.cook("long-time-no-see", "The cook calls you from across the street."),
      "Somebody pushes a chair towards you.",
    ],
    after: ["They have heard that you were on television, but only from behind."],
    gecko: "You were away? I thought you were in the kitchen.",
    question: "Who is calling out to you at the stall?",
  },
  {
    afterDays: 21,
    fromEvening: 9,
    first: [
      at("stall"),
      says.cook(
        ["not-spicy-back", "long-time-no-see"],
        "“The not-spicy one is back!” calls the cook.",
      ),
      "Somebody pushes a chair towards you.",
    ],
    after: ["They have heard that you were on television, but only from behind."],
    gecko: "You were away? I thought you were in the kitchen.",
    question: "Who is calling out to you at the stall?",
  },
];
