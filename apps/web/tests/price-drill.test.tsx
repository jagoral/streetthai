import type { PriceItem } from "@streetthai/content";
import { designTokens, designTokensCss } from "@streetthai/ui";
import { StrictMode } from "react";
import { afterEach, beforeAll, expect, test } from "vitest";
import { page } from "vitest/browser";
import { PriceDrillScreen } from "../src/features/price-drill/price-drill-screen.tsx";
import globalCss from "../src/styles.css?inline";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { fixtureClipUrl } from "./phrase-content.ts";
import { pricesWithClips, seedPrices } from "./price-content.ts";
import { mountRoutes, type MountedRoutes } from "./router-harness.tsx";

const mounted: MountedRoutes[] = [];

beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
});

afterEach(async () => {
  for (const routes of mounted.splice(0)) {
    routes.unmount();
  }
  await page.viewport(414, 896);
});

test("Start plays each price's vendor clip in the chosen voice and shows four amounts from the loaded set", async () => {
  const prices = pricesWithClips();
  const audio = new FakeAudioPlayer();
  mountDrill(prices, audio);

  await expect
    .element(page.getByRole("heading", { level: 1, name: "Practise prices" }))
    .toBeVisible();
  await page.getByRole("button", { name: "Female" }).click();
  const start = getComputedStyle(page.getByRole("button", { name: "Start" }).element());
  expect(start.color).toBe(rgb(designTokens.light.color.primaryForeground));
  await page.getByRole("button", { name: "Start" }).click();

  await expect.element(page.getByRole("heading", { level: 1, name: "1 of 2" })).toBeVisible();
  await expect.element(page.getByText("Female voice")).toBeVisible();
  await expect.element(page.getByText("Preview Audio")).toBeVisible();
  const amount = page.getByText(baht(15000)).element();
  expect(getComputedStyle(amount).fontSize).toBe(designTokens.light.text.soundMd.size);
  expect(audio.started).toEqual([fixtureClipUrl]);
  const replay = page.getByRole("button", { name: "Replay" });
  await expect.element(replay).toHaveAttribute("aria-pressed", "true");
  const options = page
    .getByRole("group", { name: "Which price did you hear?" })
    .getByRole("button");
  expect(options.elements().map((option) => option.getAttribute("aria-label"))).toEqual([
    "95 baht",
    "1000 baht",
    "15000 baht",
    "22000 baht",
  ]);
  expect(options.elements().map((option) => option.textContent)).toEqual(
    [95, 1000, 15000, 22000].map(baht),
  );

  audio.finish();
  await expect.element(replay).toHaveAttribute("aria-pressed", "false");
  await replay.click();
  expect(audio.started).toEqual([fixtureClipUrl, fixtureClipUrl]);
});

test("a pick fills right or wrong, reveals the right amount, and Next plays the next price", async () => {
  const audio = new FakeAudioPlayer();
  mountDrill(pricesWithClips(), audio);
  await page.getByRole("button", { name: "Start" }).click();
  await expect.element(page.getByRole("heading", { level: 1, name: "1 of 2" })).toBeVisible();
  expect(strokeCount()).toBe(0);

  await page.getByRole("button", { name: "1000 baht" }).click();

  const wrong = page.getByRole("button", { name: "1000 baht, your answer" });
  const right = page.getByRole("button", { name: "95 baht, correct answer" });
  await expect.element(wrong).toBeVisible();
  await expect.element(page.getByText("Not quite")).toBeVisible();
  expect(strokeCount()).toBeGreaterThan(0);
  await expect
    .element(page.getByText(`You picked ${baht(1000)}. It was ${baht(95)}.`))
    .toBeVisible();
  await settle();
  expect(getComputedStyle(right.element()).backgroundColor).toBe(
    rgb(designTokens.light.color.primary),
  );
  expect(getComputedStyle(wrong.element()).backgroundColor).toBe(
    rgb(designTokens.light.color.secondary),
  );
  for (const answer of [right, wrong]) {
    expect(getComputedStyle(answer.element()).borderTopWidth).toBe("0px");
  }
  expect(document.activeElement?.getAttribute("data-slot")).toBe("price-feedback");

  const options = page
    .getByRole("group", { name: "Which price did you hear?" })
    .getByRole("button");
  expect(options.elements().map((option) => option.getAttribute("aria-disabled"))).toEqual([
    "true",
    "true",
    "true",
    "true",
  ]);
  await expect
    .element(page.getByRole("button", { name: "15000 baht" }))
    .toHaveAttribute("data-result", "idle");

  await page.getByRole("button", { name: "Next" }).click();

  await expect.element(page.getByRole("heading", { level: 1, name: "2 of 2" })).toBeVisible();
  expect(strokeCount()).toBe(0);
  expect(audio.started).toEqual([fixtureClipUrl, fixtureClipUrl]);
  await expect.element(page.getByRole("button", { name: "Next" })).not.toBeInTheDocument();
  await page.getByRole("button", { name: "1000 baht" }).click();
  await expect.element(page.getByText("Right", { exact: true })).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "1000 baht, correct answer" }))
    .toHaveAttribute("data-result", "right");
});

