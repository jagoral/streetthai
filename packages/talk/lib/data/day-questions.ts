import {
  chooseLine,
  dayQuestion,
  large,
  meaning,
  says,
  when,
  you,
  type DayQuestion,
  type Turns,
} from "../script.ts";
import type { PersonId } from "../people.ts";
import { eatenAlready, notYet } from "./story-parts.ts";

const taste = chooseLine("taste", "What is true?", {
  delicious: "delicious",
  spicy: ["core-delicious-but-spicy", "too-spicy"],
  "not-good": "not-very-good",
});

const replyToTaste: Turns = [
  says.ploy("so-full#2", "“Was it good?” she asks."),
  taste,
  when(taste, {
    delicious: [says.ploy(["sounds-good", "eaten-already#2"])],
    spicy: [says.ploy("because-its-fun#2", "Ploy wants to try that.")],
    "not-good": [says.ploy("what-a-pity", "Ploy finds that a pity.")],
    unknown: [],
  }),
];

export const dinner = dayQuestion("dinner", {
  about: "day",
  asks: [says.ploy("eaten-already#1"), "She means your last meal."],
  list: "dishes",
  answers: {
    nothing: {
      words: "nothing at all",
      say: ["there-yet#1", "not-yet-hungry"],
      after: [says.ploy(["lets-go-eat", "not-yet-hungry#1"])],
    },
  },
  after: replyToTaste,
});

export const firstDinner: DayQuestion = {
  ...dinner,
  answers: { nothing: { words: "nothing at all", say: notYet, after: [] } },
  after: [],
};

export const mealBefore = dayQuestion("meal-before", {
  about: "day",
  asks: [says.ploy("eaten-already#1"), "Now she means the meal before that."],
  list: "dishes",
  answers: { nothing: { words: "nothing at all", say: notYet, after: [] } },
  after: [],
});

const greenLight = ["He says nothing. The light turns green."] as const;

export const dinnerForTheDriver: DayQuestion = {
  ...dinner,
  asks: [
    says.driver("eaten-already"),
    says.driver("eaten-already#1"),
    "He has eaten already. Now he asks you.",
  ],
  answers: { nothing: { words: "nothing at all", say: notYet, after: greenLight } },
  after: greenLight,
};

export const ownLunch: DayQuestion = {
  ...dinner,
  id: "own-lunch",
  asks: [says.ploy("eaten-already#1")],
  after: [says.ploy(["sounds-good", "eaten-already#2"])],
};

export const whatYouBring = dayQuestion("what-you-bring", {
  about: "plans",
  asks: [
    meaning({ "order-khao-kha-moo": "Pork leg on rice." }, says.cook("order-khao-kha-moo")),
    "Tomorrow the whole street eats together. Bpâa Noi has written down pork leg for you, and that takes a whole night to cook!",
    large("What do you bring?"),
  ],
  list: "dishes",
  answers: {},
  after: [],
  quiet: "Something else",
});

function eatenWith(who: PersonId, situation: string): DayQuestion {
  return dayQuestion("eaten", {
    about: "day",
    asks: [says[who]("im-good#2"), situation],
    answers: {
      no: { say: notYet, after: [] },
      yes: { say: eatenAlready, after: [] },
    },
    after: [],
  });
}

export const eatenWithPloy = eatenWith(
  "ploy",
  "The next day at work Ploy asks what she always asks.",
);
export const eatenWithTheCook = eatenWith("cook", "She holds the ladle already.");

export const tiredWithGolf = dayQuestion("tired", {
  about: "day",
  asks: [
    says.golf("are-you-tired", "“Are you tired?” asks Golf."),
    "You have just come home from work, and he asks about you.",
  ],
  answers: {
    little: { say: ["are-you-tired#1", "hows-it-going#2"], after: [] },
    no: { say: ["are-you-tired#2", "im-good"], after: [] },
  },
  after: [],
});

