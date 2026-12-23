import {
  createContentCatalog,
  packEntriesFrom,
  parseStudioPack,
  type PhraseCard,
} from "@streetthai/content";
import { designTokens, designTokensCss, tones, type Tone } from "@streetthai/ui";
import { useParams } from "@tanstack/react-router";
import { afterEach, beforeAll, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import thinSlicePack from "../../../src/content/packs/thin-slice.json";
import { PhraseCardScreen } from "../src/features/phrases/phrase-card-screen.tsx";
import { PhraseList } from "../src/features/phrases/phrase-list.tsx";
import globalCss from "../src/styles.css?inline";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { cardWithClip, fixtureClipUrl, seedPhrases, worstCaseCard } from "./phrase-content.ts";
import { mountRoutes, type MountedRoutes } from "./router-harness.tsx";
import { zoomText } from "./zoom-text.ts";

const catalog = createContentCatalog("internal", packEntriesFrom([parseStudioPack(thinSlicePack)]));
const thaiScript = /[฀-๿]/;

const starting = "[data-starting-style]";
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
  document.documentElement.style.removeProperty("zoom");
  document.documentElement.classList.remove("dark");
  await page.viewport(414, 896);
});

test("/phrases lists every loaded Phrase Card and each row opens /phrases/$id", async () => {
  const phrases = seedPhrases();
  const { router } = mountPhrases(phrases, new FakeAudioPlayer(), "/phrases");

  const rows = page.getByRole("list").getByRole("link");
  await expect.element(rows.first()).toBeVisible();
  expect(rows.elements().map((row) => row.getAttribute("href"))).toEqual(
    phrases.map(({ id }) => `/phrases/${id}`),
  );
  expect(document.body.textContent).not.toMatch(thaiScript);

  const [, second] = phrases;
  if (second === undefined) throw new Error("the seed has fewer than two phrases");
  await page.getByRole("link", { name: second.meaning }).click();

  await expect.element(page.getByRole("heading", { level: 1, name: second.meaning })).toBeVisible();
  expect(router.state.location.pathname).toBe(`/phrases/${second.id}`);

  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.element(page.getByRole("heading", { level: 1, name: "Phrases" })).toBeVisible();
});

test("the card fills the screen with the meaning and boxless tone syllables, and no Thai script or Tip", async () => {
  const [card] = seedPhrases();
  if (card === undefined) throw new Error("the seed has no phrase cards");
  mountCard(card, new FakeAudioPlayer());

  await expect.element(page.getByRole("heading", { level: 1, name: card.meaning })).toBeVisible();
  await expect.element(page.getByText(card.tip)).not.toBeInTheDocument();
  const main = page.getByRole("main").element();
  expect(getComputedStyle(main).minHeight).toBe(`${window.innerHeight}px`);
  expect(main.getBoundingClientRect().height).toBe(window.innerHeight);
  expect(main.textContent).not.toMatch(thaiScript);

  const syllables = [...main.querySelectorAll<HTMLElement>("[data-tone]")];
  expect(syllables.map((syllable) => syllable.dataset["tone"])).toEqual(
    card.lines.male.syllables.map(({ tone }) => tone),
  );
  for (const syllable of syllables) {
    const tone = toneOf(syllable);
    const [text] = syllable.children;
    const stroke = syllable.querySelector("svg");
    if (text === undefined || stroke === null) throw new Error("a syllable lacks text or stroke");
    const textStyle = getComputedStyle(text);
    expect(textStyle.color).toBe(rgb(designTokens.light.tone[tone]));
    expect(textStyle.fontWeight).toBe("600");
    expect(getComputedStyle(stroke).stroke).toBe(rgb(designTokens.light.tone[tone]));
    const box = getComputedStyle(syllable);
    expect([box.backgroundColor, box.borderTopWidth]).toEqual(["rgba(0, 0, 0, 0)", "0px"]);
  }
  expect(designTokens.light.tone.mid).toBe(designTokens.light.color.foreground);
});

test("at 200% text the card grows past the screen instead of clipping", async () => {
  await page.viewport(390, 844);
  mountCard(worstCaseCard(), new FakeAudioPlayer());
  await expect.element(page.getByRole("heading", { level: 1 })).toBeVisible();
  const main = page.getByRole("main").element();
  const normalHeight = main.scrollHeight;

  await zoomText(2);

  await expect.poll(() => main.scrollHeight).toBeGreaterThan(normalHeight);
  expect(getComputedStyle(main).overflowY).toBe("visible");
  expect(main.scrollHeight).toBe(main.clientHeight);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
});

