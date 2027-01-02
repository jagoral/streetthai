import { street } from "@streetthai/talk/street";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import type { TodayName } from "../src/features/today/today-state.ts";
import { useAppPage } from "./app-harness.tsx";
import {
  expectReadable,
  expectTargets,
  expectTextInside,
  expectWordsWhole,
  framesPassed,
  settle,
} from "./screen-checks.ts";
import { openToday, phoneBefore, phones } from "./today-phone.ts";

useAppPage("today-sizes-test", [390, 844]);

const names: readonly TodayName[] = [
  "new",
  "from-old-app",
  "first-visit-left",
  "first-visit-done",
  "before",
  "big-talk-ready",
  "left",
  "done",
  "done-whole-talk",
  "done-errand",
  "long-away",
  "no-signal",
];

const today = () => document.querySelector<HTMLElement>('[data-slot="today"]');

async function show(name: TodayName): Promise<void> {
  await openToday(await phones[name]());
  await expect.poll(() => today()?.dataset["state"]).toBe(name);
  const isWhole = () =>
    (name !== "first-visit-done" || document.querySelector("[data-practice]") !== null) &&
    (document.querySelector('[data-slot="gain"]') === null ||
      document.querySelector('[data-slot="line-row"]') !== null);
  await expect.poll(isWhole).toBe(true);
  await settle(document.body);
}

const words = () => document.body.innerText.split(/\s+/).filter((word) => word !== "");

test.each(names)(
  "rule 20: %s says the same at 200 percent text, and all of it can be reached",
  async (name) => {
    await show(name);
    const before = words();
    document.documentElement.style.fontSize = "200%";
    onTestFinished(() => {
      document.documentElement.style.removeProperty("font-size");
    });
    await framesPassed();
    expect(words()).toEqual(before);
    expectTextInside(document.body);
    expectTargets(document.body);
  },
);

test.each(names)("%s fits on a phone of 360 by 640 without scrolling", async (name) => {
  await page.viewport(360, 640);
  await show(name);
  expect(document.documentElement.scrollHeight).toBe(640);
  expectTextInside(document.body);
  expectTargets(document.body);
  expectWordsWhole(document.body);
});

const wordsAfter = ({ opens }: (typeof street.evenings)[number]) => JSON.stringify(opens).length;
const [wordiest] = street.evenings.toSorted((one, other) => wordsAfter(other) - wordsAfter(one));

test("the evening with the most words fits on a phone of 360 by 640, too", async () => {
  await page.viewport(360, 640);
  await openToday(phoneBefore({ evening: (wordiest?.evening ?? 0) + 1 }));
  await expect.poll(() => today()?.ariaBusy).toBe("false");
  await settle(document.body);
  expect(document.documentElement.scrollHeight).toBe(640);
  expectTextInside(document.body);
});

test("the moth on the gecko's tail fits on a phone of 360 by 640, too", async () => {
  await page.viewport(360, 640);
  await openToday(phoneBefore({ evening: 5 }));
  await expect.poll(() => document.querySelector('[data-part="moth"]')).not.toBeNull();
  await settle(document.body);
  expect(document.documentElement.scrollHeight).toBe(640);
  expectTextInside(document.body);
  expectTargets(document.body);
});

/** What is drawn of him, his bag and the tortoise. A turned group says a larger box than the shapes in it fill. */
const shapes = () =>
  ["gecko", "hung-bag", "on-floor"].map((part) =>
    [...document.querySelectorAll(`[data-part="${part}"] :is(path, circle, ellipse)`)].map(
      (shape) => shape.getBoundingClientRect(),
    ),
  );

test.each([
  [390, 844],
  [360, 640],
])(
  "on %i by %i the gecko is whole over the tortoise, and no card lies on them",
  async (...size) => {
    await page.viewport(...size);
    await show("done");
    await expect.poll(() => shapes().every((its) => its.length > 0)).toBe(true);
    const card = document.querySelector('[data-slot="today"] > p')?.getBoundingClientRect();
    expect(
      Math.min(
        ...shapes()
          .flat()
          .map(({ top }) => top),
      ),
    ).toBeGreaterThan(0);
    expect(
      Math.max(
        ...shapes()
          .flat()
          .map(({ bottom }) => bottom),
      ),
    ).toBeLessThan((card?.top ?? 0) + 2);
  },
);

test.each(names)("%s can be read in the dark", async (name) => {
  document.documentElement.classList.add("dark");
  await show(name);
  const main = today();
  expect(main).not.toBeNull();
  if (main !== null) expectReadable(main);
});

test.each(names)("%s fits on a laptop of 1024 by 768", async (name) => {
  await page.viewport(1024, 768);
  await show(name);
  expect(document.documentElement.scrollHeight).toBe(768);
  expectTextInside(document.body);
});
