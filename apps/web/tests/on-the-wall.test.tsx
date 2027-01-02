import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { OnTheWall } from "../src/features/acts/on-the-wall.tsx";
import { Place, type PlacePicture } from "../src/features/daily-talk/place.tsx";
import { holdAnimations } from "./stepped-motion.ts";
import { allowMotion, mountTalk, talkWorld, useTalkPage, type TalkWorld } from "./talk-harness.tsx";

useTalkPage();

const view = { zoom: 1, x: 0.5, y: 1, height: 340 };
const picture: PlacePicture = { gecko: "asks", things: ["empty-bag", "tortoise-in-shell"] };
const nobodyTold = () => undefined;
const silence = (): boolean => false;

async function openWall({ isReduced = false, isVoiceHeard = silence } = {}) {
  await page.viewport(390, 844);
  if (!isReduced) await allowMotion();
  await holdAnimations();
  const world = talkWorld(isReduced);
  const wall = (
    <Place
      picture={picture}
      view={view}
      isMovable
      inside={
        <OnTheWall
          trouble="empty-bag"
          floor="tortoise-sets-off"
          clock={world.clock}
          isVoiceHeard={isVoiceHeard}
          onMood={nobodyTold}
        />
      }
    />
  );
  mountTalk(world, () => wall);
  await expect.poll(() => [head(), bag(), geckoHead()], { interval: 4 }).not.toContain(undefined);
  return world;
}

test("the tortoise waits until the gecko has looked at his bag, sets off, and then nothing moves", async () => {
  const world = await openWall();
  const inShell = head();
  pass(world, 2600);
  expect(head()).toBe(inShell);
  pass(world, 3000);
  expect(head()).not.toBe(inShell);
  pass(world, 12_000);
  expect(world.clock.running).toBe(false);
});

test("everything on the wall stands still while somebody speaks, and goes on after it", async () => {
  let isSpeaking = false;
  const world = await openWall({ isVoiceHeard: () => isSpeaking });
  pass(world, 1200);
  isSpeaking = true;
  pass(world, 50);
  const before = [bag(), head()];
  pass(world, 4000);
  expect([bag(), head()]).toEqual(before);
  isSpeaking = false;
  pass(world, 200);
  expect(bag()).not.toBe(before[0]);
});

test("with less motion nothing on the wall asks for a frame", async () => {
  const world = await openWall({ isReduced: true });
  expect(world.clock.running).toBe(false);
});

/** Lets time pass in frames of 50 ms. */
function pass({ clock }: TalkWorld, ms: number): void {
  for (let left = ms; left > 0; left -= 50) clock.advance(50);
}

function head(): string | undefined {
  return transformOf('[data-part="on-floor"] [data-part="head"]');
}

function bag(): string | undefined {
  const thing = document.querySelector('[data-part="hung-bag"]');
  return thing === null ? undefined : (thing.getAttribute("transform") ?? "as it is drawn");
}

function geckoHead(): string | undefined {
  const part = document.querySelector('[data-part="gecko"] [data-part="head"]');
  return part === null ? undefined : "there";
}

function transformOf(part: string): string | undefined {
  return document.querySelector(part)?.getAttribute("transform") ?? undefined;
}
