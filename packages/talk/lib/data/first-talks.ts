import { at, choose, note, says, teach, when, you, type Turns } from "../script.ts";
import { getOn } from "./story-parts.ts";

export const firstTalkWith = choose("first-talk", "Who do you want to talk to first?", {
  ploy: "Ploy, at the desk beside yours",
  cook: "The cook at the corner",
  driver: "The man with the motorbike",
  golf: "The neighbour at his door",
});

const withPloy: Turns = [
  at("desk"),
  "Half past twelve. Ploy sits at the desk beside yours. Soon she will ask you something.",
  teach("hello"),
  teach(["there-yet#1", "not-yet-hungry"]),
  teach("and-you"),
  "Now Ploy turns round.",
  says.ploy("hello#1"),
  you("hello"),
  says.ploy("im-good#2"),
  you(["there-yet#1", "not-yet-hungry"]),
  you("and-you"),
  at("desk", "lunch-eaten"),
  says.ploy(["ive-eaten", "eaten-already"]),
  "She holds out a banana.",
  says.ploy("yes-please#2"),
  you("thank-you"),
  note("“Have you eaten yet?” is a friendly hello in Thailand, with care in it."),
];

const withTheCook: Turns = [
  at("stall"),
  "A stall at the corner. The cook has two pans on the fire.",
  teach("hello"),
  teach("not-spicy"),
  "Now she looks at you.",
  says.cook("hello#1"),
  you("hello"),
  "You point at a stir-fry.",
  says.cook(["want-it-spicy", "holy-basil-and-egg#1", "have-this-one#2"]),
  you("not-spicy"),
  says.cook("no-bag#1"),
  "Your plate is ready.",
  says.cook("yes-please#2"),
  you("thank-you"),
];

const withTheDriver: Turns = [
  at("motorbike"),
  "A motorbike taxi waits at the corner. You hold up the map on your phone.",
  teach("hello"),
  teach("to-this-place"),
  teach("stop-here"),
  "Now you walk up to him.",
  you("hello"),
  says.driver("hello#1"),
  says.driver("where-off-to"),
  you("to-this-place"),
  getOn,
  "He hands you a helmet. Soon you see your street.",
  you("stop-here"),
  says.driver("stop-here#1"),
  "He stops, and you pay him.",
  you("thank-you"),
  says.driver("thank-you#1"),
];

const withGolf: Turns = [
  at("door"),
  "Your new neighbour stands at his door. He will want to know where you are going.",
  teach("hello"),
  teach("out-for-walk"),
  "Now you go out.",
  says.golf("hello#1"),
  you("hello"),
  says.golf("where-off-to"),
  you("out-for-walk"),
  says.golf("out-for-walk#1"),
  you("thank-you"),
];

export const firstTalk: Turns = [
  firstTalkWith,
  when(firstTalkWith, {
    ploy: withPloy,
    cook: withTheCook,
    driver: withTheDriver,
    golf: withGolf,
    unknown: withPloy,
  }),
];

const firstWords = says.landlady("word-banana", "“A banana!” she says.");
const wasItGood: Turns = [says.landlady("so-full#2", "“Was it good?” she asks."), you("delicious")];
const areYouTired: Turns = [
  says.landlady("are-you-tired", "“Are you tired?” she asks."),
  you("are-you-tired#1"),
];

export const landladyKnows: Turns = [
  when(firstTalkWith, {
    ploy: [firstWords, ...wasItGood, "Only Ploy knew about the banana."],
    cook: ["“Basil chicken!” she says.", ...wasItGood, "Only the cook saw your plate."],
    driver: [
      says.landlady("word-motorbike-taxi", "“A motorbike taxi!” she says."),
      ...areYouTired,
      "Only the driver knows which way you came.",
    ],
    golf: [
      "“Out for a walk!” she says.",
      ...areYouTired,
      "Only your neighbour knows that you went out.",
    ],
    unknown: ["She knows what you had for lunch.", ...wasItGood, "You have told nobody."],
  }),
];
