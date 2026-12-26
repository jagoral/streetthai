import type { PriceItem } from "@streetthai/content";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { PriceDrillStage } from "../src/features/price-drill/price-drill-stage.tsx";
import { createStageMemory, type StageMemory } from "../src/stage/stage-memory.ts";
import { centreOf, expectNear, mountPaths, slot, useRidePage } from "./ball-ride-harness.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { packPricesAsAsked } from "./price-content.ts";
import { toPhrases } from "./prices-exit.ts";
import type { MountedRoutes } from "./router-harness.tsx";
import { boxOf, expectReadable, expectTargets, pressAtOnce, settle } from "./screen-checks.ts";
import { unmixed } from "./random-from.ts";

const prices = packPricesAsAsked();

useRidePage([1280, 800]);

test("the first price waits silently, and gives nothing about the answer away", async () => {
  const { audio } = mountDrill();
  await expect.element(asks()).toBeVisible();
  await expect.element(page.getByText("1 of 15")).toBeVisible();
  expect(audio.started).toEqual([]);
  const main = page.getByRole("main").element();
  expect(main.querySelector('[lang="th"], [data-tone]')).toBeNull();
  expect(tileNames()).toEqual(["20 baht", "40 baht", "50 baht", "60 baht"]);

  await userEvent.keyboard(" ");
  expect(audio.started).toEqual([clipOf(0, "male")]);
});

test("the ball hops over equal dashes at an even speed, whatever the vendor says", async () => {
  const { audio, motion } = mountDrill();
  await expect.element(asks()).toBeVisible();
  await userEvent.keyboard(" ");
  await soundTo({ audio, motion }, 2);
  await expect.poll(() => slot("hop-line").dataset["dash"]).toBe("3");
  const ring = document.querySelector('[data-slot="hop-ring"]');
  expect(ring).toBeNull();
  await expect.element(play()).toHaveAttribute("data-ball", "away");
});

test("with reduced motion the ball stands on the first dash, and the strokes stand at once", async () => {
  const { audio, motion } = mountDrill({ motion: new FakeRideMotion(true) });
  await expect.element(asks()).toBeVisible();
  await userEvent.keyboard(" ");
  await soundTo({ audio, motion }, 2);
  await expect.poll(() => slot("hop-line").dataset["dash"]).toBe("0");
  const { x } = centreOf(slot("hop-ball"));
  await soundTo({ audio, motion }, 3);
  expect(centreOf(slot("hop-ball")).x).toBe(x);
  audio.finish();
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  await userEvent.keyboard("1");
  await expect.poll(() => document.querySelector('[data-slot="resting-ball"]')).not.toBeNull();
  expect(slot("resting-ball").style.transform).toBe("");
});

test("a number key picks, Enter goes on, and the next price plays by itself", async () => {
  const { audio } = mountDrill();
  await expect.element(asks()).toBeVisible();
  await expect.poll(() => document.activeElement?.tagName).toBe("SECTION");
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("1 of 15")).toBeVisible();

  await userEvent.keyboard("1");
  await expect.element(heading("Right. It was 20 baht.")).toHaveFocus();
  expect(tileNames()).toEqual(["20 baht, correct answer", "40 baht", "50 baht", "60 baht"]);
  expect(page.getByRole("main").element().querySelector('p[lang="th"]')?.textContent).toBe(
    priceAt(0).lines.male?.thai,
  );
  expect(audio.started).toEqual([]);
  await userEvent.keyboard("2");
  expect(tileNames().at(1)).toBe("40 baht");

  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("2 of 15")).toBeVisible();
  await expect.poll(() => audio.started).toEqual([clipOf(1, "male")]);
});

test("a wrong pick names both prices, and the ring waits at the start of the line", async () => {
  mountDrill();
  await page.getByRole("button", { name: "50 baht" }).click();
  await expect
    .element(heading("Not quite. You picked 50 baht. It was 20 baht."))
    .toBeInTheDocument();
  expect(tileNames().at(2)).toBe("50 baht, your answer");
  await expect.poll(() => document.querySelector('[data-slot="ring"]')).not.toBeNull();
  expect(document.querySelector('[data-slot="resting-ball"]')).toBeNull();
});

test("title, tiles and Play keep their places after the pick", async () => {
  mountDrill();
  await expect.element(asks()).toBeVisible();
  await settle(page.getByRole("main").element());
  const before = places();
  await userEvent.keyboard("1");
  await expect.element(page.getByRole("button", { name: "Next" })).toBeVisible();
  await settle(page.getByRole("main").element());
  expect(places()).toEqual(before);
});

test("after a right pick the dashes bend and the ball rides to the end of the last stroke", async () => {
  const { motion } = mountDrill();
  await expect.element(asks()).toBeVisible();
  const dashes = centreOf(slot("hop-line"));
  await userEvent.keyboard("1");
  await expect.poll(() => document.querySelector('[data-slot="resting-ball"]')).not.toBeNull();
  motion.advance();
  const start = centreOf(slot("resting-ball"));
  expect(start.x).toBeLessThan(dashes.x / 2);
  motion.advance(500);
  const last = [...document.querySelectorAll('[data-slot="tone-stroke"]')].at(-1);
  if (last === undefined) throw new Error("the line has no strokes");
  const { right } = last.getBoundingClientRect();
  const end = centreOf(slot("resting-ball"));
  expectNear(end, { x: right, y: end.y }, 2);
  expect(end.x).toBeGreaterThan(start.x);
  expect(motion.running).toBe(false);
});

