import type { LineId } from "../lines.ts";

/** The words that a picture can say, and how each of them sounds in a line. One meaning has one picture. */
export const smallWords = {
  come: ["maa/mid"],
  "too-much": ["bpai/mid"],
  not: ["mâi/falling"],
  "a-lot": ["mâak/falling", "yə́/high"],
  like: ["chɔ̂ɔp/falling"],
  "as-a-gift": ["fàak/low"],
  "not-yet": ["yang/mid"],
  "already-eaten": ["lɛ́ɛo/high"],
  already: ["lɛ́ɛo/high"],
} as const satisfies Readonly<Record<string, readonly string[]>>;

export type SmallWord = keyof typeof smallWords;

export type ActingThing =
  | "bag"
  | "bottle"
  | "chilli"
  | "coriander"
  | "door"
  | "glass"
  | "ice"
  | "mango"
  | "present"
  | "rain"
  | "rice"
  | "sugar"
  | "umbrella"
  | "vegetables"
  | "wave";

/** Words of the line are acted, or a thing of the picture moves. */
export type WhoActs =
  | {
      /** In a line of somebody else only the first one is acted. */
      readonly does: readonly [SmallWord, ...SmallWord[]];
      /** What it is done with. Missing where only the animal and its own thing are needed. */
      readonly with?: ActingThing;
      readonly moves?: never;
    }
  | { readonly moves: ActingThing; readonly does?: never; readonly with?: never };

/** Every other line is in `nobody-acts.ts`, with the reason. */
export const whoActs: Readonly<Partial<Record<LineId, WhoActs>>> = {
  "like-it-a-lot": { does: ["like", "a-lot"], with: "mango" },
  "yes-i-like-it": { does: ["like"], with: "mango" },
  "like-mango-best": { does: ["like"], with: "mango" },
  "hope-you-like-it#1": { does: ["like", "a-lot"], with: "present" },
  "dont-you-like-mango": { does: ["not"], with: "mango" },
  "not-spicy": { does: ["not"], with: "chilli" },
  "not-spicy#2": { does: ["not"], with: "chilli" },
  "no-chili": { does: ["not"], with: "chilli" },
  "no-bag": { does: ["not"], with: "bag" },
  "no-rice": { does: ["not"], with: "rice" },
  "core-no-ice": { does: ["not"], with: "ice" },
  "no-coriander": { does: ["not"], with: "coriander" },
  "no-sugar": { does: ["not"], with: "sugar" },
  "too-spicy": { does: ["too-much"], with: "chilli" },
  "core-too-much": { does: ["too-much"] },
  "more-vegetables": { does: ["a-lot"], with: "vegetables" },
  "brought-you-something": { does: ["as-a-gift"], with: "bag" },
  "there-yet#1": { does: ["not-yet"] },
  "eaten-already": { does: ["already-eaten"] },
  "paid-already": { does: ["already"] },
  "rent-transferred": { does: ["already"] },
  "im-here": { does: ["already"] },
  "word-do-come": { does: ["come"] },
  takeaway: { moves: "bag" },
  "take-two#2": { moves: "bag" },
  "bottle-of-water": { moves: "bottle" },
  "bottle-of-water#2": { moves: "glass" },
  "iced-coffee": { moves: "glass" },
  "some-ice": { moves: "glass" },
  "too-spicy#1": { moves: "glass" },
  "too-spicy#2": { moves: "chilli" },
  "want-it-spicy": { moves: "chilli" },
  "going-to-rain": { moves: "rain" },
  "its-raining": { moves: "rain" },
  "core-raining-again": { moves: "rain" },
  "rain-has-stopped": { moves: "rain" },
  "rain-today": { moves: "rain" },
  "so-hot-today#2": { moves: "rain" },
  "word-rain": { moves: "rain" },
  "have-an-umbrella": { moves: "umbrella" },
  "its-raining#2": { moves: "umbrella" },
  "door-wont-close": { moves: "door" },
  "im-here#2": { moves: "door" },
  "what-did-you-do-yesterday#2": { moves: "wave" },
  "want-to-go-to-the-sea": { moves: "wave" },
  "word-sea": { moves: "wave" },
};
