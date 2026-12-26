import { afterEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { Choices } from "../src/features/conversation/conversation-places.ts";
import { timingOf, useRidePage } from "./ball-ride-harness.tsx";
import { act, glide } from "./build-up-harness.tsx";
import { openConversation, title, type Opened } from "./conversation-harness.tsx";
import { manyCountries } from "./conversation-library.ts";
import { expectNoOverlap, expectTargets } from "./screen-checks.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

useRidePage();

afterEach(resetZoom);

describe("“Another country”", () => {
  test("opens the further countries in the order of the alphabet, and Back leads to the nine", async () => {
    const { motion, log } = await opened();
    expect(buttons()).toHaveLength(11);
    await press("Another country", motion);
    const names = buttons().slice(1);
    expect(names).toEqual(names.toSorted((one, other) => one.localeCompare(other, "en")));
    expect([names.length, buttons()[0]]).toEqual([19, "Write your country"]);
    expect(document.activeElement?.textContent).toBe("More countries");
    await act(() => document.querySelector<HTMLElement>('[aria-label="Back"]')?.click());
    expect(buttons()).toHaveLength(11);
    expect(document.activeElement?.textContent).toBe("Another country");
    expect(log).toEqual([]);
  });

  test("a country from it is the Learner's line, is kept, and shows when they come back", async () => {
    const { motion, kept } = await opened();
    await press("Another country", motion);
    await press("Ireland", motion);
    expect(title()).toBe("I’m from Ireland.");
    expect(kept.at(-1)?.country).toBe("from-ireland");
    await act(() => document.querySelector<HTMLElement>('[aria-label="Back"]')?.click());
    await glide(motion, 900);
    expect(buttons().at(-1)).toBe("Another country: Ireland");
    await press("Another country: Ireland", motion);
    expect(document.querySelector('[aria-pressed="true"]')?.textContent).toBe("Ireland");
  });

  test("“Write your country” stands beside the nine too, and the clip stops before what is written", async () => {
    const { motion, kept, audio } = await opened();
    await press("Write your country", motion);
    expect(title()).toBe("I’m from …");
    await write("Brazil");
    expect([title(), kept.at(-1)?.ownCountry]).toEqual(["I’m from Brazil.", "Brazil"]);
    const stops = audio.stops;
    await act(() => document.querySelector<HTMLElement>('[aria-label="Play"]')?.click());
    await glide(motion, 700);
    expect(title()).toBe("I’m from Brazil.");
    expect([audio.started.length, audio.stops]).toEqual([1, stops]);
    await act(() => audio.setClipTime({ position: gapStart - 0.1, length }));
    await glide(motion, 50);
    expect(audio.stops).toBe(stops);
    await act(() => audio.setClipTime({ position: gapStart, length }));
    await glide(motion, 50);
    expect(audio.stops).toBeGreaterThan(stops);
    expect(document.body.textContent).toContain("Now say it with your own country.");
    await act(() => document.querySelector<HTMLElement>('[aria-label="Back"]')?.click());
    await glide(motion, 900);
    expect(buttons().at(-1)).toBe("Another country: Brazil");
  });

  test("a written country that we have is the real line with its sound", async () => {
    const { motion, kept } = await opened();
    await press("Another country", motion);
    await press("Write your country", motion);
    await write("spain");
    expect([title(), kept.at(-1)?.country]).toEqual(["I’m from Spain.", "from-spain"]);
    expect(document.activeElement?.ariaLabel).toBe("Play");
  });

  test("the second half of a double tap chooses no country", async () => {
    const { kept } = await opened();
    await act(() => find("Another country").click());
    await act(() => find("Austria").click());
    expect([buttons().length, kept.length]).toEqual([20, 0]);
  });

  test("the keyboard opens it, chooses and goes back", async () => {
    const { motion, kept } = await opened({}, true);
    find("Another country").focus();
    await userEvent.keyboard("{Enter}");
    await glide(motion, 900);
    await userEvent.keyboard("{ArrowLeft}");
    expect(buttons()).toHaveLength(11);
    await glide(motion, 900);
    await userEvent.keyboard("{Enter}");
    await glide(motion, 900);
    await userEvent.keyboard("{Tab}{Tab}{Enter}");
    expect(kept.at(-1)?.country).toBe("from-austria");
  });
});

test.for([
  { width: 320, height: 568, zoom: 1 },
  { width: 320, height: 640, zoom: 2 },
  { width: 360, height: 740, zoom: 1 },
  { width: 390, height: 844, zoom: 1 },
  { width: 768, height: 1024, zoom: 1 },
  { width: 1024, height: 640, zoom: 1 },
  { width: 1280, height: 720, zoom: 1 },
  { width: 1280, height: 720, zoom: 2 },
])("every country fits its button at $width x $height with text at $zoom", async (room) => {
  await page.viewport(room.width, room.height);
  if (room.zoom > 1) await zoomText(room.zoom);
  const { motion } = await opened({ country: "from-switzerland" }, room.width >= 1024);
  await press("Another country: Switzerland", motion);
  const main = document.querySelector("main");
  if (main === null) throw new Error("the page has no main part");
  expectTargets(main);
  const all = [...main.querySelectorAll<HTMLElement>('[role="group"] button')];
  expectNoOverlap(all);
  expect(
    all
      .slice(1)
      .filter(isCut)
      .map(({ textContent }) => textContent),
  ).toEqual([]);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(room.width);
});

test.for([
  { width: 320, height: 568 },
  { width: 390, height: 664 },
  { width: 1024, height: 640 },
  { width: 1280, height: 720 },
])("“Write your country” is in sight at once at $width x $height", async (room) => {
  await page.viewport(room.width, room.height);
  const { motion } = await opened({}, room.width >= 1024);
  expect(find("Write your country").getBoundingClientRect().bottom).toBeLessThan(room.height);
  await press("Another country", motion);
  expect(find("Write your country").getBoundingClientRect().bottom).toBeLessThan(room.height);
});

async function opened(choices: Partial<Choices> = {}, isWide = false): Promise<Opened> {
  const talk = await openConversation(
    { part: "learn", key: "ask-country" },
    { choices, isWide, conversation: manyCountries },
  );
  await glide(talk.motion, 900);
  return talk;
}

async function press(name: string, motion: Opened["motion"]): Promise<void> {
  await act(() => find(name).click());
  await glide(motion, 900);
}

const { ends, length } = timingOf(manyCountries.lines.exampleCountry.lines.male);
/** When "maa jàak" is over, in seconds. */
const gapStart = ends[1] ?? 0;

async function write(text: string): Promise<void> {
  await userEvent.fill(page.getByRole("textbox"), text);
  await act(() => userEvent.keyboard("{Enter}"));
}

function find(name: string): HTMLElement {
  const found = [...document.querySelectorAll<HTMLElement>('[role="group"] button')].find(
    ({ textContent }) => textContent === name,
  );
  if (found === undefined) throw new Error(`no button "${name}"`);
  return found;
}

function buttons(): readonly string[] {
  return [...document.querySelectorAll('[role="group"] button')].map((one) => one.textContent);
}

/** Whether the text of a button reaches over its padding. */
function isCut(button: HTMLElement): boolean {
  const range = document.createRange();
  range.selectNodeContents(button);
  const [text, box] = [range.getBoundingClientRect(), button.getBoundingClientRect()];
  return text.left < box.left + 3 || text.right > box.right - 3;
}
