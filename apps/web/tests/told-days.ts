import { dayPictures, dayPictureWords } from "../src/features/days/day-picture-words.ts";
import type { DayTold, Told } from "../src/features/days/diary-entry.ts";
import { personHeard, talkHeld } from "./diary-samples.ts";

const eaten = "Have you eaten yet?";
const had = "What did you have?";
const did = "What did you do yesterday?";

const secondSentences = {
  delicious: "It was really delicious.",
  "too-spicy": "It was a bit too spicy.",
  "its-good": "It was good.",
  "not-very-good": "It was not very good.",
  "sea-is-beautiful": "The sea is beautiful.",
  "that-hurts": "Ow, that hurts!",
  "that-was-fun": "That was so much fun!",
  "worn-out": "I was worn out.",
} as const;

/** Two months of somebody who has told a day on most evenings: 43 days, six whole talks and six real people. */
export const twoMonths: readonly Told[] = [
  day(
    "2026-11-02",
    "food/did-not-eat",
    "nothing yet",
    eaten,
    "Not yet. I'm hungry!",
    "not-yet-hungry",
  ),
  {
    ...day("2026-11-03", "food/own-dish", "lasagne", had, "Lasagne.", undefined),
    ownWord: "Lasagne",
  },
  day("2026-11-04", "days/work-desk", "", did, "I was working.", "what-are-you-doing#2"),
  day(
    "2026-11-06",
    "days/dinner-friends",
    "",
    did,
    "I went out with friends.",
    "at-the-weekend#2",
    "delicious",
  ),
  day("2026-11-07", "days/market", "", did, "I went to the market.", "where-off-to#2"),
  day(
    "2026-11-08",
    "days/stayed-home",
    "",
    did,
    "I stayed at home.",
    "what-did-you-do-yesterday#1",
  ),
  day(
    "2026-11-09",
    "food/fried-rice",
    "fried rice",
    had,
    "Fried rice.",
    "word-fried-rice",
    "delicious",
  ),
  day("2026-11-10", "days/heavy-rain", "", did, "It rained.", "its-raining"),
  day("2026-11-11", "days/gym", "", did, "I went to the gym.", "word-go-to-the-gym"),
  day("2026-11-13", "food/noodles", "noodles", had, "Noodles.", "word-noodles", "too-spicy"),
  day("2026-11-14", "days/cinema", "", did, "I watched a film.", "word-watching-films"),
  day("2026-11-15", "days/laundry", "", did, "I stayed at home.", "what-did-you-do-yesterday#1"),
  day(
    "2026-11-16",
    "food/did-not-eat",
    "nothing yet",
    had,
    "Not yet. I'm hungry!",
    "not-yet-hungry",
  ),
  day("2026-11-17", "days/traffic-jam", "", did, "I was bored.", "im-bored"),
  day("2026-11-20", "days/work-desk", "", did, "I was working.", "what-are-you-doing#2"),
  day("2026-11-21", "days/cooked-home", "", did, "I cooked.", "word-cooking", "its-good"),
  day("2026-11-22", "days/book", "", did, "I was reading.", "word-reading"),
  day("2026-11-23", "food/fried-rice", "fried rice", had, "Fried rice.", "word-fried-rice"),
  day("2026-11-25", "days/iced-coffee", "", had, "An iced coffee.", "iced-coffee", "not-very-good"),
  day("2026-11-26", "days/very-hot", "", did, "It was so hot!", "so-hot-today"),
  day(
    "2026-11-28",
    "days/sea",
    "",
    did,
    "I went to the sea.",
    "what-did-you-do-yesterday#2",
    "sea-is-beautiful",
  ),
  day("2026-11-29", "days/island-boat", "", did, "I was on an island.", "word-island"),
  day("2026-11-30", "days/slept-in", "", did, "I slept really well.", "slept-well#1"),
  day(
    "2026-12-02",
    "food/pad-thai",
    "pad thai",
    had,
    "Pad thai with fresh shrimp.",
    "order-pad-thai-fresh-shrimp",
    "too-spicy",
  ),
  day(
    "2026-12-03",
    "days/muay-thai",
    "",
    did,
    "I did Muay Thai.",
    "word-do-muay-thai",
    "that-hurts",
  ),
  day("2026-12-04", "days/massage", "", did, "A Thai massage, for an hour.", "one-hour-massage"),
  day("2026-12-06", "days/video-call", "", did, "I stayed at home.", "what-did-you-do-yesterday#1"),
  day("2026-12-07", "days/birthday", "", did, "That was so much fun!", "that-was-fun"),
  {
    ...day("2026-12-08", "food/own-dish", "pizza", had, "Pizza.", undefined),
    ownWord: "Pizza",
  },
  day("2026-12-10", "days/skytrain", "", did, "I took the Skytrain.", "word-skytrain"),
  day("2026-12-11", "days/ill-home", "", did, "I didn't feel well.", "dont-feel-well"),
  day(
    "2026-12-14",
    "food/soup-not-spicy",
    "rice soup",
    had,
    "I've eaten already.",
    "eaten-already",
  ),
  day("2026-12-15", "days/work-cafe", "", did, "I went to a café.", "word-go-to-cafes"),
  day("2026-12-16", "days/haircut", "", did, "I had a haircut.", "a-haircut"),
  day(
    "2026-12-18",
    "days/dinner-friends",
    "",
    did,
    "I went out with friends.",
    "at-the-weekend#2",
    "delicious",
  ),
  day("2026-12-19", "days/mountains", "", did, "I went hiking.", "word-hike"),
  day("2026-12-20", "days/waterfall", "", did, "I was at a waterfall.", "word-waterfall"),
  day("2026-12-21", "days/bus", "", did, "I missed my bus.", "missed-my-bus"),
  day("2026-12-23", "days/street-food", "", had, "It was really delicious.", "delicious"),
  day(
    "2026-12-25",
    "days/visit",
    "",
    did,
    "I went out with friends.",
    "at-the-weekend#2",
    "that-was-fun",
  ),
  day(
    "2026-12-28",
    "days/nothing-special",
    "",
    did,
    "Nothing much.",
    "what-are-you-doing#1",
    "worn-out",
  ),
  day("2026-12-30", "days/games", "", did, "I played games.", "word-play-games", "that-was-fun"),
  day("2027-01-01", "food/noodles", "noodles", had, "Noodles.", "word-noodles", "delicious"),
  talkHeld("2026-11-11", { talk: "lunch-with-ploy" }),
  talkHeld("2026-11-20", {
    talk: "lunch-for-four",
    name: "Lunch for four",
    picture: "ploy/lunch-four",
  }),
  talkHeld("2026-11-30", {
    talk: "dinner-at-the-stall",
    name: "Dinner at the stall",
    picture: "stall/dinner",
  }),
  talkHeld("2026-12-11", {
    talk: "ride-in-the-rain",
    to: "The driver",
    name: "A ride home in the rain",
    picture: "ride/rain-ride",
  }),
  talkHeld("2026-12-23", {
    talk: "air-con-is-broken",
    to: "The landlady",
    name: "The air con is broken",
    picture: "home/air-con",
  }),
  talkHeld("2027-01-02", { talk: "at-the-market", name: "At the market", picture: "trips/market" }),
  personHeard("2026-11-05", { line: "eaten-already" }),
  personHeard("2026-11-12", { who: "A cook", english: "How spicy?", line: "holy-basil-and-egg#1" }),
  personHeard("2026-11-19", {
    who: "A driver",
    english: "Where are you off to?",
    line: "where-off-to",
  }),
  personHeard("2026-12-02", {
    who: "A friend",
    english: "Not yet. I'm hungry!",
    line: "not-yet-hungry",
  }),
  personHeard("2026-12-18", {
    english: "I'm tired, so I'm going home now.",
    line: "tired-so-going-home",
  }),
  personHeard("2026-12-29", {
    who: "A neighbour",
    english: "hungry",
    line: "word-hungry",
    caught: "word",
  }),
].toSorted((one, other) => byDate(one, other));

