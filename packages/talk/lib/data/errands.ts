import {
  at,
  choose,
  extra,
  says,
  when,
  you,
  type DayAnswer,
  type DayQuestion,
  type Errand,
  type Turns,
} from "../script.ts";
import { sayLetsGo } from "./story-parts.ts";
import { ownLunch } from "./day-questions.ts";

const age = choose("colleague-age", "How old is your colleague?", {
  younger: "Younger than you, or about your age",
  older: "Older than you",
});

const younger: Turns = [
  you("eaten-yet"),
  says.colleague("eaten-yet#2"),
  you(["there-yet#1", "not-yet-hungry"]),
  says.colleague(["lets-go-eat", "not-yet-hungry#1"]),
  extra(sayLetsGo),
];

const older: Turns = [
  you(["have-you-eaten-older", "eaten-yet"]),
  says.colleague(["not-yet-come-along", "there-yet#1", "eaten-already"]),
  extra(sayLetsGo),
];

const pity: Turns = [says.ploy("what-a-pity", "Ploy finds that a pity."), you("no-worries")];

const whatTheySaid: Readonly<Record<string, DayAnswer>> = {
  eaten: {
    words: "I've eaten already.",
    hear: says.beam("eaten-already"),
    say: "they-said-eaten",
    after: pity,
  },
  "not-yet": {
    words: "Not yet.",
    hear: says.beam(["there-yet#1", "not-yet-hungry"]),
    after: [says.ploy(["great", "im-good#1"])],
  },
  work: {
    words: "I can't go today.",
    hear: says.beam("cant-go-today"),
    after: pity,
  },
  fast: {
    words: "I didn't catch it.",
    say: ["they-spoke-fast", "dont-understand"],
    after: [says.ploy("dont-know#1")],
  },
};

const news = (script: Omit<DayQuestion, "type" | "about">): DayQuestion => ({
  type: "day-question",
  about: "news",
  ...script,
});

