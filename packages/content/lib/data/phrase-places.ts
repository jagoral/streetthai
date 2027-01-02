export interface PhrasePlace {
  readonly id: PhrasePlaceId;
  readonly title: string;
  /** What is in it, in a few words. */
  readonly hint: string;
  /** Its free phrases. */
  readonly groups: readonly PhraseGroup[];
  /** Whether these stand on top for everybody, in this order, because somebody may look for them in a hurry. */
  readonly isUrgent?: true;
  /** Its Topics that need the Thailand Pass. */
  readonly topics: readonly string[];
  /** Its Word Sets, the free ones first, also those that the app does not have yet. */
  readonly wordSets: readonly string[];
}

export interface PhraseGroup {
  readonly title: string;
  readonly phrases: readonly string[];
}

export type PhrasePlaceId = (typeof phrasePlaceIds)[number];

/** The phrases that help anywhere. They stand in other places besides their own. */
export const helperPhrases = ["how-much", "say-that-again", "speak-slowly"] as const;

const phrasePlaceIds = [
  "eat",
  "around",
  "help",
  "buy",
  "first",
  "people",
  "room",
  "out",
  "words",
] as const;

const notCaught = "If you didn't catch it";

/** Every phrase, every Topic of the Thailand Pass and every Word Set of the library has its home in one of them. */
export const phrasePlaces: readonly PhrasePlace[] = [
  {
    id: "eat",
    title: "Eat and drink",
    hint: "30 dishes, the bill",
    groups: [
      { title: notCaught, phrases: ["say-that-again", "speak-slowly"] },
      {
        title: "At the table",
        phrases: [
          "table-for-two",
          "not-spicy",
          "no-chili",
          "have-this-one",
          "eat-here",
          "takeaway",
          "bottle-of-water",
          "less-sweet",
          "delicious",
          "really-really-delicious",
          "how-much",
          "check-bill",
        ],
      },
    ],
    topics: ["street-food", "fruit"],
    wordSets: [
      "thai-dishes",
      "foods",
      "fried-grilled-boiled",
      "fruits",
      "drinks",
      "coffee",
      "tastes",
      "on-the-table",
    ],
  },
  {
    id: "around",
    title: "Get around",
    hint: "taxi, bus, the way",
    groups: [
      { title: "On the way", phrases: ["to-this-place", "stop-here", "how-much", "where-toilet"] },
      { title: notCaught, phrases: ["say-that-again", "speak-slowly"] },
    ],
    topics: ["getting-around", "transport"],
    wordSets: ["where-things-are", "places-in-town", "transport-words"],
  },
  {
    id: "help",
    title: "Help",
    hint: "ambulance, police, lost",
    isUrgent: true,
    groups: [
      {
        title: "Play it, or show it",
        phrases: ["help-me", "call-an-ambulance", "to-hospital", "call-the-police", "im-lost"],
      },
    ],
    topics: ["health"],
    wordSets: ["head-and-face", "arms-legs-back"],
  },
  {
    id: "buy",
    title: "Buy and pay",
    hint: "prices, clothes",
    groups: [
      {
        title: "When you pay",
        phrases: ["how-much", "can-i-pay-by-card", "pay-cash", "no-bag"],
      },
    ],
    topics: ["shopping", "colours-clothes", "errands"],
    wordSets: ["numbers", "building-numbers", "counting-words", "colours", "clothes", "toiletries"],
  },
  {
    id: "first",
    title: "First words",
    hint: "hello, sorry, say that again",
    groups: [
      { title: "Hello and goodbye", phrases: ["hello", "im-off-see-you"] },
      {
        title: "Kind words",
        phrases: ["thank-you", "thank-you-so-much", "sorry", "no-worries", "awesome"],
      },
      {
        title: "Yes and no",
        phrases: ["yes-please", "no-thank-you", "thats-right", "it-isnt", "ok-can-do"],
      },
      {
        title: notCaught,
        phrases: ["say-that-again", "speak-slowly", "sorry-what", "dont-understand", "dont-know"],
      },
      {
        title: "About your Thai",
        phrases: ["learning-thai", "speak-a-little-thai", "how-do-you-say"],
      },
    ],
    topics: ["reactions", "opinions"],
    wordSets: [],
  },
  {
    id: "people",
    title: "People",
    hint: "names, friends, plans",
    groups: [
      {
        title: "Have you eaten?",
        phrases: ["eaten-yet", "eaten-already", "not-yet-hungry", "where-off-to", "out-for-walk"],
      },
      {
        title: "Somebody new",
        phrases: [
          "whats-your-name",
          "my-name-sam",
          "nice-to-meet-you",
          "hows-it-going",
          "im-good",
          "and-you",
        ],
      },
      {
        title: "Where you are from",
        phrases: [
          "where-from",
          "from-uk",
          "live-here",
          "on-holiday",
          "three-days",
          "do-you-like-thailand",
          "yes-i-like-it",
        ],
      },
      {
        title: "What you do",
        phrases: [
          "what-do-you-do",
          "work-online",
          "work-at-a-company",
          "im-a-teacher",
          "studying",
          "retired",
        ],
      },
    ],
    topics: ["about-me", "free-time", "plans", "visiting", "special-days"],
    wordSets: [
      "countries",
      "jobs",
      "i-you-we",
      "family",
      "people",
      "feelings",
      "free-time-activities",
    ],
  },
  {
    id: "room",
    title: "Hotel and home",
    hint: "repairs, rent",
    groups: [],
    topics: ["hotel", "home"],
    wordSets: ["in-your-room"],
  },
  {
    id: "out",
    title: "Days out",
    hint: "sea, temple, massage",
    groups: [{ title: "About the day", phrases: ["so-hot-today"] }],
    topics: ["sea", "out-and-about", "muay-thai", "weather"],
    wordSets: ["weather-and-nature", "animals"],
  },
  {
    id: "words",
    title: "Everyday words",
    hint: "days, verbs",
    groups: [],
    topics: [],
    wordSets: [
      "question-words",
      "when-and-how-often",
      "everyday-actions",
      "joining-words",
      "days",
      "months",
      "times",
      "minutes-hours-years",
      "useful-verbs",
      "more-everyday-verbs",
      "speaking-and-thinking",
      "good-bad-easy-difficult",
      "opposites",
      "size-weight-age-speed",
    ],
  },
];