/** The same person after their first week. */
export const firstWeek: readonly Told[] = twoMonths.filter((told) => told.day <= "2026-11-07");

export const firstDay: readonly Told[] = twoMonths.slice(0, 1);

/** The 42 lines that they have said from memory on two days or more. */
export const learnedLines: readonly string[] = [
  ...["not-spicy", "how-much", "check-bill", "too-spicy", "iced-coffee", "have-this-one"],
  ...["delicious", "its-good", "not-very-good", "to-this-place"],
  ...["stop-here", "missed-my-bus", "good-idea", "im-good", "a-haircut"],
  ...["hello", "thank-you", "sorry", "yes-please", "no-thank-you", "say-that-again"],
  ...["speak-slowly", "dont-know", "eaten-yet", "eaten-already", "not-yet-hungry", "and-you"],
  ...["live-here", "yes-i-like-it", "out-for-walk", "where-toilet"],
  ...["work-online", "work-at-a-company", "less-sweet"],
  ...["less-spicy", "can-eat-spicy", "doesnt-work"],
  ...["this-is-my-friend", "so-hot-today", "sea-is-beautiful", "its-raining"],
  "one-hour-massage",
];

function byDate(one: Told, other: Told): number {
  return one.day < other.day ? -1 : one.day === other.day ? 0 : 1;
}

/** One answer of an evening. `more` is the id of the second sentence. */
function day(
  date: string,
  picture: string,
  word: string,
  question: string,
  english: string,
  line: string | undefined,
  more?: keyof typeof secondSentences,
): DayTold {
  return {
    kind: "day",
    day: date,
    to: "Ploy",
    picture,
    word: word === "" ? wordOf(picture) : word,
    question,
    english,
    ...(line !== undefined && { line }),
    ...(more !== undefined && { more: { line: more, english: secondSentences[more] } }),
  };
}

function wordOf(picture: string): string {
  const name = dayPictures.find((one) => picture === `days/${one}`);
  if (name === undefined) throw new Error(`${picture} needs a word`);
  return dayPictureWords[name];
}