test("the player plays the learner's line, and a preview clip is labelled on the card", async () => {
  const audio = new FakeAudioPlayer();
  mountCard(cardWithClip("male"), audio);
  const play = page.getByRole("button", { name: "Play your line" });
  await expect.element(page.getByRole("main").getByText("Preview Audio")).toBeVisible();

  await play.click();

  expect(audio.started).toEqual([fixtureClipUrl]);
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  audio.finish();
  await expect.element(play).toHaveAttribute("aria-pressed", "false");
});

test("the card offers only Back, More, Slower and Play", async () => {
  mountCard(await longestCard(), new FakeAudioPlayer());
  await expect.element(page.getByRole("button", { name: "Play your line" })).toBeVisible();

  const controls = [...document.querySelectorAll("a, button")];
  expect(controls.map((control) => control.getAttribute("aria-label"))).toEqual([
    "Back to Phrases",
    "More",
    "Slower",
    "Play your line",
  ]);
});

test("Slower stays on until tapped again and fills instead of drawing an outline", async () => {
  const audio = new FakeAudioPlayer();
  mountCard(cardWithClip("male"), audio);
  const play = page.getByRole("button", { name: "Play your line" });
  const slower = page.getByRole("button", { name: "Slower" });
  await expect.element(slower).toHaveAttribute("aria-pressed", "false");
  await expect.element(page.getByText("0.75x")).not.toBeInTheDocument();

  await slower.click();

  await expect.element(slower).toHaveAttribute("aria-pressed", "true");
  await expect.element(page.getByText("0.75x")).toBeVisible();
  await settle(slower.element());
  const style = getComputedStyle(slower.element());
  expect(style.backgroundColor).toBe(rgb(designTokens.light.color.primary));
  expect(style.color).toBe(rgb(designTokens.light.color.primaryForeground));
  expect(style.borderTopWidth).toBe("0px");
  expect(audio.started).toEqual([]);

  for (let times = 0; times < 2; times += 1) {
    await play.click();
    expect(audio.speed).toBe(0.75);
    audio.finish();
    await expect.element(play).toHaveAttribute("aria-pressed", "false");
    await expect.element(slower).toHaveAttribute("aria-pressed", "true");
  }

  await slower.click();
  await expect.element(slower).toHaveAttribute("aria-pressed", "false");
  await play.click();
  expect(audio.speed).toBe(1);
});

test("Slower stays on in the next card, and off once it is tapped off there", async () => {
  const audio = new FakeAudioPlayer();
  const [first, second] = await catalog.listPhrases();
  if (first === undefined || second === undefined) throw new Error("the pack has too few phrases");
  mountPhrases([first, second], audio, `/phrases/${first.id}`);
  const slower = page.getByRole("button", { name: "Slower" });
  const play = page.getByRole("button", { name: "Play your line" });
  await slower.click();

  await openCard(second);
  await expect.element(slower).toHaveAttribute("aria-pressed", "true");
  await play.click();
  expect(audio.started).toEqual([second.lines.male.clip?.url]);
  expect(audio.speed).toBe(0.75);

  await openCard(first);
  await expect.element(slower).toHaveAttribute("aria-pressed", "true");

  await openCard(second);
  await slower.click();
  await openCard(first);
  await expect.element(slower).toHaveAttribute("aria-pressed", "false");
  await play.click();
  expect(audio.started.at(-1)).toBe(first.lines.male.clip?.url);
  expect(audio.speed).toBe(1);
});

test("a clip that cannot play says so above Play, and the next try clears it", async () => {
  await page.viewport(360, 740);
  const audio = new FakeAudioPlayer();
  mountCard(cardWithClip("male"), audio);
  const play = page.getByRole("button", { name: "Play your line" });
  const message = page.getByText("This clip didn't play. Check your connection and try again.");

  await play.click();
  audio.fail(new ClipPlaybackError(fixtureClipUrl));

  await expect.element(message).toBeVisible();
  expect(page.getByRole("alert").element()).toBe(message.element());
  await expect.element(play).toHaveAttribute("aria-pressed", "false");
  expect(boxOf(message.element()).bottom).toBeLessThanOrEqual(boxOf(play.element()).top);
  expectNoHorizontalOverflow(page.getByRole("main").element());

  await play.click();
  await expect.element(message).not.toBeInTheDocument();
  expect(audio.started).toHaveLength(2);
});