/**
 * Where a line stands that is in no Topic and in no Word Set, once a talk has asked for it. A line of a Core Word
 * without a place here stands in "People", because most of them are small talk.
 */
export const placesOfLooseLines: Readonly<Record<string, PhrasePlaceId>> = {
  "boiled-egg": "eat",
  "chicken-breast": "eat",
  "no-rice": "eat",
  "no-skin": "eat",
  "build-go": "around",
  "use-cant-walk-there": "around",
  "core-already-full": "eat",
  "core-cant-eat-it": "eat",
  "core-delicious-but-spicy": "eat",
  "core-eat-first": "eat",
  "core-go-ahead-and-eat": "eat",
  "core-how-to-eat-this": "eat",
  "core-hungry-already": "eat",
  "core-iced-coffee": "eat",
  "core-not-hungry-yet": "eat",
  "core-not-spicy-at-all": "eat",
  "core-really-is-delicious": "eat",
  "core-rice-soup": "eat",
  "core-too-much": "eat",
  "core-too-sweet": "eat",
  "core-try-this-one": "eat",
  "core-what-to-eat": "eat",
  "core-lots-of-cars": "around",
  "core-motorbike-is-broken": "around",
  "core-waiting-for-the-car": "around",
  "core-hurts-a-lot": "help",
  "core-how-much-for-two": "buy",
  "core-that-one": "buy",
  "core-that-shop": "buy",
  "core-when-finished": "buy",
  "core-cant-remember": "first",
  "core-do-it-like-this": "first",
  "core-learning-thai-is-fun": "first",
  "core-not-true": "first",
  "core-slower-please": "first",
  "core-air-con-is-broken": "room",
  "core-broken-again": "room",
  "core-doing-laundry-today": "room",
  "core-reading-a-book": "room",
  "core-tired-want-to-rest": "room",
  "core-very-good": "room",
  "core-learning-muay-thai": "out",
  "core-lots-of-people": "out",
  "core-raining-again": "out",
};
