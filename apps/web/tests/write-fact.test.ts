import type { Fact, MyDayFact } from "@streetthai/talk";
import { expect, test } from "vitest";
import { talkRecordKey } from "../src/features/talk-page/talk-record-key.ts";
import { factWriter } from "../src/features/talk-page/write-fact.ts";
import { TalkPhone } from "./talk-phone.ts";

const day = "2027-01-01";
const about = (answer: MyDayFact["answer"], questionId = "dinner"): MyDayFact => ({
  id: 1,
  kind: "my-day",
  day,
  questionId,
  answer,
  askedBy: "Ploy",
  evening: 2,
  questionLine: "eaten-already#1",
});

const bigTalk = () => ({ name: "Lunch with Ploy", to: "Ploy", picture: "ploy/lunch-two" });

async function phoneThatWrites(...facts: readonly Fact[]) {
  const phone = new TalkPhone();
  const talk = phone.open();
  const owed = { ...talk.store.read(), owed: facts };
  phone.local.set(talkRecordKey, JSON.stringify(owed));
  const { lines } = await phone.textsOf(talk);
  const { lineMemory, talksDone, diary, voice } = { ...talk, voice: phone.voice };
  const write = factWriter({ lineMemory, talksDone, diary, lines, voice, bigTalk });
  for (const fact of [...facts, ...facts]) write(fact);
  return { ...talk, days: diary.read().entries };
}

test("a line counts on the day on which it was said, also when it is written a day later", async () => {
  const { lineMemory } = await phoneThatWrites({
    id: 1,
    kind: "line",
    line: "hello",
    result: "passed",
    day,
  });
  expect(lineMemory.read().asked()).toEqual([{ id: "hello", passedOn: 1, last: day }]);
});

test("a Big Talk is held, and My Days has it with its picture", async () => {
  const { talksDone, days } = await phoneThatWrites(
    { id: 1, kind: "big-talk", talk: "lunch", day, isFromMemory: true, evening: 8 },
    { id: 2, kind: "evening", evening: 1, day },
  );
  expect(talksDone.talksHeld()).toEqual(new Set(["lunch"]));
  expect(talksDone.nextEvening()).toBe(2);
  expect(days).toEqual([
    expect.objectContaining({
      kind: "talk",
      talk: "lunch",
      name: "Lunch with Ploy",
      day,
      evening: 8,
      isFromMemory: true,
    }),
  ]);
});

test("My Days has the picture, the English and the question of what somebody told", async () => {
  const dish = { id: "khao-pad", picture: "khao-pad", words: "fried rice with chicken" };
  const { days } = await phoneThatWrites(about({ ...dish, line: "order-khao-pad-chicken" }));
  expect(days).toEqual([
    expect.objectContaining({
      kind: "day",
      day,
      to: "Ploy",
      evening: 2,
      picture: "dish/khao-pad",
      word: "fried rice with chicken",
      english: "Khao pad with chicken",
      line: "order-khao-pad-chicken",
    }),
  ]);
  expect(days[0]).not.toHaveProperty("ownWord");
});

test.each([
  {
    told: "a word of their own",
    fact: about({ id: "own", words: "lasagne" }),
    kept: { picture: "food/own-dish", word: "lasagne", english: "Lasagne.", ownWord: "lasagne" },
  },
  {
    told: "a day in their own words",
    fact: about({ id: "own", words: "fixed my bike" }, "yesterday"),
    kept: { picture: "days/nothing-special", english: "Fixed my bike." },
  },
  {
    told: "that they haven't eaten",
    fact: about({ id: "not-yet", line: "not-yet-hungry" }),
    kept: { picture: "food/did-not-eat", word: "nothing yet" },
  },
])("My Days has a picture for $told, too", async ({ fact, kept }) => {
  const { days } = await phoneThatWrites(fact);
  expect(days).toEqual([expect.objectContaining(kept)]);
});

test("My Days has the English that the answer has on this day, and what was said after it", async () => {
  const market = { id: "market", picture: "market", line: "where-off-to#2" };
  const fact = about({ ...market, means: "I went to the market." }, "yesterday");
  const { days } = await phoneThatWrites(fact, { ...fact, id: 2, more: "delicious" });
  expect(days).toEqual([
    expect.objectContaining({
      picture: "days/market",
      english: "I went to the market.",
      more: { line: "delicious", english: expect.stringMatching(/delicious/i) },
    }),
  ]);
});

test("an answer that shows no day stays out of My Days", async () => {
  const { days } = await phoneThatWrites(
    about({ id: "sad", line: "a-little-sad" }, "how-is-it-going"),
  );
  expect(days).toEqual([]);
});
