import { designTokens } from "@streetthai/ui";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent, type Locator } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { newlySeenStreet } from "../src/features/landing/street/remembered.ts";
import type { LoadStreetFilm } from "../src/features/landing/street/street-film.ts";
import { PASS_PRICE } from "../src/features/paywall/offer.ts";
import { hyphensIn } from "./hyphens.ts";
import {
  explained,
  landingContent,
  library,
  mountChoice,
  mountLanding,
  street,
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
const goOn = page.getByRole("button", { name: "Go on" });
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
  expectNoOverlap([
    ...landing().querySelectorAll(
      "#street-bar .logo, .sign-in, h1, #street-glass :is(.say, .lead, .start, .note)",
    ),
  ]);
  const topicNames = [...landing().querySelectorAll("#street-topics li")];
  expect(topicNames).toHaveLength(street?.topics.length ?? 0);
  expect(topicNames.filter((name) => name.scrollWidth > name.clientWidth)).toEqual([]);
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
    const signIn = page.getByRole("button", { name: "Sign in", exact: true });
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
    await expect.element(page.getByText(/no account needed/)).not.toBeInTheDocument();
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    expect(asked).toHaveLength(1);
  },
);

test("while the progress of a sign-in comes, the first page says so and offers no other sign-in", async () => {
  await page.viewport(390, 844);
  mountLanding({ account: { ...account, status: { text: "You are signed in." } } });
  await expect.element(page.getByText("You are signed in.")).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Sign in" })).not.toBeInTheDocument();
});

test("the first page tells the true numbers and the true price, from the start", async () => {
  const { started } = mountLanding();
  const { topics, phrases } = library;
  await expect
    .element(start.getByText(`${landingContent.freePhrases} free phrases, no account needed`))
    .toBeVisible();
  const text = landing().textContent;
  expect(text).toContain(`Try them free for 7 days, then it’s ${PASS_PRICE} a month.`);
  expect(text).toContain(`${PASS_PRICE} a month for all ${topics.length} topics`);
  expect(text).toContain(`${phrases.length} phrases in all`);
  for (const { title } of topics) expect(text).toContain(title);
  await start.click();
  expect(started).toHaveLength(1);
});

test("a tap on a line says it, and the polite word changes all lines of the visitor", async () => {
  const { film } = mountLanding();
  await expect.poll(() => film.options).toBeDefined();
  expect(politeWordsOfVisitor()).toEqual(["kráp", "kráp", "kráp", "kráp"]);
  await firstScreen.getByRole("button", { name: "Hear “Less sweet, please.”" }).click();
  await firstScreen.getByRole("button", { name: "Say the polite word for women" }).click();
  expect(politeWordsOfVisitor()).toEqual(["ká", "ká", "kâ", "kâ"]);
  expect(film.said).toEqual(["order male", "order female"]);
  expect(film.choices.at(-1)).toEqual({ voice: "female", answer: "eaten", topicAt: 0 });
  await firstScreen.getByRole("button", { name: "Say the polite word for men" }).click();
  expect(politeWordsOfVisitor()).toEqual(["kráp", "kráp", "kráp", "kráp"]);
});

test("the other answer to Bee takes the place of the first one, with what Bee says to it", async () => {
  const { film } = mountLanding();
  await expect.poll(() => film.options).toBeDefined();
  expect(answersInPicture()).toEqual(["eaten", "glad"]);
  const swap = page.getByRole("button", { name: /^Or say: “Not yet/ });
  await clickOutOfPicture(swap);
  expect(answersInPicture()).toEqual(["hungry", "come"]);
  await expect
    .element(page.getByRole("button", { name: /^Or say: “I’ve eaten/ }))
    .toBeInTheDocument();
  expect(film.choices.at(-1)).toEqual({ voice: undefined, answer: "hungry", topicAt: 0 });
});

