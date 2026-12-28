import { numberWords, type PriceItem, type VendorLine } from "@streetthai/content";
import { expect, test } from "vitest";
import { type Locator, page } from "vitest/browser";
import { PriceDrillScreen } from "../src/features/price-drill/price-drill-screen.tsx";
import { PriceDrillStage } from "../src/features/price-drill/price-drill-stage.tsx";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { mountPaths, slot, useRidePage } from "./ball-ride-harness.tsx";
import { committedPrices, pricesOf } from "./committed-prices.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { toLearn } from "./prices-exit.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectReadable,
  expectUnderWords,
  pressButton,
  settle,
} from "./screen-checks.ts";
import { unmixed } from "./random-from.ts";

useRidePage();

test("after the pick each word shows its meaning, the number stands out, and a line adds it up", async () => {
  await page.viewport(390, 844);
  const { audio } = mount();
  expect(document.querySelector('[data-slot="price-sum"], [data-slot="word-meaning"]')).toBeNull();
  await hear(audio);
  await page.getByRole("button", { name: "1500 baht" }).click();
  await expect.poll(sumText).toMatch(/^one thousand \+ five hundred = 1,500/);
  expect(sumText()).toMatch(/ is short for .+, 1,500\. The last “hundred” is dropped\.$/);
  expect(markedMeanings()).toEqual(["thousand", "five"]);
  const main = page.getByRole("main").element();
  await settle(main);
  expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(844);
  expectReadable(main, '[data-slot="word-meaning"], [data-slot="price-sum"] *');
  expectUnderWords(slot("answer-words"), [...main.querySelectorAll('[data-slot="word-meaning"]')]);
});

test.each([320, 360, 390])(
  "at %i px a number that fits one row is never cut in two",
  async (width) => {
    await page.viewport(width, 740);
    for (const { amount } of committedPrices) {
      const { audio, unmount } = mount(amount);
      await hear(audio, pressButton);
      await pressButton(page.getByRole("button", { name: `${amount} baht`, exact: true }));
      await expect.poll(sumText).toContain("=");
      await settle(page.getByRole("main").element());
      const tops = marked().map((meaning) => Math.round(boxOf(meaning).top));
      expect(new Set(tops).size, `${amount}`).toBe(1);
      expectNoHorizontalOverflow(page.getByRole("main").element());
      unmount();
    }
  },
);

test("on the smallest phone the sum of every price stands in sight without scrolling", async () => {
  await page.viewport(320, 568);
  for (const { amount } of committedPrices) {
    const { audio, unmount } = mount(amount);
    await hear(audio, pressButton);
    await pressButton(page.getByRole("button", { name: `${amount} baht`, exact: true }));
    await expect.poll(sumText).toContain("=");
    await settle(page.getByRole("main").element());
    const { top, height } = boxOf(slot("price-sum"));
    expect(top + height, `${amount}`).toBeLessThan(boxOf(slot("screen-footer")).top);
    unmount();
  }
});

test.each([
  [360, 640],
  [390, 664],
  [390, 844],
])(
  "at %i x %i the amounts keep their places when a bare number is explained",
  async (width, height) => {
    await page.viewport(width, height);
    const bare = pricesOf(20, 60).map(onlyNumber);
    expect(bare).toHaveLength(2);
    for (const price of bare) {
      const { audio, unmount } = mount(price.amount, 1, false, [price, ...pricesOf(14, 100, 250)]);
      await hear(audio);
      await settle(page.getByRole("main").element());
      const before = tilePlaces();
      await page.getByRole("button", { name: `${price.amount} baht`, exact: true }).click();
      await expect.poll(sumText).toContain("=");
      await settle(page.getByRole("main").element());
      expect(tilePlaces(), `${price.amount}`).toEqual(before);
      expect(boxOf(slot("price-sum")).top).toBeGreaterThan(boxOf(slot("answer-words")).top);
      unmount();
    }
  },
);

test("Slower plays the price slowly at once, and goes off when the clip ends", async () => {
  const { audio } = mount();
  const slower = page.getByRole("button", { name: "Slower" });
  await hear(audio);
  await expect.element(slower).not.toBeInTheDocument();
  await page.getByRole("button", { name: "1500 baht" }).click();
  const started = audio.started.length;
  await slower.click();
  await expect.element(slower).toHaveAttribute("aria-pressed", "true");
  expect([audio.started.length, audio.speed]).toEqual([started + 1, 0.75]);
  audio.finish();
  await expect.element(slower).toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toHaveLength(started + 1);
  await page.getByRole("button", { name: /^Play the price/ }).click();
  expect([audio.started.length, audio.speed]).toEqual([started + 2, 1]);
});

