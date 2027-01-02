import { expect, test } from "vitest";
import { afterFirstVisit, momentNow, startEvening, talkToday } from "../index.ts";
import { chanceOf, day, dayAfter, goodLearner, newRecord, play, textOf, worldOf } from "./world.ts";

const learned = ["hello", "there-yet#1", "and-you", "thank-you"];
const met = ["im-good#2", "eaten-already"];
const first = worldOf({ evening: 1 });
const held = afterFirstVisit(newRecord, { world: first, who: "ploy", learned, met });

test("the first visit leaves the street as Evening 1 with Ploy leaves it", () => {
  const begun = startEvening({ record: newRecord, world: first, minutes: 3, random: chanceOf(0) });
  const told = play(begun, (moment) =>
    moment.kind === "choice" && moment.options[0]?.id === "ploy"
      ? moment.options[0].press
      : goodLearner(moment),
  ).record;

  expect(momentNow(told)?.kind).toBe("done");
  const { open, lastDay, lastLine, doneOn, visits, today } = told.street;
  expect(held.street).toMatchObject({ open, lastDay, lastLine, doneOn, visits });
  expect(held.street.today.lines.map(({ line }) => line)).toEqual(
    today.lines.map(({ line }) => line),
  );
  expect(held.street.answers["first-talk"]?.id).toBe(told.street.answers["first-talk"]?.id);
  expect(held.street.met).toEqual([...met, ...learned]);
  const evenings = (record: typeof told) =>
    record.owed.flatMap((fact) => (fact.kind === "evening" ? [fact.evening, fact.day] : []));
  expect(evenings(held)).toEqual(evenings(told));
  expect(evenings(held)).toEqual([1, day]);
});

test("Evening 2 then asks who told her about the banana", () => {
  const tomorrow = worldOf({ evening: 2, day: dayAfter(1) });
  expect(talkToday(held, tomorrow)).toMatchObject({
    state: "ready",
    open: { question: "Who told her about it?" },
  });
  const begun = startEvening({ record: held, world: tomorrow, minutes: 3, random: chanceOf(0) });
  expect(textOf(play(begun, goodLearner, dayAfter(1)))).toContain(
    "She is your landlady. You ask her who told her about the banana.",
  );
});

test("to close the first visit twice changes nothing", () => {
  expect(afterFirstVisit(held, { world: first, who: "ploy", learned, met })).toBe(held);
});
