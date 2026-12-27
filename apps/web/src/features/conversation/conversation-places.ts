import type { Voice } from "@streetthai/content";

/** The lines with Bee in the order they are said. */
const beeKeys = [
  "own-hello",
  "hello",
  "own-name",
  "ask-name",
  "name",
  "ask-country",
  "own-country",
  "ask-work",
  "own-work",
  "nice",
  "nice-too",
] as const;

/** The lines at the stall in the order they are said. */
const stallKeys = [
  "own-to-go",
  "wait",
  "own-ask-price",
  "price",
  "own-ask-to-pay",
  "card-is-fine",
  "own-thanks",
  "come-again",
] as const;

/** What the Learner said about themselves. It stays on this device. */
export interface Choices {
  /** Empty until they write one. */
  readonly name: string;
  /** The id of a country, or `another` for one without a line. */
  readonly country: string | undefined;
  /** What the Learner wrote for a country without a line. It stays on the device, as the name does. */
  readonly ownCountry: string;
  /** The id of an occupation, or `none`, which takes the question back. */
  readonly occupation: string | undefined;
}

export type StepKey = BeeKey | StallKey;

export type BeeKey = (typeof beeKeys)[number];

export type StallKey = (typeof stallKeys)[number];

/**
 * `learn`: line by line. `talk`: the same conversation from memory, which the Learner begins. `stall`: the talk
 * at the drinks stall, from memory too, because its lines were learned as phrases.
 */
export type Part = "learn" | "talk" | "stall";

/** A page with the Learner's lines. `lines`: before Talk with Bee. `done`: after it. `paid`: after the stall. */
export type EndPage = "lines" | "done" | "paid";

/** What the page shows: a line, the Learner's own lines, or the same page after Talk with Bee. */
export type Place = { readonly part: Part; readonly key: StepKey } | { readonly part: EndPage };

export const noChoices: Choices = {
  name: "",
  country: undefined,
  ownCountry: "",
  occupation: undefined,
};

/**
 * The keys of the lines in the order they are said. After “None of these” there is no line about work. The
 * talk from memory leaves its question out too, but whoever starts the lines again is asked again.
 */
export function keysOf(
  part: Part,
  { occupation }: Pick<Choices, "occupation">,
): readonly StepKey[] {
  if (part === "stall") return stallKeys;
  return beeKeys.filter((key) => {
    if (key === "own-hello") return part === "talk";
    if (occupation !== "none") return true;
    return key !== "own-work" && (key !== "ask-work" || part === "learn");
  });
}

/** Every place in the order of the addresses, whatever the Learner chose. */
export const places: readonly Place[] = [
  ...placesOf("learn", { occupation: undefined }),
  { part: "lines" },
  ...placesOf("talk", { occupation: undefined }),
  { part: "done" },
];

export function isSamePlace(one: Place, other: Place): boolean {
  if (one.part !== other.part) return false;
  return !("key" in one) || !("key" in other) || one.key === other.key;
}

/** The places of one part, in the order they are said. */
export function placesOf(part: Part, choices: Pick<Choices, "occupation">): readonly Place[] {
  return keysOf(part, choices).map((key) => ({ part, key }));
}

export function otherVoice(voice: Voice): Voice {
  return voice === "male" ? "female" : "male";
}
