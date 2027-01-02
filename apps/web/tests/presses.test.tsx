import { createFoodMemory } from "../src/features/food/food-memory.ts";
import { mapStorage } from "./map-storage.ts";
import { createMeaningsSetting } from "../src/features/phrases/meanings-setting.ts";
import { noPlaces } from "../src/features/topics/places.ts";
import type { Voice } from "@streetthai/content";
import { useParams } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { watchPresses } from "../src/audio/presses.ts";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { putThaiFirst } from "../src/audio/thai-first.ts";
import { AppFrame } from "../src/components/app-shell.tsx";
import { SideRail } from "../src/components/side-rail.tsx";
import { placeItems } from "../src/features/three-places/place-items.tsx";
import { DishDesktop } from "../src/features/food/dish-desktop.tsx";
import { FoodMenu } from "../src/features/food/food-menu.tsx";
import { HomeStage } from "../src/features/home/home-stage.tsx";
import { PhraseVoicesProvider, usePhraseVoices } from "../src/features/phrases/phrase-voices.tsx";
import { PhrasesDesktop } from "../src/features/phrases/phrases-desktop.tsx";
import { PriceDrillStage } from "../src/features/price-drill/price-drill-stage.tsx";
import { StageChoice, StageSlower } from "../src/stage/stage-controls.tsx";
import { useStageKeys } from "../src/stage/stage-keys.ts";
import { createFocusReturn } from "../src/lib/focus-return.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { mountPaths, mountScreen, phraseCard, useRidePage } from "./ball-ride-harness.tsx";
import { packDishes } from "./dish-content.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeClickSounds, clickSoundsSetting } from "./fake-click-sounds.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { homeSource } from "./home-source.ts";
import { toLearn } from "./prices-exit.ts";
import { packPrices } from "./price-content.ts";
import { topicCatalog } from "./topic-library.ts";
import { topicOfCards } from "./topic-page.tsx";
import { unmixed } from "./random-from.ts";
import { noWays } from "./no-ways.ts";

/** Nobody has chosen anything yet. */
const food = createFoodMemory(() => mapStorage());

const cleanups: (() => void)[] = [];

useRidePage([1280, 800]);

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

test("an option thumps under the mouse, Enter and Space", async () => {
  const { sounds } = watch();
  mountScreen(() => <Voices />);
  const male = page.getByRole("button", { name: "Male", exact: true });
  const female = page.getByRole("button", { name: "Female", exact: true });
  await female.click();
  expect(sounds.heard.splice(0)).toEqual(["option"]);
  await female.click();
  expect(sounds.heard, "the voice already chosen").toEqual([]);

  focus(female.element());
  await userEvent.keyboard("{ArrowLeft}");
  await expect.element(male).toHaveFocus();
  expect(sounds.heard, "an arrow only moves the focus").toEqual([]);
  await userEvent.keyboard("{Enter}");
  expect(sounds.heard.splice(0)).toEqual(["option"]);
  await userEvent.keyboard("{ArrowRight} ");
  expect(sounds.heard.splice(0)).toEqual(["option"]);
});

test("a radio card thumps once under the mouse and under an arrow", async () => {
  const { sounds } = watch();
  mountScreen(() => (
    <div role="radiogroup" aria-label="Word">
      {["one", "two"].map((word) => (
        <label key={word} data-option="">
          <input type="radio" name="word" />
          {word}
        </label>
      ))}
    </div>
  ));
  await page.getByText("one").click();
  expect(sounds.heard.splice(0)).toEqual(["option"]);
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(page.getByRole("radio", { name: "two" })).toBeChecked();
  expect(sounds.heard).toEqual(["option"]);
});

test("a practice button sounds under Enter and Space, not under the mouse, a held key or when disabled", async () => {
  const { sounds } = watch();
  mountScreen(() => (
    <>
      <button type="button" data-practice="">
        Next
      </button>
      <button type="button" data-practice="" aria-disabled="true">
        Busy
      </button>
    </>
  ));
  const next = page.getByRole("button", { name: "Next" });
  await next.click();
  expect(sounds.heard).toEqual([]);
  await userEvent.keyboard("{Enter}");
  await userEvent.keyboard(" ");
  expect(sounds.heard.splice(0)).toEqual(["key", "key"]);
  await userEvent.keyboard("{Enter>4/}");
  expect(sounds.heard.splice(0)).toEqual(["key"]);
  focus(page.getByRole("button", { name: "Busy" }).element());
  await userEvent.keyboard("{Enter}");
  expect(sounds.heard).toEqual([]);
});

