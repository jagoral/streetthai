import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { iSaidIt } from "../src/features/daily-talk/said-button.tsx";
import { dayKeyPrefix } from "../src/features/days/diary-keys.ts";
import type { Told } from "../src/features/days/diary-entry.ts";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { mountDays, soundEnds, type DaysSetup, type MountedDays } from "./days-device.ts";
import { dayTold, dayWithoutLine, personHeard, talkHeld } from "./diary-samples.ts";
import {
  expectReadable,
  expectTargets,
  expectTextInside,
  expectWordsWhole,
  framesPassed,
  settle,
} from "./screen-checks.ts";
import { learnedLines, twoMonths } from "./told-days.ts";

useAppPage("days-sizes-test", [390, 844]);

const button = (name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const words = (text: string) => page.getByText(text, { exact: false }).first();

interface Shown {
  readonly address: string;
  /** What stands there once the page is whole. */
  readonly ends: string;
  readonly setup?: DaysSetup;
  readonly act?: (app: MountedDays) => Promise<void>;
}

const hers: DaysSetup = { told: twoMonths, learned: learnedLines };

const peopleHeard = twoMonths.filter(({ kind }) => kind === "real").length;

const saidDay: Shown = {
  address: `${where.day}#2026-12-02`,
  ends: "The app can’t hear you.",
  act: async (app) => {
    await button("Hear it first").click();
    await soundEnds(app, 1);
    await expect.element(button("Hear it again")).toBeVisible();
  },
};

const helpedDay: Shown = {
  address: `${where.day}#2026-11-28`,
  ends: "The app can’t hear you.",
  act: async () => {
    await button("First word").click();
    await expect.poll(() => document.querySelector('[data-slot="first-word"]')).not.toBeNull();
  },
};

const pages: Readonly<Record<string, Shown>> = {
  "the list": { address: where.days, ends: "lines learned" },
  "the page before the first talk": {
    address: where.days,
    ends: "Go to the first talk",
    setup: {},
  },
  "a day": { address: `${where.day}#2026-12-02`, ends: "The app can’t hear you." },
  "a day that was said": saidDay,
  "a day with its first word": helpedDay,
  "an own word": { address: `${where.day}#2026-11-03`, ends: "is your own word" },
  "a month": { address: `${where.month}#2026-12`, ends: "Pad thai with fresh shrimp." },
  "a whole talk": {
    address: `${where.held}#2026-11-11.lunch-with-ploy`,
    ends: "Hear the whole talk",
  },
  "the real people": {
    address: where.people,
    ends: "A colleague said, 5 Nov",
    act: async () => {
      await expect
        .poll(() => document.querySelectorAll('[data-slot="spoken-row"]').length)
        .toBe(peopleHeard);
    },
  },
};

async function show({ address, ends, setup = hers, act }: Shown): Promise<MountedDays> {
  const app = await mountDays(address, setup);
  await expect.element(words(ends)).toBeVisible();
  await act?.(app);
  await settle(document.body);
  return app;
}

const bars = () =>
  [...document.querySelectorAll("nav")].filter((bar) => bar.checkVisibility()).length;

/** The moment of the next frame after the page was laid out and its observers were called, and before it is painted. */
const beforePaint = () =>
  new Promise<void>((resolve) => {
    const observer = new ResizeObserver(() => {
      observer.disconnect();
      resolve();
    });
    observer.observe(document.body);
  });

const shownWords = () => document.body.innerText.split(/\s+/).filter((word) => word !== "");

test.each(Object.entries(pages))(
  "rule 20: %s says the same at 200 percent text, and nothing leaves the screen",
  async (_name, shown) => {
    await show(shown);
    const before = shownWords();
    document.documentElement.style.fontSize = "200%";
    onTestFinished(() => {
      document.documentElement.style.removeProperty("font-size");
    });
    await framesPassed();
    await expect.poll(shownWords).toEqual(before);
    expectTextInside(document.body);
    expectTargets(document.body);
  },
);

test("the words of a line fit in the very frame in which the text grows, so nobody sees them jump", async () => {
  await show(saidDay);
  document.documentElement.style.fontSize = "200%";
  onTestFinished(() => {
    document.documentElement.style.removeProperty("font-size");
  });
  await beforePaint();
  const line = document.querySelector('[data-slot="talk-words"]');
  expect(line?.scrollWidth).toBe(line?.clientWidth);
  expectTextInside(document.body);
});

test.each(Object.entries(pages))("%s holds on a phone of 320 by 568", async (_name, shown) => {
  await page.viewport(320, 568);
  await show(shown);
  expect(document.documentElement.scrollWidth).toBe(320);
  expectTextInside(document.body);
  expectTargets(document.body);
  expectWordsWhole(document.body);
});

test.each(Object.entries(pages))("%s can be read in the dark", async (_name, shown) => {
  document.documentElement.classList.add("dark");
  await show(shown);
  for (const key of document.querySelectorAll('[data-slot="three-keys"] button')) key.remove();
  const main = document.querySelector("main");
  expect(main).not.toBeNull();
  if (main !== null) expectReadable(main);
});

test.each(Object.entries(pages))("%s holds on a laptop of 1024 by 768", async (_name, shown) => {
  await page.viewport(1024, 768);
  await show(shown);
  expectTextInside(document.body);
  expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(window.innerHeight);
});

test.each([
  [360, 640],
  [390, 844],
])("at %i by %i the first word leaves what to do in sight", async (width, height) => {
  await page.viewport(width, height);
  await show(helpedDay);
  const note = words("The app can’t hear you.").element().getBoundingClientRect();
  expect(note.bottom).toBeLessThan(button(iSaidIt).element().getBoundingClientRect().top);
});

test.each([
  [360, 640],
  [390, 844],
])(
  "at %i by %i the line, its meanings and the keys stand there without a scroll",
  async (width, height) => {
    await page.viewport(width, height);
    await show({ ...saidDay, address: `${where.day}#2026-11-28` });
    const meaning = words("polite word").element().getBoundingClientRect();
    const keys = button("Hear it again").element().getBoundingClientRect();
    expect(meaning.bottom).toBeLessThan(keys.top);
    expect(keys.bottom).toBeLessThanOrEqual(height);
    expect(document.documentElement.scrollHeight).toBe(height);
  },
);

const longWord = "Spaghettieiswaffelbananensplitkuchenstück";

/** Three hundred days in a row, back from 1 January 2027, with everything that the diary can hold. */
const threeHundredDays: readonly Told[] = Array.from({ length: 300 }, (_, before) => {
  const day = new Date(Date.UTC(2027, 0, 1 - 299 + before)).toISOString().slice(0, 10);
  if (before % 29 === 0) return talkHeld(day, { talk: `talk-${before}` });
  if (before % 17 === 0) return personHeard(day);
  if (before === 298)
    return dayWithoutLine(day, { english: `${longWord}.`, word: longWord, ownWord: longWord });
  return dayTold(day, { evening: (before % 60) + 1 });
});

test("three hundred days, a word of 40 letters and an entry that nobody can read", async () => {
  await page.viewport(320, 568);
  const broken = `${dayKeyPrefix}2026-12-24.broken`;
  const local = new Map([[broken, '{"kind":"day","day":"yesterday"}']]);
  const app = await mountDays(where.days, { told: threeHundredDays, local });
  await expect.element(words("In all")).toBeVisible();
  const row = page.getByRole("link", { name: new RegExp(longWord) });
  await expect.element(row).toBeVisible();
  for (const month of ["November", "October"]) await button(month).click();
  await expect
    .poll(() => document.querySelectorAll('[data-slot="diary-row"]').length)
    .toBeGreaterThan(65);
  await settle(document.body);
  expectTextInside(document.body);
  expectTargets(document.body);

  await row.click();
  await expect.element(page.getByRole("heading", { level: 1, name: `${longWord}.` })).toBeVisible();
  await settle(document.body);
  expectTextInside(document.body);
  await button("Change this day").click();
  await button(/^Say something else for this day/).click();
  await expect.element(page.getByRole("textbox")).toHaveValue(longWord);
  expectTextInside(document.body);
  expect(app.local.get(broken)).toBe('{"kind":"day","day":"yesterday"}');
});

test("the tab bar stands on the list and not on a day, where the thumb needs the keys", async () => {
  const list = await mountDays(where.days, hers);
  await expect.poll(bars).toBe(1);
  await list.close();
  await mountDays(`${where.day}#2026-11-28`, hers);
  await expect.element(words("The app can’t hear you.")).toBeVisible();
  expect(bars()).toBe(0);
});