test("each Topic stands in the list with a phrase to hear and a way in", async () => {
  await page.viewport(390, 844);
  const { film } = mountLanding();
  await expect.poll(() => film.options).toBeDefined();
  const lines = await library.getTopicLines();
  const rows = [...landing().querySelectorAll("#street-topics li")];
  expect(rows).toHaveLength(library.topics.length);
  for (const [index, { id, title, access, scenes }] of library.topics.entries()) {
    const row = rows[index];
    const phrases = scenes.flatMap((scene) => scene.phrases).length;
    expect(row?.textContent).toContain(`${title}${phrases} phrases`);
    expect(row?.querySelector("a")?.getAttribute("href")).toBe(`/topics/${id}`);
    expect(row?.querySelector("button")?.getAttribute("aria-label")).toBe(
      `Hear “${lines[index]?.meaning.replaceAll("'", "’")}”`,
    );
    expect(row?.closest("[data-group]")?.getAttribute("data-group")).toBe(access);
  }
  rows[3]?.scrollIntoView({ behavior: "instant" });
  await expect.poll(() => rows[3]?.querySelector(".tone-line")).not.toBeNull();
  const disc = rows[3]?.querySelector(".disc")?.getBoundingClientRect();
  const { left, top, width } = disc ?? new DOMRect();
  const underFinger = document.elementFromPoint(left + width / 2, top + width / 2);
  expect(underFinger).toBe(rows[3]?.querySelector("button"));
  rows[3]?.querySelector("button")?.click();
  expect(film.said).toEqual(["topic-reactions male"]);
});

test("whoever comes back from a Topic finds the same light and the full list at once", async () => {
  const remembered = newlySeenStreet();
  const { film } = mountLanding({ remembered });
  await expect.poll(() => film.choices.length).toBeGreaterThan(0);
  document.querySelectorAll<HTMLElement>(".bulb")[9]?.click();
  document.querySelector<HTMLElement>("#street-glass .change-word")?.click();
  mountLanding({ remembered, loadTopicLines: () => new Promise(() => undefined) });
  await expect.poll(() => document.querySelectorAll(".topic-row").length).toBeGreaterThan(20);
  expect(document.querySelectorAll('.topic-row .tone-line[data-voice="female"]')).toHaveLength(
    document.querySelectorAll(".topic-row").length,
  );
  const shown = document.querySelector(".topic-card:not(.is-out) .topic-name");
  expect(shown?.textContent).toBe("The weather");
});

test("a double click on Play says the line once", async () => {
  const { film } = mountLanding();
  await expect.poll(() => film.choices.length).toBeGreaterThan(0);
  const play = document.querySelector("#street-glass .say-it") ?? document.body;
  await userEvent.dblClick(page.elementLocator(play));
  expect(film.said).toHaveLength(1);
});

test("a light shows its Topic, and the arrow keys go along the string", async () => {
  await page.viewport(1440, 900);
  const { film } = mountLanding();
  await expect.poll(() => film.options).toBeDefined();
  const shown = () => landing().querySelector(".topic-card:not(.is-out)")?.textContent;
  expect(shown()).toContain("First words");
  const lights = [...landing().querySelectorAll<HTMLElement>(".bulb")];
  expect(lights.map(({ tabIndex }) => tabIndex).filter((index) => index === 0)).toHaveLength(1);
  lights[14]?.click();
  await expect.poll(shown).toContain("There’s a gecko in my room!");
  expect([film.choices.at(-1)?.topicAt, film.said.at(-1)]).toEqual([14, "topic"]);
  lights[14]?.focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect.poll(shown).toContain("What is the Wi-Fi password?");
  expect(document.activeElement).toBe(lights[15]);
  await userEvent.keyboard("{End}{ArrowRight}");
  await expect.poll(shown).toContain("Muay Thai");
  expect(lights[23]?.getAttribute("aria-pressed")).toBe("true");
});

const brokenFilms: Readonly<Record<string, LoadStreetFilm>> = {
  "does not load": () => Promise.reject(new Error("no network")),
  "does not start": async () => () => {
    throw new Error("no scenery");
  },
};