test("the rail, other buttons, typing and Tab are silent, by mouse and by key", async () => {
  const { sounds } = watch();
  mountScreen(() => (
    <AppFrame rail={<SideRail items={placeItems} current={-1} />}>
      <button type="button">Save</button>
      <input aria-label="Email" />
    </AppFrame>
  ));
  await page.getByRole("button", { name: "Save" }).click();
  await userEvent.keyboard("{Enter} {Tab}me {Enter}");
  await page.getByRole("link", { name: "Phrases" }).click();
  await userEvent.keyboard("{Enter}");
  expect(sounds.heard).toEqual([]);
  expect(sounds.prepared).toBeGreaterThan(0);
});

test("a finger is silent", async () => {
  const { sounds } = watch();
  mountScreen(() => <Voices />);
  const female = page.getByRole("button", { name: "Female", exact: true });
  await expect.element(female).toBeVisible();
  for (const [pointerType, heard] of [
    ["touch", []],
    ["mouse", ["option"]],
  ] as const) {
    female.element().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType }));
    female.element().dispatchEvent(new MouseEvent("click", { detail: 1 }));
    expect(sounds.heard).toEqual(heard);
  }
});

test("a shortcut that the stage leaves alone is silent", async () => {
  const { sounds } = watch();
  const done: string[][] = [];
  let takes = false;
  mountScreen(() => {
    useStageKeys({ " ": () => done.push([...sounds.heard]) }, () => takes);
    return <p>words</p>;
  });
  await expect.element(page.getByText("words")).toBeVisible();
  await userEvent.keyboard(" ");
  expect(sounds.heard).toEqual([]);
  takes = true;
  await userEvent.keyboard(" ");
  expect(sounds.heard).toEqual(["key"]);
  expect(done, "the sound comes before the action").toEqual([["key"]]);
});

test("nothing sounds or loads below 1024px", async () => {
  await page.viewport(1023, 800);
  const { sounds } = watch();
  mountOption();
  await page.getByRole("button", { name: "One" }).click();
  expect(sounds).toMatchObject({ heard: [], prepared: 0 });
});

test("nothing sounds or loads when the setting is off, and turning it on thumps once", async () => {
  await page.viewport(1024, 800);
  const { sounds, setting } = watch();
  mountOption();
  const one = page.getByRole("button", { name: "One" });
  setting.set(false);
  await one.click();
  expect(sounds).toMatchObject({ heard: [], prepared: 0 });
  setting.set(true);
  await expect.poll(() => sounds.heard).toEqual(["option"]);
  await one.click();
  expect(sounds.heard).toEqual(["option", "option"]);
});

test("Slower is quiet over a clip that goes on, and a voice that replaces the clip is not", async () => {
  const { sounds, audio } = watch();
  mountScreen(() => (
    <>
      <StageSlower slower={false} onSlowerChange={() => undefined} />
      <Voices />
    </>
  ));
  const slower = page.getByRole("button", { name: "Slower" });
  await slower.click();
  void audio.play("/clip.mp3");
  await slower.click();
  await page.getByRole("button", { name: "Female", exact: true }).click();
  expect(sounds.heard).toEqual(["option", "quiet option", "option"]);
});

test("turning the sounds on and off again before they load is silent", async () => {
  const { sounds, setting } = watch();
  setting.set(true);
  setting.set(false);
  await settle();
  expect(sounds).toMatchObject({ heard: [], prepared: 1 });
});

const cards = [phraseCard("how-much"), phraseCard("less-sweet"), phraseCard("pay-by-card")];
const [dish, otherDish] = packDishes();
if (dish === undefined || otherDish === undefined) throw new Error("the pack has no dishes");
const dishes = [dish, otherDish];
const prices = packPrices();

interface Screen {
  name: keyof typeof heardShortcuts;
  path: string;
  show: (parts: ScreenParts) => ReactNode;
}

interface ScreenParts {
  audio: FakeAudioPlayer;
  slower: ReturnType<typeof createSlowerStore>;
  memory: ReturnType<typeof createStageMemory>;
  motion: FakeRideMotion;
  voice: Voice;
  onVoiceChange: (voice: Voice) => void;
  /** The last part of the address. */
  id: string | undefined;
}