export const weekendWithGolf = dayQuestion("weekend", {
  about: "plans",
  asks: ["Golf counts the days on his fingers.", says.golf("at-the-weekend")],
  answers: {
    home: { say: "at-the-weekend#1", after: [says.golf("me-too")] },
    friends: { say: "at-the-weekend#2", after: [says.golf("great")] },
    unsure: { say: "dont-know", after: [says.golf("dont-know#1")] },
  },
  after: [],
});

const asksWhereInEnglish = "Ploy asks where you have been.";

export const dayQuestions: readonly DayQuestion[] = [
  dinner,
  dayQuestion("today", {
    about: "day",
    asks: [
      "Ploy turns her chair round.",
      says.ploy(["where-were-you-today", "core-where-go-yesterday"], asksWhereInEnglish),
    ],
    list: "days",
    answers: {
      work: {
        words: "at work",
        say: ["went-to-work", "hows-it-going#2"],
        after: [says.ploy("are-you-tired", "Ploy nods. She was there, too.")],
      },
      home: {
        words: "at home",
        say: "what-did-you-do-yesterday#1",
        after: [says.ploy("me-too", "Ploy would like that, too.")],
      },
      nothing: {
        words: "nowhere special",
        say: "what-are-you-doing#1",
        after: [says.ploy(["thats-fine-too", "no-worries"])],
      },
    },
    after: [says.ploy(["oh-i-see", "im-good#1"])],
  }),
  dayQuestion("how-are-you", {
    about: "news",
    asks: ["Your landlady stands at the door.", says.landlady("hows-it-going")],
    answers: {
      good: { say: "im-good", after: [says.landlady("im-good#1")] },
      busy: {
        say: "hows-it-going#2",
        after: [says.landlady("im-sleepy#1", "Then go home and rest, she says.")],
      },
      tired: {
        say: ["worn-out", "im-sleepy"],
        after: [says.landlady("im-sleepy#1", "Then go home and rest, she says.")],
      },
      sad: { say: "a-little-sad", after: [says.landlady("a-little-sad#1")] },
    },
    after: [],
  }),
  dayQuestion("heat", {
    about: "taste",
    asks: ["The cook fans herself with a menu.", says.cook(["is-thailand-hot", "cant-sleep#2"])],
    answers: {
      hot: { say: "so-hot-today", after: [says.cook("so-hot-today#1")] },
      cool: { say: "nice-and-cool", after: [says.cook("nice-and-cool#1")] },
      rain: { say: "its-raining", after: [says.cook("have-an-umbrella")] },
    },
    after: [],
  }),
  dayQuestion("yesterday", {
    about: "memories",
    asks: [
      "Ploy was off yesterday. She has missed something.",
      says.ploy(["core-where-go-yesterday", "what-did-you-do-yesterday"], asksWhereInEnglish),
    ],
    list: "days",
    answers: {
      home: {
        words: "at home",
        say: "what-did-you-do-yesterday#1",
        after: [says.ploy("me-too", "Ploy would like that, too.")],
      },
      sea: {
        words: "at the sea",
        say: "what-did-you-do-yesterday#2",
        after: [says.ploy("want-to-go-to-the-sea")],
      },
    },
    after: [says.ploy("great")],
  }),
  dayQuestion("films", {
    about: "taste",
    asks: ["A film is on in the shop next door.", says.golf("do-you-like-films")],
    answers: {
      lot: { say: "like-it-a-lot", after: [says.golf("like-it-a-lot#1")] },
      little: { say: "do-you-like-films#2", after: [says.golf("up-to-you")] },
    },
    after: [],
  }),
  dayQuestion("evening", {
    about: "plans",
    asks: ["Golf has his bag over his shoulder.", says.golf("free-tonight")],
    answers: {
      free: { say: "free-tonight#1", after: [says.golf("lets-go-eat")] },
      busy: {
        say: ["core-have-to-work", "what-are-you-doing#2"],
        after: [says.golf("cant-go-today#2")],
      },
      tired: { say: "im-sleepy", after: [says.golf("im-sleepy#1")] },
    },
    after: [],
  }),
  dayQuestion("sleep", {
    about: "day",
    asks: ["It is early. Your landlady waters her plants.", says.landlady("slept-well")],
    answers: {
      well: { say: "slept-well#1", after: [says.landlady("im-good#1")] },
      badly: { say: "slept-well#2", after: [says.landlady("cant-sleep#2")] },
    },
    after: [],
  }),
  dayQuestion("thailand", {
    about: "taste",
    asks: ["The cook puts down her spoon.", says.cook("do-you-like-thailand")],
    answers: {
      yes: { say: "yes-i-like-it", after: [says.cook("yes-i-like-it#2")] },
      lot: { say: "like-thailand", after: [says.cook(["like-thailand#1", "yes-i-like-it#2"])] },
      hot: { say: "so-hot-today", after: [says.cook("so-hot-today#1")] },
    },
    after: [],
  }),
  dayQuestion("job", {
    about: "day",
    asks: ["Somebody new sits at the long table.", says.guest("what-do-you-do")],
    answers: {
      company: { say: "work-at-a-company", after: [says.guest("work-at-a-company#2")] },
      online: { say: "work-online", after: [says.guest("work-online#2")] },
      teacher: { say: "im-a-teacher", after: [says.guest("im-a-teacher#2")] },
      student: { say: "studying", after: [says.guest("im-a-teacher#2")] },
      retired: { say: "retired", after: [says.guest("retired#2")] },
      break: { say: "on-holiday", after: [says.guest("three-days#2")] },
    },
    after: [],
  }),
  dayQuestion("where-to", {
    about: "plans",
    asks: ["You walk past the motorbike.", says.driver("where-off-to")],
    answers: {
      walk: { say: "out-for-walk", after: [says.driver("out-for-walk#1")] },
      market: { say: "where-off-to#2", after: [says.driver(["going-to-old-town#1", "no-bag#1"])] },
      home: {
        say: ["core-going-back-home", "im-sleepy"],
        after: [says.driver(["get-home-safely", "im-off-see-you#2"])],
      },
      work: {
        say: ["core-going-to-work", "hows-it-going#2"],
        after: [says.driver(["good-luck", "im-off-see-you#2"])],
      },
    },
    after: [],
  }),
  dayQuestion("tired", {
    about: "day",
    asks: ["Ploy looks at you, and then at the clock.", says.ploy("are-you-tired")],
    answers: {
      little: { say: "are-you-tired#1", after: [says.ploy("im-sleepy#2")] },
      no: { say: "are-you-tired#2", after: [says.ploy("great")] },
      very: { say: ["worn-out", "im-sleepy"], after: [says.ploy("im-sleepy#1")] },
    },
    after: [],
  }),
  weekendWithGolf,
  dayQuestion("hobby", {
    about: "taste",
    asks: ["It is quiet at the corner.", says.driver("what-do-you-like-doing")],
    answers: {
      cooking: { say: "like-cooking", after: [says.driver("like-cooking#1")] },
      trips: { say: "what-do-you-like-doing#2", after: [says.driver("me-too")] },
      music: { say: "like-music", after: [says.driver("like-music#2")] },
    },
    after: [],
  }),
  dayQuestion("chiang-mai", {
    about: "memories",
    asks: ["A postcard of a mountain hangs behind the pans.", says.cook("ever-been-to-chiang-mai")],
    answers: {
      yes: { say: "yes-i-have", after: [says.cook("yes-i-have#1"), you("yes-i-like-it")] },
      no: { say: ["never-been", "ever-been-to-chiang-mai#2"], after: [says.cook("never-been#1")] },
    },
    after: [],
  }),
  dayQuestion("eaten", {
    about: "day",
    asks: ["Your landlady looks over the stairs.", says.landlady("im-good#2")],
    answers: {
      yes: { say: eatenAlready, after: [says.landlady("eaten-already#2")] },
      no: { say: "there-yet#1", after: [says.landlady("not-yet-hungry#1")] },
      hungry: { say: "not-yet-hungry", after: [says.landlady("not-yet-hungry#1")] },
    },
    after: [],
  }),
];
