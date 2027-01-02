import type { LocalDay } from "../old-lines/met-days.ts";
import type { DayTold } from "../days/diary-entry.ts";

/** What the street gave the Learner on their first evening, as *My days* shows it. */
export function bananaInDays(day: LocalDay): DayTold {
  return {
    kind: "day",
    day,
    evening: 1,
    to: "Ploy",
    picture: bananaPicture,
    word: "a banana",
    question: "A banana. Here you are.",
    line: "thank-you",
    english: "Thank you.",
  };
}

const bananaPicture = "ploy/desk";
