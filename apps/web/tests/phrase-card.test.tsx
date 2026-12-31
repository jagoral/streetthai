import { type TopicPhrase } from "@streetthai/content";
import { allPhrases } from "./all-phrases.ts";
import { designTokens, designTokensCss, tones, type Tone } from "@streetthai/ui";
import { useParams } from "@tanstack/react-router";
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import globalCss from "../src/styles.css?inline";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { asTitle } from "../src/lib/as-title.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { PhraseCardPage } from "./phrase-card-page.tsx";
import { cardWithClip, fixtureClipUrl, seedPhrases, worstCaseCard } from "./phrase-content.ts";
import { phraseCard } from "./ball-ride-harness.tsx";
import { mountRoutes, type MountedRoutes } from "./router-harness.tsx";
import {
  boxOf,
  choosePoliteWord,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  expectReadable,
  expectTargets,
  focusIsInside,
  rgb,
  settle,
  loadFonts,
} from "./screen-checks.ts";
import { TopicPage } from "./topic-page.tsx";
import { resetZoom, zoomText } from "./zoom-text.ts";
import { touch } from "./touch.ts";

const thaiScript = /[฀-๿]/;

const mounted: MountedRoutes[] = [];

beforeAll(async () => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
  await loadFonts();
});

beforeEach(async () => {
  await page.viewport(414, 896);
});

afterEach(async () => {
  for (const routes of mounted.splice(0)) {
    routes.unmount();
  }
  await resetZoom();
  document.documentElement.classList.remove("dark");
});

test("a Topic lists its Phrase Cards and each row opens /phrases/$id", async () => {
  const phrases = seedPhrases();
  const { router } = mountPhrases(phrases, new FakeAudioPlayer(), "/topics/first-days");

  const rows = page.getByRole("list").getByRole("link");
  await expect.element(rows.first()).toBeVisible();
  expect(rows.elements().map((row) => row.getAttribute("href"))).toEqual(
    phrases.map(({ id }) => `/phrases/${id}`),
  );
  expect(document.body.textContent).not.toMatch(thaiScript);

  const [, second] = phrases;
  if (second === undefined) throw new Error("the seed has fewer than two phrases");
  await page.getByRole("link", { name: `Open: ${second.meaning}` }).click();

  await expect
    .element(page.getByRole("heading", { level: 1, name: asTitle(second.meaning) }))
    .toBeVisible();
  expect(router.state.location.pathname).toBe(`/phrases/${second.id}`);

  await page.getByRole("link", { name: "Back to First days" }).click();
  await expect.element(page.getByRole("heading", { level: 1, name: "First days" })).toBeVisible();
});