const screens: readonly Screen[] = [
  {
    name: "Home",
    path: "/",
    show: ({ audio, slower, voice, onVoiceChange, motion }) => (
      <HomeStage
        {...homeSource(topicCatalog)}
        ways={noWays}
        first={undefined}
        focusReturn={createFocusReturn()}
        memory={createStageMemory()}
        {...{ audio, slower, voice, onVoiceChange, motion }}
      />
    ),
  },
  {
    name: "Phrases",
    path: "/phrases/how-much",
    show: ({ voice, onVoiceChange, id, memory, ...stage }) => (
      <PhraseVoicesProvider learner={{ voice, choose: onVoiceChange }} memory={memory}>
        <Phrases id={id} memory={memory} {...stage} />
      </PhraseVoicesProvider>
    ),
  },
  {
    name: "Food",
    path: "/food",
    show: ({ memory }) => <FoodMenu dishes={dishes} food={food} memory={memory} />,
  },
  {
    name: "a dish",
    path: `/food/${dish.slug}`,
    show: ({ id, ...stage }) => (
      <DishDesktop
        food={food}
        dishes={dishes}
        dish={dishes.find(({ slug }) => slug === id) ?? dish}
        {...stage}
      />
    ),
  },
  {
    name: "Prices",
    path: "/prices",
    show: ({ audio, memory, motion }) => (
      <PriceDrillStage
        prices={prices}
        audio={audio}
        memory={memory}
        random={unmixed}
        exit={toLearn}
        motion={motion}
      />
    ),
  },
];

test.each(screens)("on $name Enter sounds on every control that plays Thai", async (screen) => {
  const { sounds } = watch();
  const wrong: string[] = [];
  let playing = 0;
  let visit = await openNew(screen);
  const { length: count } = controls();
  for (let index = 0; index < count; index += 1) {
    const before = controls();
    const control = before[index];
    if (control === undefined) throw new Error(`${screen.name} lost a control`);
    sounds.heard.length = 0;
    const name = control.getAttribute("aria-label") ?? control.textContent;
    const expected = control.matches("[data-option]") ? "option" : "key";
    control.focus();
    if (document.activeElement !== control) throw new Error(`${name} takes no focus`);
    await userEvent.keyboard("{Enter}");
    const hasPlayed = () => visit.audio.started.length > 0;
    await settle(hasPlayed, control.matches("a") ? 4 : 2);
    if (hasPlayed()) playing += 1;
    if (hasPlayed() && sounds.heard.join() !== expected) wrong.push(name);
    if (hasPlayed() || !isUnchanged(before)) {
      visit.unmount();
      visit = await openNew(screen);
    }
  }
  visit.unmount();
  expect(playing > 0, "Food opens dishes, which wait for Play").toBe(screen.name !== "Food");
  expect(wrong).toEqual([]);
});

const heardShortcuts = {
  Home: { " ": ["key"] },
  Phrases: { " ": ["key"], 1: ["option"], 2: ["option"] },
  Food: {},
  "a dish": { " ": ["key"] },
  Prices: { " ": ["key"], 1: ["option"], 2: ["option"] },
};

/** A price takes one answer, so the second one has a visit of its own. */
const keysOfOneVisit = [
  ["ArrowDown", "ArrowUp", "1"],
  ["2", " ", "Escape"],
];

test.each(screens)(
  "on $name each shortcut has its sound, and moving around has none",
  async (screen) => {
    const { sounds } = watch();
    const heard: [string, string[]][] = [];
    for (const keys of keysOfOneVisit) {
      const { unmount } = mountOne(screen);
      await expect.poll(() => controls().length).toBeGreaterThan(0);
      if (screen.path === "/food") controls()[0]?.focus();
      sounds.heard.length = 0;
      for (const key of keys) {
        await userEvent.keyboard(`{${key}}`);
        await new Promise(requestAnimationFrame);
        if (sounds.heard.length > 0) heard.push([key, sounds.heard.splice(0)]);
      }
      await settle();
      expect(sounds.heard, "a sound that came late").toEqual([]);
      unmount();
    }
    expect(Object.fromEntries(heard)).toEqual(heardShortcuts[screen.name]);
  },
);

test("a run of prices by keys thumps on each answer and sounds on each Next, the last one and Try again too", async () => {
  const { sounds } = watch();
  const drill = screens.find(({ name }) => name === "Prices");
  if (drill === undefined) throw new Error("no Prices");
  mountOne(drill);
  await expect.element(page.getByRole("button", { name: /baht$/ }).first()).toBeVisible();
  const done = page.getByRole("button", { name: /^(Go|Try \d+) again/ });
  const next = page.getByRole("button", { name: /^Next/ });
  let answers = 0;
  while (done.query() === null) {
    await userEvent.keyboard("1");
    await expect.element(next).toBeVisible();
    await userEvent.keyboard("{Enter}");
    answers += 1;
    await expect.element(next).not.toBeInTheDocument();
    expect(sounds.heard.splice(0)).toEqual(["option", "key"]);
  }
  expect(answers).toBeGreaterThan(1);
  focus(done.element());
  await userEvent.keyboard("{Enter}");
  expect(sounds.heard).toEqual(["key"]);
});

