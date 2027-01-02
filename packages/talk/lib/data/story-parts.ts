import {
  choose,
  chooseLine,
  inMind,
  lengths,
  meaning,
  says,
  you,
  type Lengths,
  type LengthsOf,
  type Turns,
  type Written,
  type WrittenTurn,
} from "../script.ts";

export function inOneMinute(...turns: Turns): Lengths;

export function inOneMinute(...turns: Written): LengthsOf<WrittenTurn>;

export function inOneMinute(...turns: Written): LengthsOf<WrittenTurn> {
  return lengths({ short: turns, long: [] });
}

export function fromThreeMinutes(...turns: Turns): Lengths;

export function fromThreeMinutes(...turns: Written): LengthsOf<WrittenTurn>;

export function fromThreeMinutes(...turns: Written): LengthsOf<WrittenTurn> {
  return lengths({ short: [], long: turns });
}

export function inSixMinutes(...turns: Turns): Lengths;

export function inSixMinutes(...turns: Written): LengthsOf<WrittenTurn>;

export function inSixMinutes(...turns: Written): LengthsOf<WrittenTurn> {
  return lengths({ short: [], long: [], longest: turns });
}

export const notYet = ["there-yet#1", "not-yet-hungry"] as const;
export const eatenAlready = ["ive-eaten", "eaten-already"] as const;
export const aboutAMeal = [...notYet, ...eatenAlready, "eaten-yet"] as const;
export const likeIt = ["like-it-a-lot", "yes-i-like-it"] as const;
export const hereItIs = ["brought-you-something", "yes-please#2"] as const;
export const thanksALot = ["brought-you-something#1", "thank-you#1"] as const;
export const sayLetsGo = meaning({ "build-go": "Let's go." }, you(["lets-go-eat#1", "build-go"]));
export const alreadyFull = ["core-already-full", "want-to-try-some#2", "no-thank-you"] as const;
export const deliciousButSpicy = ["core-delicious-but-spicy", "too-spicy"] as const;

export const itsNothing = meaning({ "why#2": "It's nothing." }, you(["why#2", "dont-know"]));

export const plateFromTheCook = inMind("plate-from-the-cook", "yes");
export const cookedForYou = inMind("cooked-for-you", "yes");
export const saidNothing = inMind("said-its-nothing", "yes");

export const toldGolf = choose("told-golf", "What do you do?", {
  tell: "Tell him about the box",
  keep: "Keep it to yourself",
});

export const toldTheStreet = chooseLine("told-the-street", "What may the whole street know?", {
  heat: "so-hot-today",
  learn: "learning-thai",
  food: ["core-food-here-is-delicious", "really-really-delicious"],
});

export const envelope = choose("envelope", "Who tells everything to the others?", {
  landlady: "Your landlady",
  cook: "Bpâa Noi",
  golf: "Golf",
  driver: "Lung Chai",
  ploy: "Ploy",
  unsure: "I don't know yet",
});

/** In the library somebody gets into a car. */
export const getOn = meaning({ "to-this-place#2": "OK, get on." }, says.driver("to-this-place#2"));