test("the card fills the screen with the meaning and boxless tone syllables, and no Thai script or Tip", async () => {
  const [card] = seedPhrases();
  if (card === undefined) throw new Error("the seed has no phrase cards");
  mountCard(card, new FakeAudioPlayer());

  await expect
    .element(page.getByRole("heading", { level: 1, name: asTitle(card.meaning) }))
    .toBeVisible();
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

test("the call for help says under its title that it is only for real danger", async () => {
  const [card] = seedPhrases();
  if (card === undefined) throw new Error("the seed has no phrase cards");
  await page.viewport(360, 640);
  mountCard({ ...card, id: "help-me" }, new FakeAudioPlayer());
  const warning = page.getByText("Only for real danger");
  await expect.element(warning).toBeVisible();
  const title = page.getByRole("heading", { level: 1 }).element();
  const strokes = page.getByRole("main").element().querySelector('[data-slot="tone-syllables"]');
  if (strokes === null) throw new Error("the card has no phrase");
  expect(boxOf(warning.element()).top).toBeGreaterThanOrEqual(boxOf(title).bottom);
  expect(boxOf(warning.element()).bottom).toBeLessThanOrEqual(boxOf(strokes).top);
});

test("the moment of a phrase stands between its title and its words, and makes room for a large reply", async () => {
  const card = phraseCard("pay-together");
  const cue = "The driver asks where to turn.";
  mountCard({ ...card, cue }, new FakeAudioPlayer());
  const moment = page.getByText(cue);
  await expect.element(moment).toBeVisible();
  const title = page.getByRole("heading", { level: 1 });
  const strokes = document.querySelector('[data-slot="card-strokes"]');
  if (strokes === null) throw new Error("the card has no strokes");
  expect(boxOf(moment.element()).top).toBeGreaterThanOrEqual(boxOf(title.element()).bottom);
  expect(boxOf(moment.element()).bottom).toBeLessThanOrEqual(boxOf(strokes).top);

  await page.getByRole("button", { name: /^They may say/ }).click();
  await expect.element(moment).not.toBeInTheDocument();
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

test("the card loads the learner's clip before the first tap", async () => {
  const audio = new FakeAudioPlayer();
  mountCard(cardWithClip("male"), audio);

  await expect.poll(() => audio.loaded).toContain(fixtureClipUrl);
  expect(audio.started).toEqual([]);
});

test("the player plays the learner's line, and a preview clip is labelled on the card", async () => {
  const audio = new FakeAudioPlayer();
  mountCard(cardWithClip("male"), audio);
  const play = page.getByRole("button", { name: "Play your line" });
  await expect.element(page.getByRole("main").getByText("AI voice")).toBeVisible();

  await play.click();

  expect(audio.started).toEqual([fixtureClipUrl]);
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  audio.finish();
  await expect.element(play).toHaveAttribute("aria-pressed", "false");
});

test("Slower plays the line slowly at once, stays on until tapped again, and fills instead of drawing an outline", async () => {
  const audio = new FakeAudioPlayer();
  mountCard(cardWithClip("male"), audio);
  const play = page.getByRole("button", { name: "Play your line" });
  const slower = page.getByRole("button", { name: "Slower" });
  await expect.element(slower).toHaveAttribute("aria-pressed", "false");
  await expect.element(page.getByText("Slower", { exact: true })).toBeVisible();

  await slower.click();

  await expect.element(slower).toHaveAttribute("aria-pressed", "true");
  await expect.element(page.getByText("Slower", { exact: true })).toBeVisible();
  await settle(slower.element());
  const style = getComputedStyle(slower.element());
  expect(style.backgroundColor).toBe(rgb(designTokens.light.color.primary));
  expect(style.color).toBe(rgb(designTokens.light.color.primaryForeground));
  expect(style.borderTopWidth).toBe("0px");
  expect(audio.started).toEqual([fixtureClipUrl]);
  expect(audio.speed).toBe(0.75);
  audio.finish();
  await expect.element(play).toHaveAttribute("aria-pressed", "false");

  for (let times = 0; times < 2; times += 1) {
    await play.click();
    expect(audio.speed).toBe(0.75);
    audio.finish();
    await expect.element(play).toHaveAttribute("aria-pressed", "false");
    await expect.element(slower).toHaveAttribute("aria-pressed", "true");
  }

  await slower.click();
  await expect.element(slower).toHaveAttribute("aria-pressed", "false");
  await expect.element(play).toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toHaveLength(3);
  await play.click();
  expect(audio.speed).toBe(1);
});

test("Slower only changes the speed while a line sounds, also when it is another line", async () => {
  const audio = new FakeAudioPlayer();
  mountCard(cardWithClip("male"), audio);
  const slower = page.getByRole("button", { name: "Slower" });
  await page.getByRole("button", { name: "Play your line" }).click();
  await slower.click();
  await expect.poll(() => audio.speed).toBe(0.75);
  await slower.click();
  await expect.poll(() => audio.speed).toBe(1);
  expect(audio.started).toHaveLength(1);
  audio.finish();

  void audio.play("another-line.mp3");
  audio.setClipTime({ position: 0.1, length: 1 });
  await slower.click();
  await expect.element(slower).toHaveAttribute("aria-pressed", "true");
  expect(audio.started.slice(1)).toEqual(["another-line.mp3"]);
});

test("Slower stays on in the next card, and off once it is tapped off there", async () => {
  const audio = new FakeAudioPlayer();
  const [first, second] = await allPhrases(frozenCatalog);
  if (first === undefined || second === undefined) throw new Error("the pack has too few phrases");
  mountPhrases([first, second], audio, `/phrases/${first.id}`);
  const slower = page.getByRole("button", { name: "Slower" });
  const play = page.getByRole("button", { name: "Play your line" });
  await slower.click();

  await openCard(second);
  await expect.element(slower).toHaveAttribute("aria-pressed", "true");
  await play.click();
  expect(audio.started.at(-1)).toBe(second.lines.male.clip?.url);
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
  await choosePoliteWord("female");
  await userEvent.keyboard("{Escape}");

  await expect.element(page.getByRole("button", { name: "Play your line" })).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Slower" })).toBeVisible();
  await expect.element(page.getByText("AI voice")).not.toBeInTheDocument();
});

test("More holds Show to a local, the polite word and the Tip, and nothing for a missing feature", async () => {
  const card = cardWithClip("male");
  mountCard(card, new FakeAudioPlayer());
  await page.getByRole("button", { name: "More" }).click();
  const sheet = page.getByRole("dialog", { name: "More" });

  await expect.element(sheet.getByText(card.tip)).toBeVisible();
  const controls = sheet.getByRole("button").elements();
  expect(
    controls.map((control) => control.getAttribute("aria-label") ?? control.textContent),
  ).toEqual(["Close", "Show to a local", "Polite word kráp"]);
});

test("a Thai word in the Tip does not break at its hyphen", async () => {
  mountCard({ ...cardWithClip("male"), tip: "Say pîi-chaai." }, new FakeAudioPlayer());
  await page.getByRole("button", { name: "More" }).click();
  await expect.element(page.getByText("Say pîi-\u2060chaai.")).toBeVisible();
});

test("the voice chosen in More is the one the card shows and plays", async () => {
  const audio = new FakeAudioPlayer();
  const card = await longestCard();
  mountCard(card, audio);
  await page.getByRole("button", { name: "Slower" }).click();
  audio.finish();
  audio.started.length = 0;
  await page.getByRole("button", { name: "More" }).click();
  await choosePoliteWord("female");
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  expect(audio.started).toEqual([card.lines.female.clip?.url]);
  audio.finish();

  await page.getByRole("button", { name: "Play your line" }).click();

  expect(audio.started).toEqual([card.lines.female.clip?.url, card.lines.female.clip?.url]);
  expect(audio.speed).toBe(0.75);
  expect(document.querySelectorAll("main [data-tone]")).toHaveLength(
    card.lines.female.syllables.length,
  );
});

test("focus moves into More, Escape and Close give it back, and so does Show to a local", async () => {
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
  await sheet.getByRole("button", { name: /Show to a local/ }).click();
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
    await page.getByRole("button", { name: "Slower" }).click();
    audio.fail(new ClipPlaybackError("offline"));
    await expect.element(page.getByRole("alert")).toBeVisible();
    const main = page.getByRole("main").element();
    await settle(main);

    expectNoHorizontalOverflow(main);
    expectTargets(main);
    expectReadable(main);
    expectNoOverlap([...main.querySelectorAll('section button, [data-slot="key-caption"]')]);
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

    await sheet.getByRole("button", { name: /Show to a local/ }).click();
    await expect.element(sheet).not.toBeInTheDocument();
    const full = page.getByRole("dialog").element();
    await settle(full);
    expectWholeSheet(full);
  });
});

test("Show to a local fills the screen with the Thai of the chosen voice and plays that line", async () => {
  const audio = new FakeAudioPlayer();
  const card = cardWithClip("male");
  mountCard(card, audio);

  await page.getByRole("button", { name: "More" }).click();
  const sheet = page.getByRole("dialog", { name: "More" });
  await expect.element(sheet).toBeVisible();
  expect(sheet.element().textContent).not.toMatch(thaiScript);
  await sheet.getByRole("button", { name: "Show to a local" }).click();

  const full = page.getByRole("dialog", { name: asTitle(card.meaning) });
  await expect.element(full).toBeVisible();
  await expect.element(sheet).not.toBeInTheDocument();
  await settle(full.element());
  const { top, left, width, height } = boxOf(full.element());
  expect([top, left, width, height]).toEqual([0, 0, window.innerWidth, window.innerHeight]);
  const thai = full.element().querySelector('[lang="th"]');
  if (thai === null) throw new Error("the screen has no Thai");
  expect(thai.textContent).toBe(card.lines.male.thai);
  expect(Number.parseFloat(getComputedStyle(thai).fontSize)).toBeGreaterThanOrEqual(48);

  await full.getByRole("button", { name: "Play it out loud AI voice" }).click();
  expect(audio.started).toEqual([fixtureClipUrl]);
  await expect.element(full.getByRole("button", { name: "Stop AI voice" })).toBeVisible();
});

test("a finger pulls the More sheet down, and letting go closes it", async () => {
  mountCard(cardWithClip("male"), new FakeAudioPlayer());
  await page.getByRole("button", { name: "More" }).click();
  const sheet = page.getByRole("dialog", { name: "More" });
  await expect.element(sheet).toBeVisible();
  await settle(sheet.element());
  const { left, top, height } = boxOf(sheet.element());
  const finger = { x: left + 60, y: top + 14 };

  await touch("touchStart", [finger]);
  for (const share of [0.2, 0.5, 0.8]) {
    await touch("touchMove", [{ x: finger.x, y: finger.y + height * share }]);
  }
  expect(boxOf(sheet.element()).top).toBeGreaterThan(top + height * 0.3);
  await touch("touchEnd", []);

  await expect.element(sheet).not.toBeInTheDocument();
});

test.each(["light", "dark"])(
  "at 360px in %s long Thai strings with stacked tone marks are readable and do not overflow",
  async (theme) => {
    await page.viewport(360, 740);
    document.documentElement.classList.toggle("dark", theme === "dark");
    const card = worstCaseCard();
    mountCard(card, new FakeAudioPlayer());

    await expect.element(page.getByRole("heading", { level: 1 })).toBeVisible();
    expectNoHorizontalOverflow(page.getByRole("main").element());

    await page.getByRole("button", { name: "More" }).click();
    await choosePoliteWord("female");
    const words = page.getByRole("dialog", { name: "Polite word" });
    await settle(words.element());
    expectNoHorizontalOverflow(words.element());
    expectReadable(words.element(), '[data-slot="tone-syllables"] *');
    expectNoHorizontalOverflow(document.querySelector("main") ?? document.body);
    await userEvent.keyboard("{Escape}");
    await expect.element(words).not.toBeInTheDocument();
    await page.getByRole("button", { name: "More" }).click();
    const sheet = page.getByRole("dialog", { name: "More" });
    await settle(sheet.element());
    expectNoHorizontalOverflow(sheet.element());

    await sheet.getByRole("button", { name: "Show to a local" }).click();
    const full = page.getByRole("dialog", { name: asTitle(card.meaning) });
    await expect.element(full).toBeVisible();
    expect(full.element().querySelector('[lang="th"]')?.textContent).toBe(card.lines.female.thai);
    await settle(full.element());
    expectNoHorizontalOverflow(full.element());
    expectReadable(full.element());
  },
);

async function openCard(card: TopicPhrase): Promise<void> {
  await page.getByRole("link", { name: "Back to First days" }).click();
  await page.getByRole("button", { name: `Play: ${card.meaning}` }).click();
  await page.getByRole("link", { name: `Open: ${card.meaning}` }).click();
  await expect
    .element(page.getByRole("heading", { level: 1, name: asTitle(card.meaning) }))
    .toBeVisible();
}

function mountPhrases(
  phrases: readonly TopicPhrase[],
  audio: FakeAudioPlayer,
  initialPath: string,
): MountedRoutes {
  const slower = createSlowerStore();
  const routes = mountRoutes({
    initialPath,
    routes: [
      {
        path: "/topics/$id",
        component: () => <TopicPage phrases={phrases} audio={audio} />,
      },
      {
        path: "/phrases/$id",
        component: function PhraseRoute() {
          const { id } = useParams({ strict: false });
          const card = phrases.find((phrase) => phrase.id === id);
          return card === undefined ? null : (
            <PhraseCardPage card={card} audio={audio} slower={slower} />
          );
        },
      },
    ],
  });
  mounted.push(routes);
  return routes;
}

function mountCard(card: TopicPhrase, audio: FakeAudioPlayer): MountedRoutes {
  return mountPhrases([card], audio, `/phrases/${card.id}`);
}

async function longestCard(): Promise<TopicPhrase> {
  const card = await frozenCatalog.getPhrase("order-holy-basil");
  if (card === undefined) throw new Error("the pack has no order-holy-basil");
  return card;
}

/** Lets the page draw `count` frames, in which a closed sheet could still take the focus back. */
async function nextFrames(count: number): Promise<void> {
  for (let frame = 0; frame < count; frame += 1) await new Promise(requestAnimationFrame);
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

function toneOf(element: HTMLElement): Tone {
  const tone = tones.find((candidate) => candidate === element.dataset["tone"]);
  if (tone === undefined) throw new Error(`unknown tone ${element.dataset["tone"]}`);
  return tone;
}
