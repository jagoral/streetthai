import type { PhraseCard } from "@streetthai/content";
import { designTokens, designTokensCss, tones, type Tone } from "@streetthai/ui";
import { useParams } from "@tanstack/react-router";
import { afterEach, beforeAll, expect, test } from "vitest";
import { page } from "vitest/browser";
import { PhraseCardScreen } from "../src/features/phrases/phrase-card-screen.tsx";
import { PhraseList } from "../src/features/phrases/phrase-list.tsx";
import globalCss from "../src/styles.css?inline";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { cardWithClip, fixtureClipUrl, seedPhrases, worstCaseCard } from "./phrase-content.ts";
import { mountRoutes, type MountedRoutes } from "./router-harness.tsx";

const thaiScript = /[฀-๿]/;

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

  await page.getByRole("link", { name: "Phrases" }).click();
  await expect.element(page.getByRole("heading", { level: 1, name: "Phrases" })).toBeVisible();
});

test("the card fills the screen with the meaning, boxless tone syllables and the Tip, and no Thai script", async () => {
  const [card] = seedPhrases();
  if (card === undefined) throw new Error("the seed has no phrase cards");
  mountCard(card, new FakeAudioPlayer());

  await expect.element(page.getByRole("heading", { level: 1, name: card.meaning })).toBeVisible();
  await expect.element(page.getByText(`Tip: ${card.tip}`)).toBeVisible();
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
    const contour = syllable.querySelector("svg");
    if (text === undefined || contour === null) throw new Error("a syllable lacks text or contour");
    const textStyle = getComputedStyle(text);
    expect(textStyle.color).toBe(rgb(designTokens.light.tone[tone]));
    expect(textStyle.fontWeight).toBe("600");
    expect(getComputedStyle(contour).color).toBe(rgb(designTokens.light.tone[tone]));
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

  document.documentElement.style.setProperty("zoom", "2");

  await expect.poll(() => main.scrollHeight).toBeGreaterThan(normalHeight);
  expect(getComputedStyle(main).overflowY).toBe("visible");
  expect(main.scrollHeight).toBe(main.clientHeight);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  await expect.element(page.getByRole("group", { name: "Voice" })).toBeVisible();
});

test("the dock plays the chosen voice's line through the audio adapter and shows [Preview Audio]", async () => {
  const audio = new FakeAudioPlayer();
  mountCard(cardWithClip("male"), audio);

  const play = page.getByRole("button", { name: "Play your line" });
  await expect.element(page.getByRole("button", { name: "Male", pressed: true })).toBeVisible();
  await expect.element(page.getByText("Preview Audio")).toBeVisible();

  await play.click();

  expect(audio.started).toEqual([fixtureClipUrl]);
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  audio.finish();
  await expect.element(play).toHaveAttribute("aria-pressed", "false");

  await play.click();
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Female" }).click();

  await expect.element(page.getByRole("button", { name: "Female", pressed: true })).toBeVisible();
  await expect.element(play).not.toBeInTheDocument();
  await expect.element(page.getByText("Preview Audio")).not.toBeInTheDocument();
  expect(audio.stops).toBeGreaterThanOrEqual(1);
  expect(audio.started).toEqual([fixtureClipUrl, fixtureClipUrl]);
});

test("a clip that cannot play says so next to Play, and the next try clears it", async () => {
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

test("Play is hidden without a clip for the chosen voice, and a studio clip has no [Preview Audio] badge", async () => {
  const audio = new FakeAudioPlayer();
  mountCard(cardWithClip("female", "studio"), audio);

  await expect.element(page.getByRole("group", { name: "Voice" })).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Play your line" }))
    .not.toBeInTheDocument();

  await page.getByRole("button", { name: "Female" }).click();

  await expect.element(page.getByRole("button", { name: "Play your line" })).toBeVisible();
  await expect.element(page.getByText("Preview Audio")).not.toBeInTheDocument();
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

  await page.getByRole("button", { name: "Female" }).click();
  await expect.element(page.getByRole("button", { name: "Female", pressed: true })).toBeVisible();
  expectNoHorizontalOverflow(page.getByRole("main").element());

  await page.getByRole("button", { name: "More" }).click();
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

function mountPhrases(
  phrases: readonly PhraseCard[],
  audio: FakeAudioPlayer,
  initialPath: string,
): MountedRoutes {
  const routes = mountRoutes({
    initialPath,
    routes: [
      { path: "/phrases", component: () => <PhraseList phrases={phrases} /> },
      {
        path: "/phrases/$id",
        component: function PhraseRoute() {
          const { id } = useParams({ strict: false });
          const card = phrases.find((phrase) => phrase.id === id);
          return card === undefined ? null : <PhraseCardScreen card={card} audio={audio} />;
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

async function settle(element: Element): Promise<void> {
  await Promise.all(
    element.getAnimations({ subtree: true }).map((animation) => animation.finished),
  );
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