test("a pick during the clip lets it play to its end, on the strokes", async () => {
  const { audio, motion } = mountDrill();
  await expect.element(asks()).toBeVisible();
  await userEvent.keyboard(" ");
  await soundTo({ audio, motion }, 2);
  await userEvent.keyboard("1");
  await expect.poll(() => document.querySelector("[data-ride]")).not.toBeNull();
  await soundTo({ audio, motion }, 2.4);
  await expect.poll(() => slot("tone-syllables").dataset["ride"]).toBe("riding");
  expect(audio.stops).toBe(0);
  audio.finish();
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  await expect.poll(() => document.querySelector('[data-slot="resting-ball"]')).not.toBeNull();
});

test("another voice says the same price at once before the pick, and waits after it", async () => {
  const { audio } = mountDrill();
  await page.getByRole("button", { name: "Female" }).click();
  await expect.poll(() => audio.started).toEqual([clipOf(0, "female")]);
  await userEvent.keyboard("1");
  await expect.element(heading("Right. It was 20 baht.")).toBeInTheDocument();
  await page.getByRole("button", { name: "Male", exact: true }).click();
  await expect
    .poll(() => page.getByRole("main").element().querySelector('p[lang="th"]')?.textContent)
    .toBe(priceAt(0).lines.male?.thai);
  expect(audio.started).toEqual([clipOf(0, "female")]);
  await expect.element(page.getByText("1 of 15")).toBeVisible();
});

test("a clip that cannot load says so, the prices stay, and Space tries again", async () => {
  const { audio } = mountDrill();
  await expect.element(asks()).toBeVisible();
  await userEvent.keyboard(" ");
  audio.fail(new ClipPlaybackError("clip"));
  await expect
    .element(page.getByRole("alert"))
    .toHaveTextContent("This clip didn't play. Check your connection and try again.");
  expect(tileNames()).toHaveLength(4);
  await userEvent.keyboard(" ");
  await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
  expect(audio.started).toHaveLength(2);
});

test("Escape shows the result so far and then closes, and Prices opens again at the same answered price, silently", async () => {
  const { audio, routes } = mountDrill();
  await expect.element(asks()).toBeVisible();
  await answer(0);
  await userEvent.keyboard("1");
  await expect.element(page.getByRole("button", { name: "Next" })).toBeVisible();
  const started = audio.started.length;
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("heading", { name: /of 2 heard right$/ })).toHaveFocus();
  await expect
    .element(page.getByRole("button", { name: "Go on with price 3" }))
    .toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByText("Phrases")).toBeVisible();

  routes.router.history.push("/prices");
  await expect.element(page.getByText("2 of 15")).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Next" })).toBeVisible();
  expect(audio.started).toHaveLength(started);
});

test("the results count the prices, a card plays and stops its price, and Try again asks only the missed ones", async () => {
  const { audio } = mountDrill();
  await expect.element(asks()).toBeVisible();
  await finishRun(new Set([4, 9]));
  await expect.element(heading("13 of 15 heard right")).toHaveFocus();
  await expect.element(page.getByRole("region", { name: "Missed · 2" })).toBeVisible();
  const card = page.getByRole("button", { name: /^Play: It was 105 baht\./ });
  await card.click();
  await expect.element(card).toHaveAttribute("aria-pressed", "true");
  expect(audio.started.at(-1)).toBe(clipOf(9, "male"));
  await card.click();
  await expect.element(card).toHaveAttribute("aria-pressed", "false");
  const main = page.getByRole("main").element();
  await settle(main);
  expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);

  await expect.element(page.getByRole("button", { name: "Go again" })).not.toBeInTheDocument();
  await page.getByRole("button", { name: "Try 2 again" }).click();
  await expect.element(page.getByText("1 of 2")).toBeVisible();
  await expect.poll(() => audio.started.at(-1)).toBe(clipOf(9, "female"));
  for (const index of [9, 4]) {
    const name = `${priceAt(index).amount} baht`;
    await page.getByRole("button", { name, exact: true }).click();
    await userEvent.keyboard("{Enter}");
  }
  await expect.element(heading("2 of 2 heard right")).toHaveFocus();

  const started = audio.started.length;
  await page.getByRole("button", { name: "Go again" }).click();
  await expect.element(page.getByText("1 of 15")).toBeVisible();
  expect(audio.started).toHaveLength(started);
});

test("Enter tries the missed price again, but not in the first moment of the end", async () => {
  const { motion } = mountDrill();
  await expect.element(asks()).toBeVisible();
  await finishRun(new Set([4]));
  await expect.element(heading("14 of 15 heard right")).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.element(heading("14 of 15 heard right")).toBeVisible();
  motion.advance();
  motion.advance(500);
  pressAtOnce("Enter");
  await expect.element(page.getByText("1 of 1")).toBeVisible();
});

