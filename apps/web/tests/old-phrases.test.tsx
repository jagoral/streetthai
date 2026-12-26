import { createContentCatalog, type ContentCatalog, type TopicSummary } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { HomeScreen } from "../src/features/home/home-screen.tsx";
import { HomeStage } from "../src/features/home/home-stage.tsx";
import type { OldPhrasesSource } from "../src/features/home/old-phrases.tsx";
import { createSoundsMark } from "../src/features/sounds/sounds-mark.ts";
import { createMetDaysStore } from "../src/features/old-lines/met-days.ts";
import { asTitle } from "../src/lib/as-title.ts";
import { createFocusReturn } from "../src/lib/focus-return.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { mountPaths, phraseCard, useRidePage } from "./ball-ride-harness.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { courseUpTo, homeSource } from "./home-source.ts";
import { boxOf, expectNoHorizontalOverflow, expectTargets } from "./screen-checks.ts";

const library = createContentCatalog("user-testing", committedLibrary);

useRidePage([390, 844]);

const opened = courseUpTo(frozenCatalog, "check-bill").slice(0, 4);
const [first = "", second = "", third = ""] = opened;
const today = new Date(2026, 0, 6, 9);

test("a phone shows three phrases from yesterday, and one that was heard counts as met today", async () => {
  const { audio, metDays, places } = mountHome("phone");
  await expect.element(page.getByRole("heading", { name: "From yesterday" })).toBeVisible();
  expect(rows()).toHaveLength(3);
  expect(sounds()).toHaveLength(0);
  const place = places.read();

  await hear(audio, first);
  await expect.poll(() => metDays.read().get(first)).toEqual({ days: 2, last: "2026-01-06" });
  expect(sounds()).toHaveLength(1);
  expect(rows()).toHaveLength(3);
  expect(places.read()).toBe(place);
});

test.each([
  [360, 640, 1],
  [390, 740, 2],
  [390, 844, 3],
] as const)(
  "at %i x %i there is room for %i, and the way on stays on the screen",
  async (width, height, count) => {
    await page.viewport(width, height);
    mountHome("phone");
    await expect.poll(rows).toHaveLength(count);
    const button = page.getByRole("link", { name: /^Continue: / });
    expect(boxOf(button.element()).bottom).toBeLessThan(height - 80);
    expectNoHorizontalOverflow(page.getByRole("main").element());
    expectTargets(page.getByRole("main").element());
  },
);

const everyFree = frozenCatalog.phrases
  .filter(({ access }) => access === "free")
  .map(({ id }) => id);

test.each(
  [
    { state: "on the way", met: opened },
    { state: "with every free phrase done", met: everyFree },
    { state: "between two Topics", met: firstTopicIds() },
  ].flatMap((home) =>
    [
      [360, 620],
      [360, 640],
      [390, 720],
      [390, 780],
      [390, 844],
    ].map(([width = 0, height = 0]) => ({ ...home, width, height })),
  ),
)("$state, Home fits $width x $height without scrolling", async ({ met, width, height }) => {
  await page.viewport(width, height);
  mountHome("phone", { met });
  await expect
    .element(page.getByRole("link", { name: /^(Continue|Start|Repeat): / }))
    .toBeVisible();
  expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(height);
});

test.each(
  library.topics
    .filter(({ access }) => access === "free")
    .flatMap(({ id, title }, index, free) =>
      [
        [360, 640],
        [360, 740],
        [390, 720],
        [390, 780],
        [390, 844],
        [414, 896],
      ].map(([width = 0, height = 0]) => ({
        id,
        title,
        width,
        height,
        met: free.slice(0, index + 1).flatMap(idsOf),
      })),
    ),
)(
  "once $title is finished, the old phrases fit $width x $height",
  async ({ met, width, height }) => {
    await page.viewport(width, height);
    const without = mountHome("phone", { met, content: library, hasOldPhrases: false });
    await expect.element(wayOn()).toBeVisible();
    const before = document.documentElement.scrollHeight;
    without.unmount();
    mountHome("phone", { met, content: library });
    await expect.element(wayOn()).toBeVisible();
    expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(Math.max(height, before));
    expect(rows().length).toBeGreaterThanOrEqual(height >= 844 ? 1 : 0);
  },
);

test("a very low phone keeps Home as it is", async () => {
  await page.viewport(360, 568);
  mountHome("phone");
  await expect.element(page.getByRole("link", { name: /^Continue: / })).toBeVisible();
  expect(rows()).toHaveLength(0);
});

test("where one fits, One more brings the next in its place, until all three were heard", async () => {
  await page.viewport(360, 640);
  const { audio } = mountHome("phone");
  const more = page.getByRole("button", { name: "One more" });
  await expect.poll(rows).toHaveLength(1);
  await expect.element(more).not.toBeInTheDocument();
  await expect.element(page.getByText("1 of 3")).toBeVisible();
  for (const id of [first, second]) {
    await hear(audio, id);
    expect(sounds()).toHaveLength(1);
    await more.click();
    await expect.poll(sounds).toHaveLength(0);
    expect(rows()).toHaveLength(1);
    expect(document.activeElement).toBe(rows()[0]);
    expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(640);
  }
  await expect.element(page.getByText("3 of 3")).toBeVisible();
  await hear(audio, third);
  expect(rows()).toHaveLength(1);
  await expect.element(more).not.toBeInTheDocument();
});