test("after a click on line 2, Space replays it instead of trading the lines again", async () => {
  const { sounds } = watch();
  const phrases = screens.find(({ name }) => name === "Phrases");
  if (phrases === undefined) throw new Error("no Phrases");
  const { audio } = mountOne(phrases);
  await expect.poll(() => document.querySelector('[aria-keyshortcuts="2"]')).not.toBeNull();
  await page.elementLocator(controlOf("2")).click();
  await settle();
  const traded = controlOf("2").ariaLabel;
  audio.finish();
  await settle();
  await userEvent.keyboard(" ");
  await settle();
  expect(controlOf("2").ariaLabel).toBe(traded);
  expect(audio.started).toHaveLength(2);
  expect(sounds.heard).toEqual(["option", "key"]);
});

function controlOf(key: string): Element {
  const control = document.querySelector(`[aria-keyshortcuts="${key}"]`);
  if (control === null) throw new Error(`no control for ${key}`);
  return control;
}

function Phrases({ id, ...stage }: Omit<ScreenParts, "voice" | "onVoiceChange">) {
  return (
    <PhrasesDesktop
      meanings={createMeaningsSetting(() => window.localStorage)}
      topic={topicOfCards(cards)}
      places={noPlaces}
      card={cards.find((card) => card.id === id) ?? phraseCard("how-much")}
      access={{ hasPaidAccess: false, passEndedAt: null }}
      voices={usePhraseVoices()}
      focusReturn={createFocusReturn()}
      {...stage}
    />
  );
}

function mountOne({ path, show }: Screen) {
  const parts = {
    audio: new FakeAudioPlayer(),
    slower: createSlowerStore(),
    memory: createStageMemory(),
    motion: new FakeRideMotion(),
  };
  const shown = screens.map((screen) => ({
    path: screen.path.replace(/^\/(phrases|food)\/.+$/, "/$1/$id"),
    component: function Shown() {
      const { id } = useParams({ strict: false });
      const [voice, onVoiceChange] = useState<Voice>("male");
      return (screen.path === path ? show : screen.show)({ ...parts, voice, onVoiceChange, id });
    },
  }));
  const { unmount } = mountPaths({
    initialPath: path,
    routes: [...shown, { path: "/plans", component: () => <p>the offer</p> }],
  });
  return { audio: parts.audio, unmount };
}

function controls(): HTMLElement[] {
  return [
    ...document.querySelectorAll<HTMLElement>("main :is(a, button):not([aria-disabled=true])"),
  ];
}

function watch() {
  const heard = new FakeClickSounds();
  const setting = clickSoundsSetting();
  const { audio, clickSounds } = putThaiFirst(new FakeAudioPlayer(), heard);
  cleanups.push(watchPresses(window, { sounds: clickSounds, setting }));
  return { sounds: heard, setting, audio };
}

function mountOption(): void {
  mountScreen(() => (
    <button type="button" data-option="">
      One
    </button>
  ));
}

function Voices() {
  const [voice, setVoice] = useState<Voice>("male");
  return <StageChoice label="Voice" options={voiceOptions} chosen={voice} onChoose={setVoice} />;
}

function focus(element: Element): void {
  if (element instanceof HTMLElement) element.focus();
}

/** Opens a screen as nobody has touched it, and waits for its controls. */
async function openNew(screen: Screen) {
  const visit = mountOne(screen);
  await expect.poll(() => controls().length).toBeGreaterThan(0);
  return visit;
}

/** Whether a press has left the same controls on the page, with nothing over them. */
function isUnchanged(before: readonly HTMLElement[]): boolean {
  const now = controls();
  const isSame = now.length === before.length && now.every((one, index) => one === before[index]);
  return isSame && document.querySelector('[role="dialog"]') === null;
}

/** Lets a screen that has just opened start its clip, for as long as nothing `hasPlayed`. */
async function settle(hasPlayed = () => false, frames = 4): Promise<void> {
  for (let frame = 0; frame < frames && !hasPlayed(); frame += 1) {
    await new Promise(requestAnimationFrame);
  }
}

const voiceOptions = [
  { value: "male", text: "Male" },
  { value: "female", text: "Female" },
] as const;
