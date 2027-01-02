import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import type { LoadStreetFilm } from "../src/features/landing/street/street-film.ts";
import { PASS_PRICE } from "../src/features/paywall/offer.ts";
import { hyphensIn } from "./hyphens.ts";
import {
  explained,
  landingContent,
  library,
  mountChoice,
  mountLanding,
  mountWithFilm,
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

const firstScreen = page.getByRole("region", { name: /^Learn the Thai/ });
const start = firstScreen.getByRole("button", { name: /^Start free/ });
const title = page.getByRole("heading", { level: 1 });
const signIn = page.getByRole("button", { name: "Sign in", exact: true });
const hear = firstScreen.getByRole("button", { name: /^Hear/ });
const goOn = page.getByRole("button", { name: "Go on" });
const foot = page.getByRole("contentinfo");
const men = page.getByRole("radio", { name: "Men usually say mâi pèt kráp" });
const women = page.getByRole("radio", { name: "Women usually say mâi pèt kâ" });
const { male, female } = explained.lines;

const account = { onSignIn: () => {}, ref: null };

const windows: readonly PageSize[] = [
  [390, 844],
  [360, 740],
  [1024, 720],
  [1440, 900],
];

test.for(windows)("in a window of %i by %i both pages are whole", async ([width, height]) => {
  await page.viewport(width, height);
  mountLanding({ account });
  await expect.element(start).toBeVisible();
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
  expectNoOverlap([title.element(), signIn.element(), start.element()]);
  mountChoice("male");
  await expect.element(men).toBeVisible();
  expectWhole();
});

test("on a small phone Start and Go on are in sight without a scroll", async () => {
  await page.viewport(320, 568);
  mountLanding({ account });
  await expect.element(start).toBeVisible();
  expect(start.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(568);
  mountChoice();
  await expect.element(goOn).toBeVisible();
  expect(goOn.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(568);
});

test.each([
  ["a narrow phone", [320, 568]],
  ["a phone", [390, 844]],
  ["a laptop", [1280, 800]],
] as const)(
  "on %s a quiet Sign in stands at the top right, and Start stays the one large button",
  async (_, [width, height]) => {
    await page.viewport(width, height);
    const asked: number[] = [];
    mountLanding({ account: { ...account, onSignIn: () => asked.push(1) } });
    await expect.element(signIn).toBeVisible();
    const place = signIn.element().getBoundingClientRect();
    expect(place.top).toBeLessThan(88);
    expect(place.right).toBeGreaterThan(width * 0.8);
    expect(place.height).toBeGreaterThanOrEqual(44);
    await signIn.click();
    expect(asked).toHaveLength(1);
  },
);

test.each([
  ["a small phone", [320, 568], 3],
  ["a phone", [390, 844], 3],
  ["a laptop", [1280, 800], 2],
] as const)(
  "after a sign-out, on %s, the first page says at its top where the progress is, and one signs in right there",
  async (_, [width, height], lines) => {
    await page.viewport(width, height);
    const asked: number[] = [];
    const status = {
      text: "Signed out. The progress is still on this device.",
      afterLink: "to see it.",
    };
    mountLanding({ account: { ...account, onSignIn: () => asked.push(1), status } });
    const words = page.getByText(
      "Signed out. The progress is still on this device. Sign in to see it.",
    );
    await expect.element(words).toBeVisible();
    const { lineHeight } = getComputedStyle(words.element());
    const { height: textHeight } = words.element().getBoundingClientRect();
    expect(Math.round(textHeight / parseFloat(lineHeight))).toBeLessThanOrEqual(lines);
    expect(start.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(height);
    await expect.element(page.getByText(/teaches you everyday phrases/)).not.toBeInTheDocument();
    await expect.element(firstScreen.getByText(/no account needed/)).not.toBeInTheDocument();
    await signIn.click();
    expect(asked).toHaveLength(1);
  },
);

test("while the progress of a sign-in comes, the first page says so and offers no other sign-in", async () => {
  await page.viewport(390, 844);
  mountLanding({ account: { ...account, status: { text: "You are signed in." } } });
  await expect.element(page.getByText("You are signed in.")).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Sign in" })).not.toBeInTheDocument();
});

test("the page tells the true numbers and the true price, and leads to every Topic", async () => {
  const { started } = mountLanding();
  await expect
    .element(
      start.getByText(new RegExp(`${landingContent.freePhrases} free phrases, no account needed`)),
    )
    .toBeVisible();
  const { topics, phrases } = library;
  const { textContent } = main();
  expect(textContent).toContain(`${phrases.length} phrases`);
  expect(textContent).toContain(`${topics.length} topics`);
  expect(textContent).toContain(`${PASS_PRICE} a month`);
  const ways = [...main().querySelectorAll("a")].map((way) => way.getAttribute("href"));
  expect(ways).toEqual(expect.arrayContaining(topics.map(({ id }) => `/topics/${id}`)));
  await start.click();
  expect(started).toHaveLength(1);
});

/** In ms. With the sound on, a scene has said its line by then. */
const longEnoughToSpeak = 900;

const brokenFilms: Readonly<Record<string, LoadStreetFilm>> = {
  "does not load": () => Promise.reject(new Error("no network")),
  "does not start": async () => () => {
    throw new Error("no scenery");
  },
};

test.for(Object.entries(brokenFilms))(
  "where the film %s, its line can be heard and Start leads on",
  async ([, loadFilm]) => {
    const { audio, started } = mountLanding({ loadFilm });
    await hear.click();
    expect(audio.started).toHaveLength(1);
    await start.click();
    expect(started).toHaveLength(1);
  },
);

test("the page is silent until somebody asks for the sound", async () => {
  await page.viewport(1280, 800);
  const { audio } = await mountWithFilm();
  window.scrollTo({ top: 2 * window.innerHeight, behavior: "instant" });
  await new Promise((resolve) => setTimeout(resolve, longEnoughToSpeak));
  expect(audio.started).toEqual([]);
  await page.getByRole("button", { name: "Turn on sound" }).click();
  await expect.poll(() => audio.started).toHaveLength(1);
});

test("Start keeps the focus that it had before the film began", async () => {
  const { started } = await mountWithFilm(() => {
    window.scrollTo({ top: 5 * window.innerHeight, behavior: "instant" });
    const button = start.element();
    if (button instanceof HTMLElement) button.focus();
  });
  await expect.element(start).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  expect(started).toHaveLength(1);
});

test("whoever goes on by Tab sees each control that has the focus", async () => {
  await mountWithFilm();
  const reached = new Set<Element>();
  for (let step = 0; step < 24; step++) {
    await userEvent.tab();
    const control = document.activeElement ?? document.body;
    reached.add(control);
    await expect.poll(() => isInSight(control), { interval: 16 }).toBe(true);
  }
  expect(reached.size).toBe(24);
});

test("whoever leaves the page takes nothing of its film along", async () => {
  const marks = document.documentElement.getAttributeNames();
  await mountWithFilm();
  mountChoice();
  await expect.poll(() => document.adoptedStyleSheets).toHaveLength(0);
  expect(document.documentElement.getAttributeNames()).toEqual(marks);
});

test("a press on Start before the app ran counts once it runs", async () => {
  const { started } = mountLanding({ takeEarly: () => true });
  await expect.poll(() => started).toHaveLength(1);
});

test("a library that lacks a line of the street has a first page without them", async () => {
  const { started } = mountLanding({ street: undefined, account });
  await expect.element(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Start free" }).click();
  expect(started).toHaveLength(1);
  await expect.element(page.getByRole("link", { name: "Terms" })).toBeVisible();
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
    for (const part of [firstScreen, foot]) {
      expectReadable(part.element(), "h1, h2");
      expectTargets(part.element());
    }
    mountChoice("male");
    await expect.element(men).toBeVisible();
    expectReadable(main(), "h1");
    expectTargets(main());
  },
);

test("130% text at 320 px: nothing is cut off at the sides", async () => {
  await page.viewport(320, 640);
  growText(1.3);
  mountLanding({ account });
  await expect.element(start).toBeVisible();
  for (const part of [firstScreen, foot]) expectTextInside(part.element());
  mountChoice("male");
  await expect.element(men).toBeVisible();
  expectTextInside(main());
});

test("200% zoom: nothing of the choice is cut off at the sides", async () => {
  await page.viewport(320, 640);
  await zoomText(2);
  mountChoice("male");
  await expect.element(men).toBeVisible();
  expectTextInside(main());
});

test("the hyphens of the large words stand between their syllables", async () => {
  mountChoice();
  await expect.element(men).toBeVisible();
  expect(hyphensIn(men.element()).every((place) => place === "in the middle")).toBe(true);
});

function isInSight(control: Element): boolean {
  const { left, top, width, height } = control.getBoundingClientRect();
  return control.contains(document.elementFromPoint(left + width / 2, top + height / 2));
}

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