test("a phone goes on at the same price after another screen", async () => {
  const { audio, routes } = mount(14, 4);
  await hear(audio);
  await page.getByRole("button", { name: "14 baht", exact: true }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await expect.element(page.getByText("2 of 4")).toBeVisible();
  await page.getByRole("link", { name: "Close" }).click();
  await page.getByRole("link", { name: "Done" }).click();
  await expect.element(page.getByText("Learn", { exact: true })).toBeVisible();
  const started = audio.started.length;
  routes.router.history.push("/prices");
  await expect.element(page.getByText("2 of 4")).toBeVisible();
  expect(audio.started).toHaveLength(started);
});

test("the end explains each missed price", async () => {
  const { audio } = mount(120);
  await hear(audio);
  await page.getByRole("button", { name: "14 baht", exact: true }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await expect.element(page.getByRole("heading", { name: "One to hear again" })).toBeVisible();
  expect(sumText()).toMatch(/^one hundred \+ twenty = 120.+The last “ten” is dropped\.$/);
});

test("105 is told apart from 150, and 100 from 101", async () => {
  for (const [amount, note] of [
    [105, /105Here .+ is just five: .+ is 105, not 150\.$/],
    [100, /100In .+ the “one” comes after “hundred”\. It still means 100, not 101\.$/],
  ] as const) {
    const { audio, unmount } = mount(amount);
    await hear(audio);
    await page.getByRole("button", { name: `${amount} baht`, exact: true }).click();
    await expect.poll(sumText).toMatch(note);
    unmount();
  }
});

test("a missed 40 says four × ten at the end", async () => {
  const { audio } = mount(40);
  await hear(audio);
  await page.getByRole("button", { name: "14 baht", exact: true }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await expect.poll(sumText).toBe("four × ten = 40");
});

test("a missed price of one word shows its meaning at the end, and no sum", async () => {
  const { audio } = mount(20);
  await hear(audio);
  await page.getByRole("button", { name: "14 baht", exact: true }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await expect.element(page.getByRole("heading", { name: "One to hear again" })).toBeVisible();
  await expect.poll(markedMeanings).toEqual(["twenty"]);
  expect(sumText()).toBe("");
});

test.each([
  [1024, 768],
  [1280, 660],
  [1920, 1080],
])(
  "on a desktop of %ix%i the longest price is explained without scrolling",
  async (width, height) => {
    await page.viewport(width, height);
    mount(1200, 1, true);
    await page.getByRole("button", { name: "14 baht", exact: true }).click();
    await expect.poll(sumText).toMatch(/^one thousand \+ two hundred = 1,200/);
    expect(markedMeanings()).toEqual(["thousand", "two"]);
    const main = page.getByRole("main").element();
    await settle(main);
    expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
    const [words, sum] = [slot("stage-words"), slot("price-sum")].map(boxOf);
    expect(sum?.top).toBeGreaterThanOrEqual((words?.top ?? 0) + (words?.height ?? 0));
  },
);

/** The drill with the price of `amount` first, in a run of `length`. */
function mount(amount = 1500, length = 1, onStage = false, given?: readonly PriceItem[]) {
  const audio = new FakeAudioPlayer();
  const others = [14, 100, 250, 40].filter((other) => other !== amount);
  const all = given ?? pricesOf(amount, ...others);
  const prices = all.map((price, index) =>
    index < length ? price : { ...price, lines: silent(price.lines) },
  );
  const shared = {
    prices,
    audio,
    memory: createStageMemory(),
    random: unmixed,
    exit: toLearn,
    motion: new FakeRideMotion(),
  };
  const routes = mountPaths({
    initialPath: "/prices",
    routes: [
      { path: "/", component: () => <p>Learn</p> },
      {
        path: "/prices",
        component: () =>
          onStage ? <PriceDrillStage {...shared} /> : <PriceDrillScreen {...shared} />,
      },
    ],
  });
  return { audio, routes, unmount: routes.unmount };
}

/** The price said as its number alone, as a Word Set says it. */
function onlyNumber({ lines: { female, male }, ...price }: PriceItem): PriceItem {
  return {
    ...price,
    lines: {
      ...(female && { female: numberLine(female) }),
      ...(male && { male: numberLine(male) }),
    },
  };
}

function numberLine(line: VendorLine): VendorLine {
  const words = numberWords(line);
  return {
    thai: line.thai,
    clip: line.clip,
    syllables: words.flatMap(({ syllables }) => syllables),
    wordMeanings: words.flatMap(({ meaning }) => meaning ?? []),
  };
}

/** The same lines without clips, so that they are not asked but still give their words. */
function silent({ female, male }: PriceItem["lines"]): PriceItem["lines"] {
  const [her, his] = [female, male].map((line) => line && { ...line, clip: undefined });
  return { ...(her && { female: her }), ...(his && { male: his }) };
}

function tilePlaces(): number[][] {
  return [...document.querySelectorAll("[data-result]")].map((tile) => {
    const { left, top, height } = boxOf(tile);
    return [left, top, height].map(Math.round);
  });
}

async function hear(
  audio: FakeAudioPlayer,
  press = (button: Locator) => button.click(),
): Promise<void> {
  await press(page.getByRole("button", { name: /^Play the price/ }));
  audio.finish();
  await expect.poll(() => document.querySelector('[data-result="live"]')).not.toBeNull();
}

function sumText(): string {
  return document.querySelector('[data-slot="price-sum"]')?.textContent ?? "";
}

function marked(): Element[] {
  return [...document.querySelectorAll('[data-slot="word-meaning"].text-foreground')];
}

function markedMeanings(): (string | null)[] {
  return marked().map(({ textContent }) => textContent);
}
