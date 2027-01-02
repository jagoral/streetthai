import { useState } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { GeckoInTrouble } from "../src/features/acts/gecko-in-trouble.tsx";
import type { Trouble, TroubleNow } from "../src/features/acts/gecko-trouble.ts";
import { Place } from "../src/features/daily-talk/place.tsx";
import { holdAnimations } from "./stepped-motion.ts";
import { allowMotion, mountTalk, talkWorld, useTalkPage, type TalkWorld } from "./talk-harness.tsx";

useTalkPage();

const view = { zoom: 1, x: 0.5, y: 0.645, height: 340 };

interface WallProps {
  trouble: Trouble;
  world: TalkWorld;
}

function Wall({ trouble, world }: WallProps) {
  const [mood, setMood] = useState<TroubleNow["mood"]>(trouble === "empty-bag" ? "asks" : "asleep");
  return (
    <Place
      picture={{ gecko: mood, things: [trouble] }}
      view={view}
      isMovable
      inside={<GeckoInTrouble trouble={trouble} clock={world.clock} onMood={setMood} />}
    />
  );
}

interface OpenWall {
  readonly world: TalkWorld;
  readonly leave: () => void;
}

async function openWall(trouble: Trouble, isReduced = false): Promise<OpenWall> {
  await page.viewport(390, 844);
  if (!isReduced) await allowMotion();
  await holdAnimations();
  const world = talkWorld(isReduced);
  const show = mountTalk(world, () => <Wall trouble={trouble} world={world} />);
  await expect.poll(() => [bags().length, heads()], { interval: 4 }).toEqual([1, 1]);
  return { world, leave: () => show(() => null) };
}

test("the bag swings once, and then the picture is still and as it is drawn", async () => {
  const { world } = await openWall("empty-bag");
  pass(world, 500);
  expect(angle()).toBe(0);
  pass(world, 1000);
  expect(Math.abs(angle())).toBeGreaterThan(5);
  pass(world, 5000);
  expect([Math.abs(angle()) < 0.1, world.clock.running]).toEqual([true, false]);
  expect(Math.max(...shift().map(Math.abs))).toBeLessThan(0.3);
});

test("the moth looks out while he is awake, and both sleep again", async () => {
  const { world } = await openWall("moth-in-bag");
  expect(isAsleep()).toBe(true);
  pass(world, 1900);
  await expect.poll(isAsleep, { interval: 4 }).toBe(false);
  pass(world, 1500);
  expect(risen()).toBeGreaterThan(15);
  pass(world, 6000);
  await expect.poll(isAsleep, { interval: 4 }).toBe(true);
  pass(world, 1000);
  expect([risen(), world.clock.running]).toEqual([0, false]);
});

test.each(["empty-bag", "moth-in-bag"] as const)(
  "with less motion %s is a picture that never moves",
  async (trouble) => {
    const { world } = await openWall(trouble, true);
    expect(world.clock.running).toBe(false);
    expect(bags()[0]?.hasAttribute("transform")).toBe(false);
  },
);

test("who leaves in the middle of it takes its clock along", async () => {
  const { world, leave } = await openWall("empty-bag");
  pass(world, 1200);
  leave();
  expect(world.clock.running).toBe(false);
});

/** Lets his time pass in frames of 50 ms. */
function pass({ clock }: TalkWorld, ms: number): void {
  for (let left = ms; left > 0; left -= 50) clock.advance(50);
}

function bags(): readonly Element[] {
  return [...document.querySelectorAll('[data-part="hung-bag"]')];
}

function heads(): number {
  return document.querySelectorAll('[data-part="gecko"] [data-part="head"]').length;
}

function isAsleep(): boolean {
  return document.querySelector('[data-part="head"] [data-part="eyes"] > g') === null;
}

function angle(): number {
  return Number(/rotate\((\S+)\)/.exec(transformOf("hung-bag"))?.[1] ?? 0);
}

function shift(): readonly number[] {
  return (/translate\((\S+) (\S+)\)/.exec(transformOf("hung-bag")) ?? []).slice(1).map(Number);
}

/** How far the moth has come out of the bag. */
function risen(): number {
  return Math.abs(Number(/translate\(\S+ (\S+)\)/.exec(transformOf("moth"))?.[1] ?? 0));
}

function transformOf(part: string): string {
  return document.querySelector(`[data-part="${part}"]`)?.getAttribute("transform") ?? "";
}