test.for(Object.entries(brokenFilms))(
  "where the film %s, the page is whole and its line can be heard",
  async ([, loadFilm]) => {
    const { audio } = mountLanding({ loadFilm });
    await expect.poll(() => landing().classList.contains("is-without-film")).toBe(true);
    const reached = [...landing().querySelectorAll("a, button")].filter((button) =>
      button.checkVisibility({ visibilityProperty: true }),
    );
    expect(reached.filter((button) => button.closest(".scene:not(#street-glass)"))).toEqual([]);
    await firstScreen.getByRole("button", { name: "Hear “Less sweet, please.”" }).click();
    expect(audio.started).toEqual([street?.lines.order.said.clip.url]);
    await firstScreen.getByRole("button", { name: "Say the polite word for women" }).click();
    expect(audio.started.at(-1)).toBe(street?.lines.order.other?.clip.url);
  },
);

test("the browser bar is light with the page, and follows the theme again after it", async () => {
  document.documentElement.classList.add("dark");
  mountLanding();
  await expect.element(start).toBeVisible();
  await expect.poll(barColor).toBe(designTokens.light.color.background);
  mountChoice();
  await expect.poll(barColor).toBe(designTokens.dark.color.background);
});

test("the bar turns the sound on and off once the film runs, and a clip that fails says so", async () => {
  await page.viewport(1280, 800);
  const { film } = mountLanding();
  await page.getByRole("button", { name: "Turn on sound" }).click();
  film.options?.onSound(true);
  await page.getByRole("button", { name: "Turn off sound" }).click();
  expect(film.sounds).toEqual([true, false]);
  await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
  film.options?.onTrouble(true);
  await expect.element(page.getByRole("alert")).toBeVisible();
});

test("the film ends with its page", async () => {
  const { film } = mountLanding();
  await expect.poll(() => film.options).toBeDefined();
  mountChoice();
  await expect.poll(() => film.ends).toBe(1);
});

test("a conversation that was left goes on from the first page, or begins again", async () => {
  const pressed: string[] = [];
  mountLanding({
    resume: {
      label: "Go on to your lines",
      startAgain: "Start again",
      onResume: () => pressed.push("goes on"),
      onStartAgain: () => pressed.push("again"),
    },
  });
  await firstScreen.getByRole("button", { name: "Go on to your lines" }).click();
  const inBar = landing().querySelector(".small-start");
  expect([inBar?.textContent, inBar?.ariaLabel]).toEqual(["Go on", "Go on to your lines"]);
  await firstScreen.getByRole("button", { name: "Start again" }).click();
  expect(pressed).toEqual(["goes on", "again"]);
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
    for (const part of ["#street-glass", "#street-questions", "#street-foot"])
      expectReadable(partOf(part), "h1, h2");
    for (const part of ["#street-bar", "#street-glass", "#street-foot"])
      expectTargets(partOf(part));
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
  for (const part of ["#street-bar", "#street-glass", "#street-questions", "#street-foot"])
    expectTextInside(partOf(part));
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

function landing(): HTMLElement {
  return partOf('[data-slot="landing"]');
}

function barColor(): string | undefined {
  return document.querySelector<HTMLMetaElement>('meta[name="theme-color"]:not([media])')?.content;
}

function partOf(selector: string): HTMLElement {
  const found = [...document.querySelectorAll<HTMLElement>(selector)].at(-1);
  if (found === undefined) throw new Error(`${selector} is not there`);
  return found;
}

function politeWordsOfVisitor(): readonly (string | null | undefined)[] {
  const lines = landing().querySelectorAll(
    ':is([data-line="order"], [data-line="eaten"], [data-line="hungry"])',
  );
  return [...lines].map((line) => [...line.querySelectorAll(".tone-word")].at(-1)?.textContent);
}

function answersInPicture(): readonly (string | undefined)[] {
  const lines = landing().querySelectorAll<HTMLElement>(".answers > :not(.is-out) [data-line]");
  return [...lines].map(({ dataset }) => dataset["line"]);
}

async function clickOutOfPicture(button: Locator): Promise<void> {
  await expect.element(button).toBeInTheDocument();
  const element = button.element();
  if (element instanceof HTMLElement) element.click();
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