test("a double click on the last Next stays on the results", async () => {
  mountDrill();
  await expect.element(asks()).toBeVisible();
  for (let index = 0; index < 14; index += 1) await answer(index);
  await userEvent.keyboard("1");
  await page.getByRole("button", { name: "Next" }).dblClick({ position: { x: 130, y: 34 } });
  await expect.element(heading(/of 15 heard right$/)).toBeVisible();
});

test("with many missed only the list scrolls, also by keys, and Done stays in sight", async () => {
  mountDrill();
  await expect.element(asks()).toBeVisible();
  await finishRun(new Set(prices.keys()));
  await expect.element(heading("0 of 15 heard right")).toHaveFocus();
  const main = page.getByRole("main").element();
  expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
  await userEvent.keyboard("{PageDown}");
  expect(slot("missed-prices").scrollTop).toBeGreaterThan(100);
  await expect.element(page.getByRole("link", { name: "Done" })).toBeInViewport();
});

test.each([
  [1024, 768],
  [1280, 660],
  [1280, 800],
  [1920, 1080],
])("at %ix%i the longest line fits without scrolling", async (width, height) => {
  await page.viewport(width, height);
  const longest = prices.toSorted(
    (a, b) => (b.lines.male?.syllables.length ?? 0) - (a.lines.male?.syllables.length ?? 0),
  );
  mountDrill({ items: longest });
  await expect.element(asks()).toBeVisible();
  const main = page.getByRole("main").element();
  await settle(main);
  expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
  await userEvent.keyboard("1");
  await expect.element(page.getByRole("button", { name: "Next" })).toBeVisible();
  await settle(main);
  expect(document.querySelectorAll('[data-slot="stage-row"]')).toHaveLength(1);
  expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
  expectReadable(main, '[data-slot="tone-syllable-text"], h1, [data-result] *');
  expectTargets(main);
});

const question = "Which price did you hear?";

interface MountedDrill {
  audio: FakeAudioPlayer;
  motion: FakeRideMotion;
  routes: MountedRoutes;
}

interface MountOptions {
  items?: readonly PriceItem[];
  memory?: StageMemory;
  motion?: FakeRideMotion;
}

function mountDrill({
  items = prices,
  memory = createStageMemory(),
  motion = new FakeRideMotion(),
}: MountOptions = {}): MountedDrill {
  const audio = new FakeAudioPlayer();
  const routes = mountPaths({
    initialPath: "/prices",
    routes: [
      { path: "/phrases", component: () => <p>Phrases</p> },
      {
        path: "/prices",
        component: () => (
          <PriceDrillStage
            prices={items}
            audio={audio}
            memory={memory}
            random={unmixed}
            exit={toPhrases}
            motion={motion}
          />
        ),
      },
    ],
  });
  return { audio, motion, routes };
}

function asks() {
  return heading(question);
}

function heading(name: string | RegExp) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}

function play() {
  return page.getByRole("button", { name: "Play the price" });
}

function tileNames(): (string | null)[] {
  return [...document.querySelectorAll("[data-result]")].map((tile) =>
    tile.getAttribute("aria-label"),
  );
}

function priceAt(index: number): PriceItem {
  const price = prices[index];
  if (price === undefined) throw new Error(`the pack has no price ${index}`);
  return price;
}

/** Where the title, the tiles and Play stand. */
function places(): number[][] {
  return [
    page.getByRole("heading", { level: 1 }),
    ...page.getByRole("group", { name: question }).getByRole("button").all(),
    play(),
  ].map((part) => {
    const { left, top, height } = boxOf(part.element());
    return [left, top, height].map(Math.round);
  });
}

function clipOf(index: number, voice: "male" | "female"): string | undefined {
  return priceAt(index).lines[voice]?.clip?.url;
}

async function answer(index: number, isWrong = false): Promise<void> {
  await expect.element(page.getByText(`${index + 1} of 15`)).toBeVisible();
  const right = tileNames().indexOf(`${priceAt(index).amount} baht`);
  await userEvent.keyboard(`${(isWrong ? (right + 1) % 4 : right) + 1}`);
  await expect.element(page.getByRole("button", { name: "Next" })).toBeVisible();
  await userEvent.keyboard("{Enter}");
}

async function finishRun(missed: ReadonlySet<number>): Promise<void> {
  for (let index = 0; index < 15; index += 1) await answer(index, missed.has(index));
}

/** Lets a clip of 4 seconds sound up to `position`. */
async function soundTo(
  { audio, motion }: Pick<MountedDrill, "audio" | "motion">,
  position: number,
): Promise<void> {
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  const from = audio.clipTime()?.position ?? 0.01;
  const frames = Math.ceil((position - from) / 0.05);
  for (let frame = 0; frame <= frames; frame += 1) {
    audio.setClipTime({ position: from + ((position - from) * frame) / frames, length: 4 });
    motion.advance(((position - from) * 1000) / frames);
  }
}
