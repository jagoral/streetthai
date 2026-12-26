/** A part of the list of Word Sets, with a name that a Learner understands at a glance. */
export interface WordGroup {
  readonly title: string;
  /** The ids of its Word Sets: the free ones first, then from the easy to the special. */
  readonly setIds: readonly string[];
}

/**
 * Every Word Set of the library in its fixed place. The phrase that a set ends on never decides the place,
 * only its Topic page and its access. A new set needs a line here, or a test of the library fails.
 */
export const wordGroups: readonly WordGroup[] = [
  { title: "Numbers and counting", setIds: ["numbers", "building-numbers", "counting-words"] },
  {
    title: "You and other people",
    setIds: ["countries", "jobs", "i-you-we", "family", "people", "feelings"],
  },
  { title: "Questions and small words", setIds: ["question-words", "joining-words"] },
  {
    title: "Time",
    setIds: ["when-and-how-often", "days", "times", "minutes-hours-years", "months"],
  },
  {
    title: "Doing things",
    setIds: [
      "everyday-actions",
      "useful-verbs",
      "more-everyday-verbs",
      "speaking-and-thinking",
      "free-time-activities",
    ],
  },
  {
    title: "Food and drink",
    setIds: [
      "foods",
      "thai-dishes",
      "fried-grilled-boiled",
      "fruits",
      "drinks",
      "coffee",
      "tastes",
      "on-the-table",
    ],
  },
  {
    title: "Describing things",
    setIds: ["good-bad-easy-difficult", "opposites", "size-weight-age-speed", "colours"],
  },
  { title: "Finding your way", setIds: ["where-things-are", "places-in-town", "transport-words"] },
  {
    title: "Home and nature",
    setIds: ["in-your-room", "clothes", "toiletries", "animals", "weather-and-nature"],
  },
  { title: "Your body", setIds: ["head-and-face", "arms-legs-back"] },
];

/** The Word Sets where each two words belong together, such as near and far. No list parts them. */
export const setsOfPairs: readonly string[] = [
  "good-bad-easy-difficult",
  "opposites",
  "size-weight-age-speed",
];
