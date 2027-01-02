import { beliefs } from "./lib/data/beliefs.ts";
import { bigTalks } from "./lib/data/big-talks.ts";
import { claims, kindOfMoment } from "./lib/data/claims.ts";
import { comebacks } from "./lib/data/comebacks.ts";
import { course } from "./lib/data/course.ts";
import { dayQuestions } from "./lib/data/day-questions.ts";
import { errands } from "./lib/data/errands.ts";
import { evenings } from "./lib/data/evenings.ts";
import { aboutPictures, anywhere, lookBack } from "./lib/data/anywhere.ts";
import { exchanges, leadIns } from "./lib/data/exchanges.ts";
import { geckoLines } from "./lib/data/gecko-lines.ts";
import { smallTalks } from "./lib/data/small-talks.ts";
import type { Scripts } from "./lib/script.ts";

/** Load it late, because only the Daily Talk needs it. */
export const street: Scripts = {
  evenings,
  between: [],
  bigTalks,
  smallTalks,
  dayQuestions,
  exchanges,
  beliefs,
  sameOrder: {
    orderIdPrefix: "order-",
    who: ["cook"],
    situation:
      "In the evening you order the same again at the stall. She puts a plate in front of you.",
    believes: "You ordered what is on this plate.",
  },
  softNo: "no-no",
  errands,
  comebacks,
  quietStart: [
    "It is quiet in the street. An engine goes off somewhere, and then it is quiet again.",
  ],
  anywhere,
  aboutPictures,
  claims,
  kindOfMoment,
  lookBack,
  leadIns,
  geckoLines,
  course,
  rests: { "not-married-yet": 25, "im-married": 25 },
};
