import type { AnswerList, LineId } from "../lines.ts";
import { itsNothing } from "./story-parts.ts";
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

const musicTomorrow = "Tomorrow there is music at the market.";

const telling =
  (truth: string, question: Lines, ...replies: readonly Lines[]): Around =>
  (line) =>
  (they) => [truth, they(question), you(line), ...replies.map((lines) => they(lines))];

/** Pictures of a day that answer how it was, and not what somebody did. */
export const tellsNoPlace: readonly LineId[] = [
  "that-was-fun",
  "im-happy",
  "weather-today#1",
  "what-are-you-doing#1",
  "worn-out",
  "iced-coffee",
  "dont-feel-well",
  "im-bored",
  "its-raining",
  "slept-well#1",
  "delicious",
];

const whatDidYouDo = ["what-did-you-do-yesterday", "core-where-go-yesterday"] as const;

const haveYouEaten = (truth: string) =>
  notIn(["at a table"], telling(truth, ["im-good#2", "eaten-yet"]));
const whereOffTo = notIn(
  ["at the stall", "at a table", "on the way", "on a ride"],
  askedWith("where-off-to"),
);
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
const whatWouldYouLike = askedWith("eat-here#1", "no-bag#1");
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
  ...each(haveYouEaten("You ate an hour ago."), "ive-eaten", "eaten-already"),
  ...each(
    haveYouEaten("Your stomach is empty."),
    "there-yet#1",
    "not-yet-hungry",
    "core-hungry-already",
  ),
  ...each(askedWith("hows-it-going"), "im-good", "hows-it-going#2", "im-happy", "a-little-sad"),
  ...each(telling("It was a long day.", "are-you-tired"), "are-you-tired#1", "im-sleepy"),
  ...each(telling("It was a long day.", "are-you-tired"), "worn-out", "core-tired-want-to-rest"),
  ...each(telling("You slept very well last night.", "are-you-tired"), "are-you-tired#2"),
  "and-you": (they) => [
    they("are-you-tired"),
    "You nod. Now you want to know it, too.",
    you("and-you"),
    they("are-you-tired#1"),
  ],
  ...each(whereOffTo, "where-off-to#2", "out-for-walk", "core-going-back-home"),
  ...each(whereOffTo, "core-going-to-work", "core-meet-a-friend", "core-going-back-to-room"),
  ...each(askedWith(whatDidYouDo), "went-to-work", "what-did-you-do-yesterday#1"),
  ...each(askedWith(whatDidYouDo), "what-did-you-do-yesterday#2"),
  ...each(telling("You have no plans for tonight.", "free-tonight"), "free-tonight#1"),
  ...each(
    telling("You still have to work tonight.", "free-tonight"),
    "free-tonight#2",
    "core-not-free-today",
    "core-have-to-work",
  ),
  ...each(askedWith("at-the-weekend"), "at-the-weekend#1", "at-the-weekend#2"),
  ...each(askedWith("what-do-you-like-doing"), "like-cooking", "like-music"),
  ...each(
    askedWith("what-do-you-like-doing"),
    "what-do-you-like-doing#1",
    "what-do-you-like-doing#2",
  ),
  ...each(askedWith("play-any-sports"), "play-any-sports#1", "play-any-sports#2"),
  ...each(didYouLikeIt, "like-it-a-lot", "yes-i-like-it", "delicious"),
  ...each(askedWith(["yes-i-have#1", "do-you-like-thailand"]), "do-you-like-thailand#2"),
  ...each(askedWith(["are-you-married", "not-married-yet#1"]), "not-married-yet", "im-married"),
  ...each(askedWith("do-you-like-thailand"), "like-thailand"),
  ...each(askedWith("slept-well"), "slept-well#1", "slept-well#2", "cant-sleep"),
  "why#2": (they) => [they("a-little-sad#1"), itsNothing],
  ...each(telling("You can't eat any more.", "want-to-try-some"), "want-to-try-some#2"),
  ...each(telling("You don't like this fruit.", "want-to-try-some", "no-worries"), "no-thank-you"),
  ...each(telling("It smells very good.", "want-to-try-some", "yes-please#2"), "yes-please"),
  "no-no": (they) => [they("happy-birthday"), "It isn't your birthday.", you("no-no")],
  ...each(askedWith("hobby-like-running", "oh-i-see"), "dont-like-running"),
  "dont-know": (they) => [
    "You are laughing, and you can't stop.",
    they("why"),
    you("dont-know"),
    they("dont-know#1"),
  ],
  ...each(
    notIn(["on a ride"], (line) => (they) => [
      they("sorry"),
      "Ow! That was your foot.",
      you(line),
      they("thank-you#1"),
    ]),
    "no-worries",
  ),
  ...each(after("A lorry drives past, and you hear only half.", "sorry#2"), "sorry-what"),
  ...each(after("The first drops fall on your hand.", "oh-no"), "its-raining"),
  ...each(after("There is no wind.", "so-hot-today#1"), "so-hot-today"),
  ...each(after("You have a Thai book in your bag.", "learning-thai#1"), "learning-thai"),
  "thank-you": (they) => [
    they("yes-please#2"),
    "It is a small cake.",
    you("thank-you"),
    they("no-worries"),
  ],
  ...each(
    notIn(["on a ride"], after("Your keys were on the ground. You get them back.", "no-worries")),
    "thank-you-so-much",
  ),
  ...each(after("You have bought a mango for everybody.", "thank-you#1"), "brought-you-something"),
  ...each(after("You still have a mango in your bag.", "thank-you#1"), "yes-please#2"),
  ...each(
    notIn(
      ["at a table"],
      after("You ask what everybody here asks.", ["ive-eaten", "eaten-already"]),
    ),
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
  ...each(after("You want to know how they are.", "hows-it-going#1"), "hows-it-going"),
  ...each(after("Somebody yawns, and it isn't you.", "are-you-tired#1"), "are-you-tired"),
  ...each(after("Somebody yawns, and it isn't you.", "slept-well#2"), "slept-well"),
  ...each(after("It is nearly evening.", "free-tonight#1"), "free-tonight"),
  ...each(askedWith("what-are-you-doing"), "what-are-you-doing#1"),
  ...each(askedWith("do-you-like-films"), "do-you-like-films#2"),
  ...each(telling(musicTomorrow, "want-to-come-along", "great"), "want-to-come-along#1"),
  ...each(
    telling("You still have to work today.", "want-to-come-along", "cant-go-today#2"),
    "cant-go-today",
  ),
  ...each(telling(musicTomorrow, "want-to-come-along", "great"), "good-idea"),
  ...each(askedWith("ever-been-to-chiang-mai"), "ever-been-to-chiang-mai#2", "yes-i-have"),
  ...each(askedWith("ever-been-to-chiang-mai", "never-been#1"), "never-been"),
  ...each(askedWith("rain-today", "oh-i-see"), "dont-think-so", "not-sure", "maybe"),
  ...each(askedWith("so-hot-today"), "think-so-too"),
  ...each(askedWith("learning-thai#2", "not-that-good-yet#1"), "not-that-good-yet"),
  ...each(askedWith("on-my-way#2", "on-my-way#1"), "core-five-minutes"),
  ...each(
    notIn(["at work"], (line) => (they) => [
      "There is a new drink at work, and you tried it.",
      they("yes-i-have#1"),
      you(line),
      they("oh-no"),
    ]),
    "not-very-good",
  ),
  "me-too": (they) => ["Tomorrow nobody works.", they("im-happy"), you("me-too")],
  "what-a-pity": (they) => [
    "On Saturday there is music at the market, and you don't want to go alone.",
    they("core-want-to-go-but-cant"),
    you("what-a-pity"),
  ],
  really: (they) => [
    "You want to pay for two iced coffees.",
    they("paid-already"),
    you("really"),
    they("thats-right"),
  ],
  "like-mango-best": (they) => [
    "Three kinds of fruit, and you can have one.",
    they("like-it-a-lot#2"),
    you("like-mango-best"),
  ],
  "let-me-think": (they) => [they("core-what-to-eat"), you("let-me-think"), they("just-looking#1")],
  "ive-forgotten": (they) => [
    "You learned a new word this morning.",
    they("whats-this-in-thai"),
    you("ive-forgotten"),
    they("no-worries"),
  ],
  "you-can-do-it": (they) => [
    "A new phone, and nothing works yet.",
    they("its-difficult"),
    you("you-can-do-it"),
    they("thank-you#1"),
  ],
  "what-time": (they) => [
    "You want to watch a film together tomorrow.",
    you("what-time"),
    they("see-you-at-seven"),
  ],
  ...each(
    given(
      {
        "at the stall": "A big spoon comes towards your plate.",
        "at a table": "A big spoon comes towards your plate.",
      },
      askedWith("just-a-little#2", "yes-please#2"),
    ),
    "just-a-little",
  ),
  ...each(after("At last there is some wind.", "nice-and-cool#1"), "nice-and-cool"),
  ...each(after("You have bought two iced coffees.", "thank-you-so-much"), "my-treat"),
  ...each(after("You have cut a mango into small pieces.", "yes-please"), "want-to-try-some"),
  ...each(after("Your room has no window to the street.", "weather-today#1"), "weather-today"),
  ...each(after("You want to wash your shirts.", "dont-think-so"), "rain-today"),
  ...each(after("You need one for tomorrow.", "yes-please#2"), "have-an-umbrella"),
  ...each(after("You have just said a long sentence.", "thats-right"), "said-that-right"),
  ...each(
    after("Your Thai book is open on page forty.", "difficult-but-fun#1"),
    "difficult-but-fun",
  ),
  ...each(after("A long sentence, but you know each word.", "i-understand#1"), "i-understand"),
  ...each(after("You have said that you can fly.", "just-joking#1"), "just-joking"),
  ...each(after("The gecko has fallen into an empty cup.", "think-so-too"), "so-funny"),
  ...each(
    after("Three oranges in the air, and none of them falls.", "thank-you#1"),
    "so-good-at-this",
  ),
  ...each(
    after("You see a photo of a sister with her new baby.", "thank-you-so-much"),
    "congratulations",
  ),
  ...each(
    after("Your phone rings in the middle of a sentence.", "wait-a-moment#1"),
    "wait-a-moment",
  ),
  ...each(after("Two heavy bags, and you have a free hand.", "can-i-help#1"), "can-i-help"),
  ...each(after(musicTomorrow, "id-like-to-go#1"), "id-like-to-go"),
  ...each(after("You can't open this bottle.", "can-you-do-it#2"), "can-you-do-it"),
  ...each(notIn(eating, after("There is nothing to do today.", "me-too")), "im-bored"),
  ...each(after("There is no photo of you two yet.", "great"), "photo-together"),
  ...each(
    after("You want to watch a film together tomorrow.", "see-you-tomorrow#1"),
    "see-you-at-seven",
  ),
  ...each(after(musicTomorrow, "want-to-come-along#1"), "want-to-come-along"),
};

export const aboutPictures: Readonly<Record<AnswerList, Around>> = {
  dishes: (line) => (they, moment) =>
    moment === "at the stall"
      ? whatWouldYouLike(line)(they, moment)
      : whatDidYouHave(line)(they, moment),
  days: (line) => (they, moment) =>
    tellsNoPlace.includes(line) ? undefined : askedWith(whatDidYouDo)(line)(they, moment),
};

export const lookBack: LookBack = {
  to: {
    desk: "One day, at work.",
    "lunch-two": "One day, at lunch.",
    market: "One day, at the market.",
    stall: "One day, at the stall.",
    motorbike: "One day, with the driver.",
    dinner: "One day, at the long table.",
    door: "One day, at your door.",
    traffic: "One day, on the way home.",
    "air-con": "One day, in your room.",
  },
  from: { dinner: 14 },
  ordersFor: {
    place: "stall",
    to: "cook",
    reasons: [
      "Ploy is on the phone. You order for her.",
      "Golf is hungry, too. You order for him.",
      "Your landlady doesn't have her glasses. You order for her.",
    ],
    reply: "no-bag#1",
  },
  back: "That was another day. And this is today:",
};

type Around = (line: LineId) => Anywhere;