test("on a laptop the answer waits until the old phrases are gone, and then has its row back", async () => {
  await page.viewport(1280, 720);
  const { audio } = mountHome("stage", {
    met: courseUpTo(library, "whats-your-name"),
    content: library,
  });
  const answer = page.getByRole("button", { name: /^They may say: / });
  await expect.poll(rows).toHaveLength(3);
  const main = page.getByRole("main").element();
  expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
  await page.getByRole("button", { name: /^Play: / }).click();
  await soundThenEnd(audio);
  await expect.element(answer).not.toBeInTheDocument();
  for (const key of ["1", "2", "3"]) {
    await userEvent.keyboard(key);
    await soundThenEnd(audio);
    await expect.poll(sounds).toHaveLength(Number(key));
  }
  await page.getByRole("button", { name: "Next phrase" }).click();
  await expect.poll(rows).toHaveLength(0);
  await expect.poll(() => audio.started).toHaveLength(5);
  await soundThenEnd(audio);
  await expect.element(answer).toBeVisible();
});

test("on a laptop the keys 1 to 3 play them, and once all were heard they go with Next phrase", async () => {
  await page.viewport(1280, 800);
  const { audio } = mountHome("stage");
  await expect.poll(rows).toHaveLength(3);
  for (const [index, id] of [first, second, third].entries()) {
    await userEvent.keyboard(String(index + 1));
    await expect.poll(() => audio.started.at(-1)).toBe(clipOf(id));
    await soundThenEnd(audio);
    await expect.poll(sounds).toHaveLength(index + 1);
  }
  expect(rows()).toHaveLength(3);
  await page.getByRole("button", { name: "Next phrase" }).click();
  await expect.poll(rows).toHaveLength(0);
  await expect.element(page.getByText(/^Each line shows how your voice moves/)).toBeVisible();
});

test("on a laptop they stay with Next phrase until all were heard", async () => {
  await page.viewport(1280, 800);
  const { audio } = mountHome("stage");
  await expect.poll(rows).toHaveLength(3);
  await hear(audio, first);
  await page.getByRole("button", { name: "Next phrase" }).click();
  await expect.poll(() => audio.started).toHaveLength(2);
  expect(rows()).toHaveLength(3);
});

function firstTopicIds(): string[] {
  return frozenCatalog.topics.slice(0, 1).flatMap(idsOf);
}

function idsOf({ scenes }: Pick<TopicSummary, "scenes">): string[] {
  return scenes.flatMap(({ phrases }) => phrases.map(({ id }) => id));
}

function wayOn() {
  return page.getByRole("link", { name: /^(Continue|Start|Repeat): / });
}

interface HomeSetup {
  met?: readonly string[];
  content?: ContentCatalog;
  hasOldPhrases?: boolean;
}

function mountHome(
  look: "phone" | "stage",
  { met = opened, content = frozenCatalog, hasOldPhrases = true }: HomeSetup = {},
) {
  const source = homeSource(content, met);
  const audio = new FakeAudioPlayer();
  const kept = new Map<string, string>();
  const storage = () => ({
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  });
  const before = createMetDaysStore(storage, { now: () => new Date(2026, 0, 5, 9) });
  for (const id of met) before.meet(id);
  const metDays = createMetDaysStore(storage, { now: () => today });
  const oldPhrases: OldPhrasesSource = {
    content: source.content,
    places: source.places,
    metDays,
    audio,
    clock: source.clock,
  };
  const shared = {
    ...source,
    voice: "male",
    memory: createStageMemory(),
    focusReturn: createFocusReturn(),
    ...(hasOldPhrases && { oldPhrases }),
  } as const;
  const screen =
    look === "phone" ? (
      <HomeScreen {...shared} soundsMark={createSoundsMark(storage)} />
    ) : (
      <HomeStage
        {...shared}
        first={undefined}
        audio={audio}
        slower={createSlowerStore()}
        onVoiceChange={() => {}}
      />
    );
  const { unmount } = mountPaths({
    initialPath: "/",
    routes: [
      { path: "/", component: () => screen },
      { path: "/phrases/$id", component: () => null },
      { path: "/sounds", component: () => null },
    ],
  });
  return { audio, metDays, places: source.places, unmount };
}

async function hear(audio: FakeAudioPlayer, id: string) {
  await page
    .getByRole("button", { name: `Play again: ${asTitle(phraseCard(id).meaning)}` })
    .click();
  await expect.poll(() => audio.started.at(-1)).toBe(clipOf(id));
  await soundThenEnd(audio);
}

/** Lets the clip sound for two frames, so that it counts as heard, and ends it. */
async function soundThenEnd(audio: FakeAudioPlayer) {
  audio.setClipTime({ position: 0.4, length: 1 });
  await new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });
  audio.finish();
}

function clipOf(id: string) {
  return phraseCard(id).lines.male.clip?.url;
}

function rows(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[data-slot="old-phrases"] li > button')];
}

function sounds(): Element[] {
  return [...document.querySelectorAll('[data-slot="old-phrase-sound"]')];
}