test("after the last price the score card shows correct over total and the missed prices", async () => {
  mountDrill(pricesWithClips(), new FakeAudioPlayer());
  await page.getByRole("button", { name: "Start" }).click();

  await page.getByRole("button", { name: "22000 baht" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "1000 baht" }).click();
  await page.getByRole("button", { name: "Next" }).click();

  await expect
    .element(page.getByRole("heading", { level: 1, name: "1 of 2 heard right" }))
    .toBeVisible();
  const missed = page.getByRole("region", { name: "Missed · 1" });
  await expect.element(missed.getByText(`It was ${baht(95)}`)).toBeVisible();
  await expect.element(missed.getByText(`You picked ${baht(22000)}`)).toBeVisible();
  await expect.element(page.getByRole("link", { name: "Done" })).toHaveAttribute("href", "/");

  await page.getByRole("button", { name: "Go again" }).click();
  await expect.element(page.getByRole("heading", { level: 1, name: "1 of 2" })).toBeVisible();
});

test("a clean run reads n of n heard right", async () => {
  mountDrill(pricesWithClips(), new FakeAudioPlayer());
  await page.getByRole("button", { name: "Start" }).click();
  for (const amount of [95, 1000]) {
    await page.getByRole("button", { name: `${amount} baht` }).click();
    await page.getByRole("button", { name: "Next" }).click();
  }

  await expect
    .element(page.getByRole("heading", { level: 1, name: "2 of 2 heard right" }))
    .toBeVisible();
  await expect.element(page.getByRole("region")).not.toBeInTheDocument();
});

test("a price without a clip in the chosen voice is skipped, not asked silently", async () => {
  const audio = new FakeAudioPlayer();
  mountDrill(pricesWithClips(["baht-1000"]), audio);
  await expect.element(page.getByText("1 price", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();

  await expect.element(page.getByRole("heading", { level: 1, name: "1 of 1" })).toBeVisible();
  const options = page
    .getByRole("group", { name: "Which price did you hear?" })
    .getByRole("button");
  expect(options.elements()).toHaveLength(4);
  await page.getByRole("button", { name: "1000 baht" }).click();
  await page.getByRole("button", { name: "Next" }).click();

  await expect
    .element(page.getByRole("heading", { level: 1, name: "1 of 1 heard right" }))
    .toBeVisible();
  expect(audio.started).toEqual([fixtureClipUrl]);
});

test("with no playable price in the chosen voice the start screen says so and offers no Start", async () => {
  mountDrill(seedPrices(), new FakeAudioPlayer());

  await expect.element(page.getByText("No prices to practise in this voice yet.")).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Start" })).not.toBeInTheDocument();
  await expect.element(page.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
});

test("at 360px five-digit amounts, the feedback and the score card fit without overflow", async () => {
  await page.viewport(360, 740);
  mountDrill(pricesWithClips(), new FakeAudioPlayer());
  await page.getByRole("button", { name: "Female" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await expect.element(page.getByRole("heading", { level: 1, name: "1 of 2" })).toBeVisible();
  expectNoHorizontalOverflow();

  await page.getByRole("button", { name: "22000 baht" }).click();
  await expect.element(page.getByText("Not quite")).toBeVisible();
  await settle();
  expectNoHorizontalOverflow();
  const main = page.getByRole("main").element();
  expect(main.scrollHeight).toBeLessThanOrEqual(window.innerHeight);

  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "95 baht" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await expect
    .element(page.getByRole("heading", { level: 1, name: "0 of 2 heard right" }))
    .toBeVisible();
  expectNoHorizontalOverflow();
});

test("in StrictMode, which runs effects twice, the clip still plays by itself and Replay stops it", async () => {
  const audio = new FakeAudioPlayer();
  mounted.push(
    mountRoutes({
      initialPath: "/prices",
      routes: [
        {
          path: "/prices",
          component: () => (
            <StrictMode>
              <PriceDrillScreen prices={pricesWithClips()} audio={audio} />
            </StrictMode>
          ),
        },
      ],
    }),
  );
  await page.getByRole("button", { name: "Start" }).click();
  const replay = page.getByRole("button", { name: "Replay" });

  await expect.element(replay).toHaveAttribute("aria-pressed", "true");
  expect([audio.started.length, audio.stops]).toEqual([2, 1]);
  await replay.click();
  await expect.element(replay).toHaveAttribute("aria-pressed", "false");
  expect([audio.started.length, audio.stops]).toEqual([2, 2]);
});

function mountDrill(prices: readonly PriceItem[], audio: FakeAudioPlayer): void {
  mounted.push(
    mountRoutes({
      initialPath: "/prices",
      routes: [
        { path: "/", component: () => null },
        { path: "/prices", component: () => <PriceDrillScreen prices={prices} audio={audio} /> },
      ],
    }),
  );
}

function strokeCount(): number {
  return document.querySelectorAll('[data-slot="tone-stroke"]').length;
}

function baht(amount: number): string {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: "THB",
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 0,
  }).format(amount);
}

function expectNoHorizontalOverflow(): void {
  const container = page.getByRole("main").element();
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  for (const element of [container, ...container.querySelectorAll("*")]) {
    if (element instanceof SVGElement && !(element instanceof SVGSVGElement)) continue;
    if (element.classList.contains("sr-only")) continue;
    expect(element.scrollWidth, `${element.tagName} ${element.className}`).toBeLessThanOrEqual(
      element.clientWidth || element.scrollWidth,
    );
    expect(element.getBoundingClientRect().right).toBeLessThanOrEqual(window.innerWidth);
  }
}

async function settle(): Promise<void> {
  await Promise.all(
    document.body.getAnimations({ subtree: true }).map((animation) => animation.finished),
  );
}

function rgb(hex: string): string {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16),
  );
  return `rgb(${red}, ${green}, ${blue})`;
}
