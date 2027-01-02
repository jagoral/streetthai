import type { AnswerList, LineId } from "../lines.ts";
import { itsNothing, sayLetsGo } from "./story-parts.ts";
import { you, type Anywhere, type Lines, type LookBack, type MomentKind } from "../script.ts";

const askedWith =
  (question: Lines, ...after: readonly Lines[]): Around =>
  (line) =>
  (they) => [they(question), you(line), ...after.map((lines) => they(lines))];

const after =
  (situation: string, reply: Lines): Around =>
  (line) =>
  (they) => [situation, you(line), they(reply)];

/** Only in these kinds of moments, each with the sentence that gives the reason there. */
const given =
  (reasons: Partial<Readonly<Record<MomentKind, string>>>, around: Around): Around =>
  (line) =>
  (they, moment) => {
    const reason = reasons[moment];
    const turns = around(line)(they, moment);
    return reason === undefined || turns === undefined ? undefined : [reason, ...turns];
  };

const notIn =
  (moments: readonly MomentKind[], around: Around): Around =>
  (line) =>
  (they, moment) =>
    moments.includes(moment) ? undefined : around(line)(they, moment);

const each = (between: Around, ...lines: readonly LineId[]) =>
  Object.fromEntries(lines.map((line) => [line, between(line)] as const));

const whereWereYou = ["core-where-go-yesterday", "what-did-you-do-yesterday"] as const;

const haveYouEaten = notIn(["at a table"], askedWith(["im-good#2", "eaten-yet"]));
const whereOffTo = notIn(["at a table", "on a ride"], askedWith("where-off-to"));
const didYouLikeIt = given(
  {
    "at home": "Your box from the stall is empty.",
    "at work": "Your lunch box is empty.",
    "at the stall": "Your plate is empty.",
    "at a table": "Your plate is empty.",
    "on the way": "Your box from the stall is empty.",
    "on a ride": "Your box from the stall is empty.",
  },
  askedWith("yes-i-have#1"),
);
const eating = ["at the stall", "at a table", "on a ride"] as const;
const tryThis = {
  "at home": "There is fruit on the stairs.",
  "at work": "There is fruit on the desk.",
  "at the stall": "A full spoon comes towards you.",
  "at a table": "A full spoon comes towards your plate.",
} as const;
const whatDidYouHave = given(
  {
    "at home": "There is sauce on your shirt.",
    "at work": "Your lunch box is empty.",
    "on the way": "There is sauce on your shirt.",
    "on a ride": "There is sauce on your shirt.",
  },
  askedWith("eaten-already#1"),
);

export const anywhere: Readonly<Record<LineId, Anywhere>> = {
  ...each(haveYouEaten, "ive-eaten", "eaten-already", "there-yet#1", "not-yet-hungry"),
  ...each(haveYouEaten, "core-hungry-already"),
  ...each(askedWith("hows-it-going"), "im-good", "hows-it-going#2", "im-happy", "a-little-sad"),
  ...each(askedWith("are-you-tired"), "are-you-tired#1", "are-you-tired#2"),
  ...each(askedWith("are-you-tired"), "im-sleepy", "worn-out", "core-tired-want-to-rest"),
  ...each(askedWith("are-you-tired", "are-you-tired#1"), "and-you"),
  ...each(whereOffTo, "where-off-to#2", "out-for-walk", "core-going-back-home"),
  ...each(whereOffTo, "core-going-to-work", "core-meet-a-friend", "core-going-back-to-room"),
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
  ...each(didYouLikeIt, "like-it-a-lot", "yes-i-like-it", "delicious"),
  ...each(askedWith(["yes-i-have#1", "do-you-like-thailand"]), "do-you-like-thailand#2"),
  ...each(askedWith(["are-you-married", "not-married-yet#1"]), "not-married-yet", "im-married"),
  ...each(askedWith("do-you-like-thailand"), "like-thailand"),
  ...each(askedWith("slept-well"), "slept-well#1", "slept-well#2", "cant-sleep"),
  "why#2": (they) => [they("a-little-sad#1"), itsNothing],
  ...each(askedWith("how-long-here"), "here-a-week", "how-long-here#1", "how-long-here#2"),
  ...each(given(tryThis, askedWith("want-to-try-some")), "want-to-try-some#2", "no-thank-you"),
  ...each(given(tryThis, askedWith("want-to-try-some", "yes-please#2")), "yes-please"),
  ...each(notIn(eating, askedWith("lets-go-eat", "great")), "lets-go-eat#1"),
  ...each(
    notIn(eating, () => (they) => [they("lets-go-eat"), sayLetsGo, they("great")]),
    "build-go",
  ),
  "no-no": (they) => [they("happy-birthday"), "It isn't your birthday.", you("no-no")],
  ...each(askedWith("why", "dont-know#1"), "dont-know"),
  ...each(
    notIn(["on a ride"], (line) => (they) => [
      they("sorry"),
      "Your glass of water lies on the ground.",
      you(line),
      they("thank-you#1"),
    ]),
    "no-worries",
  ),
  ...each(after("A lorry drives past, and you hear only half.", "sorry#2"), "sorry-what"),
  ...each(after("There is no wind at all.", "so-hot-today#1"), "so-hot-today"),
  ...each(after("A Thai book looks out of your bag.", "learning-thai#1"), "learning-thai"),
  "thank-you": (they) => [
    they("yes-please#2"),
    "It is a small bottle of water.",
    you("thank-you"),
    they("no-worries"),
  ],
  ...each(after("A quick hand catches your keys.", "no-worries"), "thank-you-so-much"),
  ...each(after("Two of your mangos aren't for you.", "thank-you#1"), "brought-you-something"),
  ...each(after("You still have a mango in your bag.", "thank-you#1"), "yes-please#2"),
  ...each(
    notIn(["at a table"], after("Today you ask first.", ["ive-eaten", "eaten-yet#2"])),
    "eaten-yet",
  ),
  ...each(
    given(
      {
        "at home": "A loud laugh comes through the wall.",
        "at work": "Everybody laughs, and you missed the reason.",
        "at the stall": "Everybody laughs, and you missed the reason.",
        "at a table": "Everybody laughs, and you missed the reason.",
      },
      (line) => (they) => [you(line), they("why#2")],
    ),
    "why",
  ),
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
  dishes: whatDidYouHave,
  days: askedWith(whereWereYou),
};

export const lookBack: LookBack = {
  to: {
    desk: "Earlier today, at work.",
    "lunch-two": "Earlier today, at lunch.",
    market: "Earlier today, at the market.",
    stall: "Earlier today, at the stall.",
    motorbike: "Yesterday, with the driver.",
    dinner: "Last night, at the long table.",
    rain: "Yesterday, under the umbrella.",
    door: "This morning, at your door.",
    traffic: "Yesterday, on the way home.",
    "air-con": "Last night, in your room.",
  },
  back: "That was earlier.",
};

type Around = (line: LineId) => Anywhere;
