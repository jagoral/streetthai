import { says, you, type SmallTalk } from "../script.ts";
import { sayLetsGo } from "./story-parts.ts";
import { dinner } from "./day-questions.ts";

export const smallTalks: readonly SmallTalk[] = [
  {
    id: "again-already",
    fromEvening: 4,
    needs: { question: dinner.id, times: 3 },
    place: "desk",
    turns: [
      "You had the same dinner for the third time. Ploy laughs.",
      says.ploy(["again-already", "really"], "“Again?” she asks."),
      you("yes-i-like-it"),
      says.ploy(["like-it-a-lot#1", "yes-i-like-it#2"]),
    ],
  },
  {
    id: "the-dinner",
    fromEvening: 19,
    place: "desk",
    turns: [
      "Everybody will eat at the long table. You ask Ploy.",
      you("lets-go-eat"),
      says.ploy(["core-want-to-go-but-cant", "cant-go-today"]),
      says.ploy("core-have-to-work", "She has to work."),
      you("no-worries"),
    ],
  },
  {
    id: "free-after-all",
    fromEvening: 20,
    needs: { talk: "the-dinner", visitsAgo: 3 },
    place: "desk",
    turns: [
      "Ploy comes to your desk, with her bag.",
      says.ploy(["free-this-evening", "free-tonight#1"]),
      says.ploy("lets-go-eat"),
      sayLetsGo,
    ],
  },
];