export const errands: readonly Errand[] = [
  {
    id: "lunch",
    words: "Lunch with somebody from work",
    opens: {
      turns: [
        at("lunch-two"),
        "You want to ask a colleague whether it is time for lunch.",
        age,
        when(age, { younger, older, unknown: younger }),
      ],
      question: "What will your colleague say?",
      recap: "You wanted to ask a colleague: Have you eaten yet?",
    },
    card: { line: "eaten-yet", words: "If you eat with a colleague tomorrow:" },
    news: news({
      id: "lunch-news",
      asks: [
        "You wanted to ask a colleague: Have you eaten yet? Ploy wants to know.",
        says.ploy(["so-what-did-they-say", "hows-it-going"]),
      ],
      answers: whatTheySaid,
      after: [says.ploy(["oh-i-see", "im-good#1"])],
    }),
    notThisTime: ["That's fine. Ploy has another question.", ownLunch],
  },
  {
    id: "at-the-table",
    words: "A meal with others",
    opens: {
      turns: [
        at("dinner"),
        "The food is there, and somebody looks at you.",
        says.guest("so-full#2", "Was it good?"),
        you("delicious"),
      ],
      question: "How will your food be?",
      recap: "You wanted to say at the table: It was really delicious.",
    },
    card: { line: "delicious", words: "If somebody asks you how it was:" },
    news: news({
      id: "table-news",
      asks: [
        "You had a meal with others.",
        says.ploy("so-full#2", "Ploy asks whether it was good."),
      ],
      answers: {
        good: { say: "delicious", after: [says.ploy(["sounds-good", "eaten-already#2"])] },
        spicy: {
          say: ["core-delicious-but-spicy", "too-spicy"],
          after: [says.ploy("because-its-fun#2", "Ploy wants to try that.")],
        },
        bad: {
          words: "It wasn't very good.",
          say: "not-very-good",
          after: [says.ploy("what-a-pity", "Ploy finds that a pity.")],
        },
      },
      after: [],
    }),
    notThisTime: ["That's fine. Ploy has another question.", ownLunch],
  },
  {
    id: "stall",
    words: "A food stall",
    opens: {
      turns: [
        at("stall"),
        "You stand in front of the pans, and the cook looks at you.",
        says.cook("eat-here#1"),
        you("have-this-one"),
        says.cook("no-bag#1"),
      ],
      question: "What will be on your plate?",
      recap: "You wanted to order at a stall: I'll have this one.",
    },
    card: { line: "have-this-one", words: "If you order something tomorrow:" },
    news: {
      ...ownLunch,
      id: "stall-news",
      about: "news",
      asks: ["You wanted to order at a stall.", says.ploy("eaten-already#1")],
    },
    notThisTime: [
      "That's fine. The stall stands there tomorrow, too.",
      says.ploy(["thats-fine-too", "no-worries"]),
    ],
  },
  {
    id: "ride",
    words: "A ride",
    opens: {
      turns: [
        at("motorbike"),
        "You hold up the map on your phone.",
        says.driver("where-off-to"),
        you("to-this-place"),
        says.driver("to-this-place#2"),
      ],
      question: "Where will you get off?",
      recap: "You wanted to tell a driver: To this place, please.",
    },
    card: { line: "to-this-place", words: "If you take a ride tomorrow:" },
    news: news({
      id: "ride-news",
      asks: [
        "You wanted to take a ride.",
        says.ploy(
          ["where-were-you-today", "core-where-go-yesterday"],
          "Ploy asks where you have been.",
        ),
      ],
      answers: {
        arrived: {
          words: "I got there.",
          after: [says.ploy(["so-good-at-this", "learning-thai#2"])],
        },
        "asked-back": {
          words: "The driver asked me something.",
          say: "dont-understand",
          after: [says.ploy("dont-know#1")],
        },
        lost: {
          words: "I got somewhere else.",
          say: "im-lost",
          after: [says.ploy("so-funny", "Ploy laughs, and then you do, too.")],
        },
      },
      after: [],
    }),
    notThisTime: ["That's fine. The driver has time.", says.driver("dont-know#1")],
  },
  {
    id: "home",
    words: "Home, past the neighbours",
    opens: {
      turns: [
        at("door"),
        "Somebody stands at the stairs and waits for a word.",
        you("hello"),
        says.landlady("hows-it-going"),
        you("im-good"),
      ],
      question: "Whom will you meet on the stairs?",
      recap: "You wanted to say hello to somebody near your home.",
    },
    card: { line: "hello", words: "If you meet a neighbour tomorrow:" },
    news: news({
      id: "home-news",
      asks: ["You wanted to say hello to somebody near your home.", says.ploy("hows-it-going")],
      answers: {
        met: { words: "I said hello.", after: [says.ploy(["so-good-at-this", "learning-thai#2"])] },
        nobody: { words: "There was nobody.", after: [says.ploy(["what-a-pity", "no-worries"])] },
        talked: { words: "We even talked.", after: [says.ploy(["great", "im-good#1"])] },
      },
      after: [],
    }),
    notThisTime: [
      "That's fine. The stairs will be there tomorrow.",
      says.ploy(["thats-fine-too", "no-worries"]),
    ],
  },
  {
    id: "nobody",
    words: "Nobody, I stay in",
    opens: {
      turns: [
        at("door"),
        "Then you have the room for yourself. Almost: somebody sits on the wall.",
      ],
      question: "What will you do with a quiet evening?",
      recap: "You had an evening for yourself.",
    },
    news: news({
      id: "nobody-news",
      asks: [
        "You had an evening for yourself.",
        says.ploy("slept-well", "Ploy asks how you slept."),
      ],
      answers: {
        well: { words: "Well", say: "slept-well#1", after: [] },
        badly: { words: "Not so well", say: "slept-well#2", after: [] },
        quiet: {
          words: "It wasn't quiet at all",
          after: ["Ploy laughs. She knows your neighbour."],
        },
      },
      after: [],
    }),
    notThisTime: ["So somebody came after all."],
  },
];
