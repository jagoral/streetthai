import type { Voice } from "@streetthai/content";

export const people = {
  ploy: { name: "Ploy", from: "from work", voice: "female", place: "desk" },
  cook: {
    name: "Bpâa Noi",
    from: "the cook",
    voice: "female",
    place: "stall",
    named: { from: 6, before: { name: "The cook", from: "at the corner" } },
  },
  driver: {
    name: "Lung Chai",
    from: "the driver",
    voice: "male",
    place: "motorbike",
    named: { from: 9, before: { name: "The driver", from: "at the corner" } },
  },
  golf: {
    name: "Golf",
    from: "next door",
    voice: "male",
    since: 3,
    place: "door",
    named: { from: 3, before: { name: "Your neighbour", from: "next door" } },
  },
  landlady: {
    name: "Your landlady",
    voice: "female",
    since: 2,
    place: "door",
    named: { from: 2, before: { name: "A woman with keys" } },
  },
  mint: {
    name: "Mint",
    from: "Ploy's friend",
    voice: "female",
    since: 16,
    place: "lunch-four",
    named: { from: 16, before: { name: "A colleague", from: "from work" } },
  },
  beam: {
    name: "Beam",
    from: "Ploy's friend",
    voice: "male",
    since: 16,
    place: "lunch-four",
    named: { from: 16, before: { name: "A colleague", from: "from work" } },
  },
  bank: {
    name: "Bank",
    from: "Golf's friend",
    voice: "male",
    since: 37,
    place: "stall",
    named: { from: 37, before: { name: "A young man" } },
  },
  daughter: {
    name: "Fǒn",
    voice: "female",
    since: 31,
    place: "dinner",
    named: { from: 31, before: { name: "A woman" } },
  },
  seller: { name: "The seller", voice: "female", place: "market" },
  somebody: { name: "Somebody", voice: "male", place: "stall" },
  guest: { name: "A guest", voice: "female", place: "stall" },
  colleague: { name: "Your colleague", voice: "female", place: "lunch-two" },
} as const satisfies Readonly<Record<string, Person>>;

export type PersonId = keyof typeof people;

/** Somebody who speaks, with the name that the Learner knows by now: "The cook" at first, later "Bpâa Noi". */
export interface Speaker {
  readonly id: PersonId;
  readonly name: string;
  /** Beside the name: "from work", "the cook". */
  readonly from?: string;
  readonly pronoun: "her" | "him";
}

export function speakerOn(id: PersonId, evening: number): Speaker {
  const { name, from, named, voice }: Person = people[id];
  const pronoun = voice === "female" ? "her" : "him";
  if (named !== undefined && evening < named.from) return { id, pronoun, ...named.before };
  return { id, pronoun, name, ...(from !== undefined && { from }) };
}

export function isMet(id: PersonId, evening: number): boolean {
  const { since = 1 }: Person = people[id];
  return evening >= since;
}

export function placeOf(id: PersonId): Place {
  return people[id].place;
}

export function voiceOf(id: PersonId): Voice {
  return people[id].voice;
}

export type Place = (typeof walk)[number];

export type ThingAt<Where extends Place> = Where extends keyof typeof thingsAt
  ? (typeof thingsAt)[Where][number]
  : never;

/** What the story can put into the picture of a place. */
export type PlaceThing = ThingAt<Place>;

export interface Look {
  readonly things: readonly PlaceThing[];
  readonly isEvening: boolean;
}

export function placeOnWalk(place: Place): number {
  return walk.indexOf(place);
}

interface Person {
  readonly name: string;
  readonly from?: string;
  readonly voice: Voice;
  readonly since?: number;
  readonly place: Place;
  readonly named?: NamedFrom;
}

interface NamedFrom {
  readonly from: number;
  readonly before: Pick<Speaker, "name" | "from">;
}

const walk = [
  "desk",
  "lunch-two",
  "lunch-four",
  "market",
  "umbrellas",
  "bus-station",
  "rain",
  "stall",
  "salt",
  "closed",
  "dinner",
  "motorbike",
  "rain-ride",
  "traffic",
  "door",
  "boxing",
  "air-con",
  "saturday",
  "ploys-home",
] as const;

const thingsAt = {
  desk: ["lunch-eaten", "lunch-open"],
  door: [
    "envelope",
    "suitcase",
    "oranges",
    "bag",
    "two-bags",
    "three-bags",
    "fan",
    "book",
    "pot",
    "four-fans",
    "four-books",
    "four-pots",
    "ice-bucket",
    "two-plates",
  ],
  motorbike: ["box", "box-open", "box-with-ticket", "box-in-basket", "power-out"],
  traffic: ["food-box"],
  dinner: ["pies", "empty-chair", "power-out"],
  closed: ["three-fans"],
  "bus-station": ["bus", "helmet", "box"],
} as const satisfies Partial<Readonly<Record<Place, readonly string[]>>>;