test("a blocked autoplay is not reported as a connection problem", async () => {
  const audio = new FakeAudioPlayer();
  mountCard(cardWithClip("male"), audio);
  const play = page.getByRole("button", { name: "Play your line" });

  await play.click();
  audio.fail(new DOMException("blocked", "NotAllowedError"));

  await expect.element(play).toHaveAttribute("aria-pressed", "false");
  await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
});

test("without a clip for the chosen voice there is no player, and a studio clip has no Preview Audio label", async () => {
  mountCard(cardWithClip("female", "studio"), new FakeAudioPlayer());
  await expect.element(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect.element(page.getByRole("region", { name: "Player" })).not.toBeInTheDocument();

  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("button", { name: "Female" }).click();
  await userEvent.keyboard("{Escape}");

  await expect.element(page.getByRole("button", { name: "Play your line" })).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Slower" })).toBeVisible();
  await expect.element(page.getByText("Preview Audio")).not.toBeInTheDocument();
});

test("More holds Show to Local, the voice and the Tip, and nothing for a missing feature", async () => {
  const card = cardWithClip("male");
  mountCard(card, new FakeAudioPlayer());
  await page.getByRole("button", { name: "More" }).click();
  const sheet = page.getByRole("dialog", { name: "More" });

  await expect.element(sheet.getByText(card.tip)).toBeVisible();
  await expect
    .element(sheet.getByRole("group", { name: "Voice" }).getByRole("button", { name: "Male" }))
    .toHaveAttribute("aria-pressed", "true");
  const controls = sheet.getByRole("button").elements();
  expect(
    controls.map((control) => control.getAttribute("aria-label") ?? control.textContent),
  ).toEqual(["Close", `Show to Local${card.lines.male.thai}`, "Male", "Female"]);
});

test("the voice chosen in More is the one the card shows and plays", async () => {
  const audio = new FakeAudioPlayer();
  const card = await longestCard();
  mountCard(card, audio);
  await page.getByRole("button", { name: "Slower" }).click();
  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("button", { name: "Female" }).click();
  await expect.element(page.getByRole("button", { name: "Female", pressed: true })).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();

  await page.getByRole("button", { name: "Play your line" }).click();

  expect(audio.started).toEqual([card.lines.female.clip?.url]);
  expect(audio.speed).toBe(0.75);
  expect(document.querySelectorAll("main [data-tone]")).toHaveLength(
    card.lines.female.syllables.length,
  );
});

test("focus moves into More, Escape and Close give it back, and so does Show to Local", async () => {
  mountCard(cardWithClip("male"), new FakeAudioPlayer());
  const more = page.getByRole("button", { name: "More" });
  const sheet = page.getByRole("dialog", { name: "More" });

  await more.click();
  await expect.element(sheet).toBeVisible();
  await expect.poll(focusIsInside).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.element(sheet).not.toBeInTheDocument();
  await expect.element(more).toHaveFocus();

  await userEvent.keyboard("{Enter}");
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect.element(sheet).not.toBeInTheDocument();
  await expect.element(more).toHaveFocus();

  await more.click();
  await sheet.getByRole("button", { name: /Show to Local/ }).click();
  await expect.element(sheet).not.toBeInTheDocument();
  await expect.element(page.getByRole("dialog")).toBeVisible();
  await settle(page.getByRole("dialog").element());
  await expect.poll(focusIsInside).toBe(true);
  await nextFrames(3);
  expect(focusIsInside()).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(more).toHaveFocus();
});

describe.each(["light", "dark"] as const)("in %s, the longest phrase at 360px", (theme) => {
  test.each([1, 2])("at zoom %s nothing is cut and Play stays on screen", async (zoom) => {
    await page.viewport(360, 740);
    document.documentElement.classList.toggle("dark", theme === "dark");
    await zoomText(zoom);
    const audio = new FakeAudioPlayer();
    mountCard(await longestCard(), audio);
    const play = page.getByRole("button", { name: "Play your line" });
    await page.getByRole("button", { name: "Slower" }).click();
    await play.click();
    audio.fail(new ClipPlaybackError("offline"));
    await expect.element(page.getByRole("alert")).toBeVisible();
    const main = page.getByRole("main").element();
    await settle(main);

    expectNoHorizontalOverflow(main);
    expectTargets(main);
    expectReadable(main);
    expectNoOverlap([...main.querySelectorAll('section button, [data-slot="speed"]')]);
    const footer = main.querySelector('[data-slot="screen-footer"]');
    if (footer === null) throw new Error("the card has no player");
    for (const top of [0, document.documentElement.scrollHeight]) {
      window.scrollTo(0, top);
      expect(boxOf(footer).bottom).toBeCloseTo(window.innerHeight, 0);
      expect(boxOf(footer).top).toBeGreaterThan(window.innerHeight * 0.35);
    }
    const phrase = main.querySelector('[data-slot="tone-syllables"]');
    if (phrase === null) throw new Error("the card has no phrase");
    expect(boxOf(phrase).bottom).toBeLessThanOrEqual(boxOf(footer).top);
    window.scrollTo(0, 0);
    expect(boxOf(page.getByRole("heading", { level: 1 }).element()).top).toBeGreaterThan(0);

    await page.getByRole("button", { name: "More" }).click();
    const sheet = page.getByRole("dialog", { name: "More" });
    await expect.element(sheet).toBeVisible();
    await settle(sheet.element());
    expectWholeSheet(sheet.element());

    await sheet.getByRole("button", { name: /Show to Local/ }).click();
    await expect.element(sheet).not.toBeInTheDocument();
    const full = page.getByRole("dialog").element();
    await settle(full);
    expectWholeSheet(full);
  });
});

test("the More sheet shows the Thai at 32px in Show to Local, and tapping that Thai expands it to a full-screen view", async () => {
  const card = cardWithClip("male");
  mountCard(card, new FakeAudioPlayer());

  await page.getByRole("button", { name: "More" }).click();

  const sheet = page.getByRole("dialog", { name: "More" });
  await expect.element(sheet).toBeVisible();
  const thai = sheet.getByText(card.lines.male.thai);
  await expect.element(thai).toHaveAttribute("lang", "th");
  expect(getComputedStyle(thai.element()).fontSize).toBe("32px");
  await expect
    .element(sheet.getByRole("button", { name: `Show to Local ${card.lines.male.thai}` }))
    .toBeVisible();

  await thai.click();

  const full = page.getByRole("dialog", { name: card.meaning });
  await expect.element(full).toBeVisible();
  await expect.element(sheet).not.toBeInTheDocument();
  const fullThai = full.getByText(card.lines.male.thai);
  await expect.element(fullThai).toHaveAttribute("lang", "th");
  await settle(full.element());
  const bounds = full.element().getBoundingClientRect();
  expect([bounds.top, bounds.left, bounds.width, bounds.height]).toEqual([
    0,
    0,
    window.innerWidth,
    window.innerHeight,
  ]);
  expect(Number.parseFloat(getComputedStyle(fullThai.element()).fontSize)).toBeGreaterThan(32);
});

test("at 360px long Thai strings with stacked tone marks render without overflow", async () => {
  await page.viewport(360, 740);
  const card = worstCaseCard();
  mountCard(card, new FakeAudioPlayer());

  await expect.element(page.getByRole("heading", { level: 1 })).toBeVisible();
  expectNoHorizontalOverflow(page.getByRole("main").element());

  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("button", { name: "Female" }).click();
  await expect.element(page.getByRole("button", { name: "Female", pressed: true })).toBeVisible();
  expectNoHorizontalOverflow(document.querySelector("main") ?? document.body);
  const sheet = page.getByRole("dialog", { name: "More" });
  await expect.element(sheet.getByText(card.lines.female.thai)).toBeVisible();
  await settle(sheet.element());
  expectNoHorizontalOverflow(sheet.element());

  await sheet.getByText(card.lines.female.thai).click();
  const full = page.getByRole("dialog", { name: card.meaning });
  await expect.element(full.getByText(card.lines.female.thai)).toBeVisible();
  await settle(full.element());
  expectNoHorizontalOverflow(full.element());
});

async function openCard(card: PhraseCard): Promise<void> {
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await page.getByRole("link", { name: card.meaning }).click();
  await expect.element(page.getByRole("heading", { level: 1, name: card.meaning })).toBeVisible();
}

function mountPhrases(
  phrases: readonly PhraseCard[],
  audio: FakeAudioPlayer,
  initialPath: string,
): MountedRoutes {
  const slower = createSlowerStore();
  const routes = mountRoutes({
    initialPath,
    routes: [
      { path: "/phrases", component: () => <PhraseList phrases={phrases} /> },
      {
        path: "/phrases/$id",
        component: function PhraseRoute() {
          const { id } = useParams({ strict: false });
          const card = phrases.find((phrase) => phrase.id === id);
          return card === undefined ? null : (
            <PhraseCardScreen card={card} audio={audio} slower={slower} />
          );
        },
      },
    ],
  });
  mounted.push(routes);
  return routes;
}

function mountCard(card: PhraseCard, audio: FakeAudioPlayer): MountedRoutes {
  return mountPhrases([card], audio, `/phrases/${card.id}`);
}

function expectNoHorizontalOverflow(container: Element): void {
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

async function longestCard(): Promise<PhraseCard> {
  const card = await catalog.getPhrase("order-holy-basil");
  if (card === undefined) throw new Error("the pack has no order-holy-basil");
  return card;
}

function focusIsInside(): boolean {
  return document.activeElement?.closest('[role="dialog"]') instanceof Element;
}

/** Lets the page draw `count` frames, in which a closed sheet could still take the focus back. */
async function nextFrames(count: number): Promise<void> {
  for (let frame = 0; frame < count; frame += 1) await new Promise(requestAnimationFrame);
}

function boxOf(element: Element): DOMRect {
  return element.getBoundingClientRect();
}

/** A sheet stays inside the screen and scrolls to its end, with targets and text as on the card. */
function expectWholeSheet(sheet: Element): void {
  const { top, bottom } = boxOf(sheet);
  expect(top).toBeGreaterThanOrEqual(0);
  expect(bottom).toBeCloseTo(window.innerHeight, 0);
  expectNoHorizontalOverflow(sheet);
  expectTargets(sheet);
  expectReadable(sheet);
  sheet.scrollTo(0, sheet.scrollHeight);
  const last = [...sheet.querySelectorAll("p, button")].at(-1);
  expect(last && boxOf(last).bottom).toBeLessThanOrEqual(window.innerHeight);
}

function expectTargets(container: Element): void {
  for (const target of container.querySelectorAll("a, button")) {
    const { width, height } = boxOf(target);
    const name = target.getAttribute("aria-label") ?? target.textContent;
    expect(Math.min(width, height), `${name}`).toBeGreaterThanOrEqual(44);
  }
}

function expectNoOverlap(elements: readonly Element[]): void {
  expect(elements.length).toBeGreaterThan(1);
  for (const [index, element] of elements.entries()) {
    const box = boxOf(element);
    for (const other of elements.slice(index + 1)) {
      const next = boxOf(other);
      const apart =
        box.right <= next.left ||
        next.right <= box.left ||
        box.bottom <= next.top ||
        next.bottom <= box.top;
      expect(apart, `${element.outerHTML} and ${other.outerHTML}`).toBe(true);
    }
  }
}

/** WCAG AA for normal text, on the colours the browser paints. */
function expectReadable(container: Element): void {
  const texts = [...container.querySelectorAll("*")].filter((element) =>
    [...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ""),
  );
  expect(texts.length).toBeGreaterThan(1);
  for (const text of texts) {
    const surface = surfacesUnder(text);
    const back = luminance(paint(surface));
    const front = luminance(paint([...surface, getComputedStyle(text).color]));
    const contrast = (Math.max(back, front) + 0.05) / (Math.min(back, front) + 0.05);
    expect(contrast, `${text.textContent}`).toBeGreaterThanOrEqual(4.5);
  }
}

function surfacesUnder(element: Element | null): string[] {
  if (element === null) return [];
  return [...surfacesUnder(element.parentElement), getComputedStyle(element).backgroundColor];
}

function paint(layers: readonly string[]): readonly number[] {
  const context = document.createElement("canvas").getContext("2d");
  if (context === null) throw new Error("no canvas");
  for (const layer of layers) {
    context.fillStyle = layer;
    context.fillRect(0, 0, 1, 1);
  }
  return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3));
}

function luminance(channels: readonly number[]): number {
  const [red = 0, green = 0, blue = 0] = channels.map((channel) => {
    const share = channel / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** Waits until an element and everything in it has finished moving into place. */
async function settle(element: Element): Promise<void> {
  const isMoving = () =>
    (element.closest(starting) ?? element.querySelector(starting)) !== null ||
    element.getAnimations({ subtree: true }).length > 0 ||
    !["none", "0px"].includes(getComputedStyle(element).translate);
  await expect.poll(isMoving, { interval: 4 }).toBe(false);
}

function toneOf(element: HTMLElement): Tone {
  const tone = tones.find((candidate) => candidate === element.dataset["tone"]);
  if (tone === undefined) throw new Error(`unknown tone ${element.dataset["tone"]}`);
  return tone;
}

function rgb(hex: string): string {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16),
  );
  return `rgb(${red}, ${green}, ${blue})`;
}
