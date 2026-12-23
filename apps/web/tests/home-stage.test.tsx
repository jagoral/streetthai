import { createContentCatalog } from "@streetthai/content";
import { useState } from "react";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { loadHomeContent } from "../src/features/home/home-content.ts";
import { HomeStage } from "../src/features/home/home-stage.tsx";
import { StageWords } from "../src/stage/stage-words.tsx";
import {
  centreOf,
  expectNear,
  expectPhase,
  mountPaths,
  phraseCard,
  playTo,
  pointAt,
  slot,
  sound,
  useRidePage,
} from "./ball-ride-harness.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { expectReadable, settle } from "./screen-checks.ts";

const content = await loadHomeContent(createContentCatalog("internal"));

useRidePage();

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(() => {
  document.documentElement.style.removeProperty("font-size");
});

test("Home opens with How much is this, silent, and the words on one line", async () => {
  const { audio } = mountHome();
  await expect.element(phrase("How much is this?")).toBeVisible();
  expect(audio.started).toEqual([]);
  const tops = [...document.querySelectorAll('[data-slot="tone-syllable-text"]')].map(
    (word) => word.getBoundingClientRect().top,
  );
  expect(tops).toHaveLength(5);
  expect(new Set(tops.map(Math.round)).size).toBe(1);
  expect(content.phrases).toHaveLength(15);
});

test("Space plays and stops, and the ball rides the strokes at the large size", async () => {
  const { audio, motion } = mountHome();
  await expect.element(phrase("How much is this?")).toBeVisible();
  const line = firstPhrase().lines.male;
  await userEvent.keyboard(" ");
  await expectPhase("waiting");
  sound({ audio, motion, line });
  await expectPhase("leaving");
  playTo({ audio, motion, line, position: 0.8 });
  await expectPhase("riding");
  expectNear(centreOf(slot("ball")), pointAt(line, 0.8), 2);

  await userEvent.keyboard(" ");
  await expect.element(play("How much is this?")).toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toHaveLength(1);
});

test("Next phrase opens and plays the next free phrase, and goes round after the last", async () => {
  const { audio } = mountHome();
  const next = page.getByRole("button", { name: "Next phrase" });
  for (const { meaning, lines } of [...content.phrases.slice(1), firstPhrase()]) {
    await next.click();
    await expect.element(phrase(meaning)).toBeVisible();
    expect(audio.started.at(-1)).toBe(lines.male.clip?.url);
  }
  expect(audio.started).toHaveLength(content.phrases.length);
});

test("the polite word changes the words without playing, and a click on it keeps Space for Play", async () => {
  const { audio } = mountHome();
  await page.getByRole("button", { name: "kâ" }).click();
  await expect.element(page.getByRole("button", { name: "kâ", pressed: true })).toBeVisible();
  expect(audio.started).toEqual([]);
  await userEvent.keyboard(" ");
  expect(audio.started).toEqual([firstPhrase().lines.female.clip?.url]);
});

test("a clip that cannot load says so beside Play, and Space tries again", async () => {
  const { audio } = mountHome();
  await expect.element(phrase("How much is this?")).toBeVisible();
  await userEvent.keyboard(" ");
  audio.fail(new ClipPlaybackError("clip"));
  await expect
    .element(page.getByRole("alert"))
    .toHaveTextContent("This clip didn't play. Check your connection and try again.");
  await userEvent.keyboard(" ");
  await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
  expect(audio.started).toHaveLength(2);
});

test("a larger browser font breaks a long line where the same layout breaks at the default font", async () => {
  const { syllables, thai } = phraseCard("leave-at-lobby").lines.male;
  const rowsAt = async (fontSize: number) => {
    document.documentElement.style.fontSize = `${fontSize}px`;
    const { unmount } = mountPaths({
      initialPath: "/",
      routes: [
        {
          path: "/",
          component: () => (
            <div style={{ width: "36rem", height: "20rem", display: "flex" }}>
              <StageWords syllables={syllables} thai={thai} largest={72} largestInTwoRows={56} />
            </div>
          ),
        },
      ],
    });
    await expect.poll(() => document.querySelector('[data-slot="stage-row"]')).not.toBeNull();
    const { length } = document.querySelectorAll('[data-slot="stage-row"]');
    unmount();
    return length;
  };
  expect([await rowsAt(16), await rowsAt(24)]).toEqual([2, 2]);
});

test("Home names its two ways on, and reads the line as Thai", async () => {
  mountHome();
  const main = page.getByRole("main");
  await expect.element(main.getByRole("link", { name: "Order street food" })).toBeVisible();
  const links = main.getByRole("link").elements();
  expect(links.map((link) => link.getAttribute("href"))).toEqual(["/food", "/prices"]);
  expect(main.element().querySelector('p[lang="th"]')?.textContent).toBe(
    firstPhrase().lines.male.thai,
  );
});

test.each([
  [1024, 768],
  [1280, 660],
  [1280, 800],
  [1920, 1080],
])("at %ix%i the longest free phrase fits without scrolling", async (width, height) => {
  await page.viewport(width, height);
  const longest = content.phrases.toSorted(
    (a, b) => b.lines.male.syllables.length - a.lines.male.syllables.length,
  );
  mountHome(longest);
  await expect.element(page.getByRole("button", { name: "Next phrase" })).toBeVisible();
  const main = page.getByRole("main").element();
  await settle(main);
  expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
  expectReadable(main, '[data-slot="tone-syllable-text"], h2');
});

interface MountedHome {
  audio: FakeAudioPlayer;
  motion: FakeRideMotion;
}

function mountHome(phrases = content.phrases): MountedHome {
  const audio = new FakeAudioPlayer();
  const motion = new FakeRideMotion();
  const slower = createSlowerStore();
  mountPaths({
    initialPath: "/",
    routes: [
      {
        path: "/",
        component: function Home() {
          const [voice, setVoice] = useState<"male" | "female">("male");
          return (
            <HomeStage
              {...content}
              phrases={phrases}
              audio={audio}
              slower={slower}
              voice={voice}
              onVoiceChange={setVoice}
              motion={motion}
            />
          );
        },
      },
    ],
  });
  return { audio, motion };
}

function firstPhrase() {
  const [first] = content.phrases;
  if (first === undefined) throw new Error("Home has no phrases");
  return first;
}

function phrase(meaning: string) {
  return page.getByRole("heading", { level: 2, name: meaning });
}

function play(meaning: string) {
  return page.getByRole("button", { name: `Play: ${meaning}` });
}
