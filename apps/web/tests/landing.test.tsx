import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { introductionCopy } from "../src/features/conversation/conversation-copy.ts";
import { hyphensIn } from "./hyphens.ts";
import {
  explained,
  landingContent,
  mountChoice,
  mountLanding,
  useLandingStyles,
} from "./landing-harness.tsx";
import {
  expectNoOverlap,
  expectReadable,
  expectTargets,
  expectTextInside,
  pressButton,
  type PageSize,
} from "./screen-checks.ts";
import { growText, resetText, resetZoom, zoomText } from "./zoom-text.ts";

useLandingStyles();

beforeEach(async () => {
  await page.viewport(390, 844);
});

afterEach(async () => {
  resetText();
  await resetZoom();
  document.documentElement.classList.remove("dark");
});

const start = page.getByRole("button", { name: "Start" });
const goOn = page.getByRole("button", { name: "Go on" });
const men = page.getByRole("radio", { name: "Men usually say mâi pèt kráp" });
const women = page.getByRole("radio", { name: "Women usually say mâi pèt kâ" });
const { male, female } = explained.lines;

const windows: readonly PageSize[] = [
  [390, 844],
  [360, 740],
  [1024, 720],
  [1440, 900],
];

test.for(windows)("in a window of %i by %i both pages are whole", async ([width, height]) => {
  await page.viewport(width, height);
  mountLanding();
  await expect.element(start).toBeVisible();
  expectWhole();
  expectNoOverlap([...main().querySelectorAll("h1, h2, p:not(.sr-only), section > div, button")]);
  mountChoice("male");
  await expect.element(men).toBeVisible();
  expectWhole();
});

test("on the smallest phone Start and Go on are in sight without a scroll", async () => {
  await page.viewport(320, 568);
  mountLanding();
  await expect.element(start).toBeVisible();
  expect(start.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(568);
  mountChoice();
  await expect.element(goOn).toBeVisible();
  expect(goOn.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(568);
});

test("the first page says what the lines are, and what Start opens", async () => {
  const { started } = mountLanding();
  await expect.element(page.getByText("The lines show how your voice moves.")).toBeVisible();
  await expect.element(page.getByText(introductionCopy.title)).toBeVisible();
  await expect.element(page.getByText(/In 10 short lines|in 10 short lines/)).toBeVisible();
  await expect.element(page.getByText(/The first 15 are free\.$/)).toBeVisible();
  await start.click();
  expect(started).toHaveLength(1);
});

test("a press on Start before the app ran counts once it runs", async () => {
  const { started } = mountLanding({ takeEarly: () => true });
  await expect.poll(() => started).toHaveLength(1);
});

test("without the conversation the first page promises none, and leads to Sound Spelling", async () => {
  mountLanding({ content: { ...landingContent, hasConversation: false } });
  await expect.element(start).toBeVisible();
  expect(page.getByText(introductionCopy.title).elements()).toEqual([]);
});

test("a card says its line and is chosen, the other one cuts it off, and only Go on leads on", async () => {
  const { audio, chosen, wentOn } = mountChoice();
  await expect
    .element(page.getByRole("radiogroup", { name: "Choose your polite “Not spicy, please”" }))
    .toBeVisible();
  await men.click();
  await expect.element(men).toHaveAttribute("aria-checked", "true");
  expect(audio.started).toEqual([male.clip?.url]);
  const stops = audio.stops;
  await women.click();
  expect(audio.stops).toBeGreaterThan(stops);
  expect(audio.started).toEqual([male.clip?.url, female.clip?.url]);
  await expect.element(men).toHaveAttribute("aria-checked", "false");
  await pressButton(women);
  expect(audio.started).toHaveLength(3);
  expect([chosen, wentOn]).toEqual([["male", "female"], []]);
  await goOn.click();
  expect(wentOn).toEqual(["female"]);
});

test("Go on before a choice says what is missing, and a choice takes that away", async () => {
  const { wentOn } = mountChoice();
  const status = page.getByRole("status");
  await expect.element(status).toHaveTextContent("You can change it later in Settings.");
  await expect.element(goOn).toHaveAttribute("aria-disabled", "true");
  goOn.element().dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await expect.element(status).toHaveTextContent("Choose one of the two first.");
  expect(wentOn).toEqual([]);
  await pressButton(men);
  await expect.element(status).toHaveTextContent("You can change it later in Settings.");
});

test("the keys choose, say it again and go on, and the arrows move inside the group", async () => {
  await page.viewport(1280, 800);
  const { audio, chosen, wentOn } = mountChoice();
  await expect.element(men).toBeVisible();
  await userEvent.keyboard("2");
  await expect.element(women).toHaveAttribute("aria-checked", "true");
  await userEvent.keyboard(" ");
  expect(audio.started).toEqual([female.clip?.url, female.clip?.url]);
  await userEvent.tab();
  while (document.activeElement?.role !== "radio") await userEvent.tab();
  await userEvent.keyboard("{ArrowUp}");
  await expect.element(men).toHaveFocus();
  await expect.element(men).toHaveAttribute("aria-checked", "true");
  expect(chosen).toEqual(["female", "male"]);
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  await userEvent.keyboard("{Enter}");
  expect(wentOn).toEqual(["male"]);
});

test("whoever comes back sees their word chosen, in silence", async () => {
  const { audio, wentOn } = mountChoice("female");
  await expect.element(women).toHaveAttribute("aria-checked", "true");
  expect(audio.started).toEqual([]);
  await pressButton(goOn);
  expect(wentOn).toEqual(["female"]);
});

test("when a clip does not load, the page says so and Go on works", async () => {
  const { audio, wentOn } = mountChoice();
  await pressButton(men);
  audio.fail(new ClipPlaybackError("clip"));
  await expect.element(page.getByRole("alert")).toBeVisible();
  await pressButton(goOn);
  expect(wentOn).toEqual(["male"]);
});

test.for(["light", "dark"] as const)(
  "%s: every text can be read, and every control can be hit",
  async (theme) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    mountLanding();
    await expect.element(start).toBeVisible();
    expectReadable(main(), "h1, h2");
    expectTargets(main());
    mountChoice("male");
    await expect.element(men).toBeVisible();
    expectReadable(main(), "h1");
    expectTargets(main());
  },
);

test.for([
  { name: "130% text at 320 px", grow: () => growText(1.3) },
  { name: "200% zoom", grow: () => zoomText(2) },
])("$name: nothing is cut off at the sides", async ({ grow }) => {
  await page.viewport(320, 640);
  await grow();
  mountLanding();
  await expect.element(start).toBeVisible();
  expectTextInside(main());
  mountChoice("male");
  await expect.element(men).toBeVisible();
  expectTextInside(main());
});

test("the hyphens of the large words stand between their syllables", async () => {
  mountChoice();
  await expect.element(men).toBeVisible();
  expect(hyphensIn(men.element()).every((place) => place === "in the middle")).toBe(true);
});

/** The page that was mounted last. */
function main(): HTMLElement {
  const found = [...document.querySelectorAll<HTMLElement>("main")].at(-1);
  if (found === undefined) throw new Error("the page is not there");
  return found;
}

function expectWhole(): void {
  const { scrollHeight, scrollWidth } = document.documentElement;
  expect(scrollHeight).toBeLessThanOrEqual(window.innerHeight);
  expect(scrollWidth).toBeLessThanOrEqual(window.innerWidth);
}
