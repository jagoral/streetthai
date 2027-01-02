import { StrictMode } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { WordPair } from "../src/features/daily-talk/word-pair.tsx";
import {
  expectStill,
  mountTalk,
  pass,
  talkLine,
  talkWorld,
  useTalkPage,
  type TalkWorld,
} from "./talk-harness.tsx";

useTalkPage();

const shrimp = talkLine("order-khao-pad-shrimp").spoken;
const chicken = talkLine("order-khao-pad-chicken").spoken;
const theirs = page.getByRole("button", { name: "She brought: gûng, shrimp, falling tone" });
const own = page.getByRole("button", { name: "You ordered: gài, chicken, low tone" });

function openPair(world: TalkWorld = talkWorld()) {
  const heard: string[] = [];
  mountTalk(world, (voice) => (
    <WordPair
      theirs={{ label: "She brought", line: shrimp }}
      own={{ label: "You ordered", line: chicken }}
      voice={voice}
      onHeard={() => heard.push("both")}
    />
  ));
  return { world, heard };
}

const dishSyllable = 2;

function dishOf({ clip }: typeof shrimp) {
  const [from, to] = [clip?.timing?.starts[dishSyllable], clip?.timing?.ends[dishSyllable]];
  if (from === undefined || to === undefined) throw new Error("the clip has no timing");
  return { from, to };
}

function lengthOf(line: typeof shrimp): number {
  const { from, to } = dishOf(line);
  return (to - from) * 1000;
}

const pauseBetweenParts = 350;

test("the two words that differ sound once, one after the other", async () => {
  const { world, heard } = openPair();
  await expect.element(theirs).toHaveAttribute("data-sounds");
  expect(world.audio.parts).toEqual([dishOf(shrimp)]);

  pass(world, lengthOf(shrimp) + pauseBetweenParts - 20);
  expect(world.audio.parts).toHaveLength(1);
  pass(world, 40);
  await expect.element(own).toHaveAttribute("data-sounds");
  await expect.element(theirs).not.toHaveAttribute("data-sounds");
  expect(world.audio.parts).toEqual([dishOf(shrimp), dishOf(chicken)]);
  expect(heard).toEqual([]);

  pass(world, lengthOf(chicken) + 20);
  await expect.element(own).not.toHaveAttribute("data-sounds");
  expect(heard).toEqual(["both"]);
});

test("each word sounds again by a tap and by a key, and the talk hears nothing of it", async () => {
  const { world, heard } = openPair();
  pass(world, 3000);
  expect(heard).toEqual(["both"]);

  await own.click();
  await expect.element(own).toHaveAttribute("data-sounds");
  expect(world.audio.parts.at(-1)).toEqual(dishOf(chicken));
  pass(world, 1400);
  await userEvent.tab({ shift: true });
  await expect.element(theirs).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  expect(world.audio.parts.at(-1)).toEqual(dishOf(shrimp));
  pass(world, 1400);

  expect(world.audio.parts).toHaveLength(4);
  expect(heard).toEqual(["both"]);
});

test("when the sound goes off in the middle, the second word stays silent and the talk goes on", async () => {
  const { world, heard } = openPair();
  await expect.element(theirs).toHaveAttribute("data-sounds");
  world.switches.soundOff.set(true);

  await expect.element(theirs).not.toHaveAttribute("data-sounds");
  await expect.poll(() => heard, { interval: 4 }).toEqual(["both"]);
  expectStill(world);
  expect(world.audio.parts).toHaveLength(1);
  expect(world.audio.part).toBeUndefined();
  expect(heard).toEqual(["both"]);
});

test("the development server mounts everything twice, and both words still sound", async () => {
  const world = talkWorld();
  const heard: string[] = [];
  const show = mountTalk(world, () => <StrictMode>{null}</StrictMode>);
  show((voice) => (
    <StrictMode>
      <WordPair
        theirs={{ label: "She brought", line: shrimp }}
        own={{ label: "You ordered", line: chicken }}
        voice={voice}
        onHeard={() => heard.push("both")}
      />
    </StrictMode>
  ));
  await expect.element(theirs).toHaveAttribute("data-sounds");
  pass(world, 4000);
  expect(heard).toEqual(["both"]);
});

test("with the sound off both stand there, and the talk goes on at once", async () => {
  const world = talkWorld();
  world.switches.soundOff.set(true);
  const { heard } = openPair(world);
  await expect.element(theirs).toBeVisible();
  await expect.element(own).toBeVisible();
  expect(world.audio.parts).toEqual([]);
  expect(heard).toEqual(["both"]);
});
