import type { AnswerList, LineId } from "../lines.ts";
import { itsNothing, sayLetsGo } from "./story-parts.ts";
import { you, type Anywhere, type Lines } from "../script.ts";

const askedWith =
  (question: Lines, ...after: readonly Lines[]): Around =>
  (line) =>
  (they) => [they(question), you(line), ...after.map((lines) => they(lines))];

const after =
  (situation: string, reply: Lines): Around =>
  (line) =>
  (they) => [situation, you(line), they(reply)];

const each = (between: Around, ...lines: readonly LineId[]) =>
  Object.fromEntries(lines.map((line) => [line, between(line)] as const));

const haveYouEaten = ["im-good#2", "eaten-yet"] as const;
const whereWereYou = ["core-where-go-yesterday", "what-did-you-do-yesterday"] as const;

export const anywhere: Readonly<Record<LineId, Anywhere>> = {
  ...each(askedWith(haveYouEaten), "ive-eaten", "eaten-already", "there-yet#1", "not-yet-hungry"),
  ...each(askedWith(haveYouEaten), "core-hungry-already"),
  ...each(askedWith("hows-it-going"), "im-good", "hows-it-going#2", "im-happy", "a-little-sad"),
  ...each(askedWith("are-you-tired"), "are-you-tired#1", "are-you-tired#2"),
  ...each(askedWith("are-you-tired"), "im-sleepy", "worn-out", "core-tired-want-to-rest"),
  ...each(askedWith("are-you-tired", "are-you-tired#1"), "and-you"),
  ...each(askedWith("where-off-to"), "where-off-to#2", "out-for-walk", "core-going-back-home"),
  ...each(
    askedWith("where-off-to"),
    "core-going-to-work",
    "core-meet-a-friend",
    "core-going-back-to-room",
  ),
  ...each(askedWith(whereWereYou), "went-to-work", "what-did-you-do-yesterday#1"),
  ...each(askedWith(whereWereYou), "what-did-you-do-yesterday#2"),
  ...each(askedWith("free-tonight"), "free-tonight#1", "core-not-free-today", "core-have-to-work"),
  ...each(askedWith("at-the-weekend"), "at-the-weekend#1", "at-the-weekend#2"),
  ...each(askedWith("what-do-you-like-doing"), "like-cooking", "like-music"),
  ...each(
    askedWith("what-do-you-like-doing"),
    "what-do-you-like-doing#1",
    "what-do-you-like-doing#2",
  ),
  ...each(
    askedWith("play-any-sports"),
    "play-any-sports#1",
    "play-any-sports#2",
    "dont-like-running",
  ),
  ...each(askedWith("yes-i-have#1"), "like-it-a-lot", "yes-i-like-it", "delicious"),
  ...each(askedWith(["yes-i-have#1", "do-you-like-thailand"]), "do-you-like-thailand#2"),
  ...each(askedWith(["are-you-married", "not-married-yet#1"]), "not-married-yet", "im-married"),
  ...each(askedWith("do-you-like-thailand"), "like-thailand"),
  ...each(askedWith("slept-well"), "slept-well#1", "slept-well#2", "cant-sleep"),
  "why#2": (they) => [they("a-little-sad#1"), itsNothing],
  ...each(askedWith("how-long-here"), "here-a-week", "how-long-here#1", "how-long-here#2"),
  ...each(askedWith("want-to-try-some"), "want-to-try-some#2", "no-thank-you"),
  ...each(askedWith("want-to-try-some", "yes-please#2"), "yes-please"),
  ...each(askedWith("lets-go-eat", "great"), "lets-go-eat#1"),
  "build-go": (they) => [they("lets-go-eat"), sayLetsGo, they("great")],
  "no-no": (they) => [they("happy-birthday"), "It isn't your birthday.", you("no-no")],
  ...each(askedWith("why", "dont-know#1"), "dont-know"),
  "no-worries": (they) => [
    they("sorry"),
    "Your glass of water lies on the ground.",
    you("no-worries"),
    they("thank-you#1"),
  ],
  ...each(after("A lorry drives past, and you hear only half.", "hows-it-going"), "sorry-what"),
  ...each(after("Even the walls are warm today.", "so-hot-today#1"), "so-hot-today"),
  ...each(after("A Thai book looks out of your bag.", "learning-thai#1"), "learning-thai"),
  "thank-you": (they) => [
    they("yes-please#2"),
    "It is a small bottle of water, because the day was hot.",
    you("thank-you"),
    they("no-worries"),
  ],
  ...each(after("It was a big favor.", "no-worries"), "thank-you-so-much"),
  ...each(after("Two of your mangos aren't for you.", "thank-you#1"), "brought-you-something"),
  ...each(after("You still have a mango in your bag.", "thank-you#1"), "yes-please#2"),
  ...each(after("Today you ask first.", ["ive-eaten", "eaten-yet#2"]), "eaten-yet"),
  ...each(after("Everybody laughs, and you missed the reason.", "why#2"), "why"),
  ...each(
    after("Something ran along your wall last night.", "gecko-in-my-room#1"),
    "gecko-in-my-room",
  ),
  ...each(after("Today you ask first.", "hows-it-going#1"), "hows-it-going"),
  ...each(after("That was a yawn, and it wasn't yours.", "are-you-tired#1"), "are-you-tired"),
  ...each(after("That was a yawn, and it wasn't yours.", "slept-well#2"), "slept-well"),
  ...each(after("It is nearly evening.", "free-tonight#1"), "free-tonight"),
};

export const aboutPictures: Readonly<Record<AnswerList, Around>> = {
  dishes: askedWith("eaten-already#1"),
  days: askedWith(whereWereYou),
};

export const elsewhere = "For a moment you are somewhere else on your street.";

type Around = (line: LineId) => Anywhere;
