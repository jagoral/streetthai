import {
  array,
  constantFrom,
  integer,
  oneof,
  option,
  record,
  string,
  type Arbitrary,
} from "fast-check";
import { createDiary } from "../src/features/days/diary.ts";
import type { DayTold, PersonHeard, TalkHeld, Told } from "../src/features/days/diary-entry.ts";
import type { AreaStorage } from "../src/lib/area.ts";
import { mapStorage } from "./map-storage.ts";

/** What somebody told Ploy on a day: that they went to the sea. */
export function dayTold(day: string, told: Partial<DayTold> = {}): DayTold {
  return { ...dayWithoutLine(day), line: "what-did-you-do-yesterday#2", ...told };
}

export function dayWithoutLine(day: string, told: Partial<DayTold> = {}): DayTold {
  return {
    kind: "day",
    day,
    to: "Ploy",
    picture: "days/sea",
    word: "the sea",
    english: "I went to the sea.",
    ...told,
  };
}

export function personHeard(day: string, heard: Partial<PersonHeard> = {}): PersonHeard {
  return {
    kind: "real",
    day,
    to: "Ploy",
    who: "A colleague",
    english: "I've eaten already.",
    line: "ive-eaten",
    caught: "line",
    ...heard,
  };
}

export function talkHeld(day: string, held: Partial<TalkHeld> = {}): TalkHeld {
  return {
    kind: "talk",
    day,
    to: "Ploy",
    talk: "lunch",
    name: "Lunch with Ploy",
    picture: "ploy/lunch-two",
    isFromMemory: true,
    ...held,
  };
}

/** A phone with a diary, whose clock stands at seven in the evening. */
export class DiaryPhone {
  readonly local = new Map<string, string>();
  day = "2027-01-02";
  /** How many writes still have room. */
  room = Infinity;

  readonly openStorage = (): AreaStorage => ({
    ...mapStorage(this.local),
    setItem: (key, value) => {
      if (this.room === 0) throw new DOMException("no room", "QuotaExceededError");
      this.room -= 1;
      this.local.set(key, value);
    },
  });

  start() {
    return createDiary(this.openStorage, { now: () => new Date(`${this.day}T19:00:00`) });
  }

  /** All that it keeps, in an order that says nothing. */
  kept(): string {
    return JSON.stringify([...this.local].toSorted(([one], [other]) => (one < other ? -1 : 1)));
  }
}

const aDay = integer({ min: 0, max: 800 }).map((days) =>
  new Date(Date.UTC(2026, 10, 2) + days * 86_400_000).toISOString().slice(0, 10),
);
const evening = option(integer({ min: 1, max: 65 }), { nil: undefined });
const anyText = oneof(string({ minLength: 1 }), string({ minLength: 1, unit: "grapheme" }));
const english = oneof(
  constantFrom("Noodles.", "I played games.", "</script><script>alert(1)</script>", "“… hungry …”"),
  anyText,
);

const anyDay: Arbitrary<Told> = record(
  {
    kind: constantFrom("day" as const),
    day: aDay,
    evening: integer({ min: 1, max: 65 }),
    to: constantFrom("Ploy", "your neighbour Golf"),
    picture: constantFrom("days/sea", "days/book", "food/noodles", "dish/pad-thai", "gone"),
    word: constantFrom("the sea", "a book", "noodles", "pad thai"),
    english,
    line: constantFrom("word-sea", "word-reading", "what-did-you-do-yesterday#2", "gone"),
    ownWord: anyText,
    question: constantFrom("What did you do yesterday?", "Have you eaten yet?"),
    more: record({ line: constantFrom("so-much-fun", "delicious"), english }),
  },
  { requiredKeys: ["kind", "day", "to", "picture", "word", "english"] },
);

const anyPerson: Arbitrary<Told> = record({
  kind: constantFrom("real" as const),
  day: aDay,
  to: constantFrom("Ploy"),
  who: constantFrom("A neighbour", "A cook"),
  english,
  line: constantFrom("word-hungry", "how-spicy"),
  caught: constantFrom("line" as const, "word" as const),
});

const anyTalk: Arbitrary<Told> = record(
  {
    kind: constantFrom("talk" as const),
    day: aDay,
    evening: integer({ min: 1, max: 65 }),
    to: constantFrom("Ploy", "The landlady"),
    talk: constantFrom("market", "lunch", "air-con"),
    name: english,
    picture: constantFrom("trips/market", "ploy/lunch-two"),
    isFromMemory: constantFrom(true as const),
  },
  { requiredKeys: ["kind", "day", "to", "talk", "name", "picture"] },
);

export const anythingTold: Arbitrary<Told> = oneof(
  { weight: 5, arbitrary: anyDay },
  { weight: 1, arbitrary: anyPerson },
  { weight: 1, arbitrary: anyTalk },
);

export const anyDiary = array(anythingTold, { maxLength: 40 });
export { aDay, evening };
