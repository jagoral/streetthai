import { Suspense } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import type { GeckoTurn } from "../src/features/acts/gecko-on-wall.ts";
import { WalkingGecko } from "../src/features/acts/walking-gecko.tsx";
import { Place } from "../src/features/daily-talk/place.tsx";
import { geckoFiles } from "../src/features/street-pictures/pictures/files.ts";
import { iSaidIt } from "../src/features/daily-talk/said-button.tsx";
import { holdAnimations } from "./stepped-motion.ts";
import { allowMotion, mountTalk, talkWorld, useTalkPage, type TalkWorld } from "./talk-harness.tsx";
import { OpenTalk } from "./talk-page-harness.tsx";
import { walkTo } from "./talk-walker.ts";

useTalkPage();

const view = { zoom: 1, x: 0.5, y: 0.5, height: 340 };

interface WallNow {
  at: number;
  turn: GeckoTurn;
  isVoiceHeard?: boolean;
  isGone?: boolean;
}

interface OpenWall {
  readonly world: TalkWorld;
  readonly show: (now: WallNow) => void;
}

/** From the desk to his wall, and the new picture is still beside the page. */
async function walkToWall(first: WallNow, width = 390, height = 844): Promise<OpenWall> {
  await page.viewport(width, height);
  await allowMotion();
  await holdAnimations();
  const opened = openWall({ ...first, isGone: true });
  opened.show(first);
  await expectParts();
  return opened;
}

function openWall(first: WallNow, world = talkWorld()): OpenWall {
  const show = mountTalk(world, () => <Wall {...first} world={world} />);
  return { world, show: (now) => show(() => <Wall {...now} world={world} />) };
}

function Wall({ at, turn, isVoiceHeard = false, isGone = false, world }: WallNow & OneWorld) {
  return (
    <Place
      picture={isGone ? { street: "ploy/desk" } : { gecko: "asks" }}
      view={view}
      isMovable={!isGone}
      inside={
        !isGone && (
          <Suspense>
            <WalkingGecko at={at} turn={turn} clock={world.clock} isVoiceHeard={isVoiceHeard} />
          </Suspense>
        )
      }
    />
  );
}

interface OneWorld {
  world: TalkWorld;
}

test("he stands exactly as he is drawn until he walks", async () => {
  await page.viewport(390, 844);
  const { world } = openWall({ at: 1, turn: "waits" }, talkWorld());
  await expectParts();
  const file = await (await fetch(geckoFiles["wall-small"].asks)).text();
  const drawn = new DOMParser().parseFromString(file, "image/svg+xml");
  const [inFile, onPage] = [numbersOf(drawn), numbersOf(document)];
  expect(onPage).toHaveLength(inFile.length);
  const farthest = Math.max(...onPage.map((value, i) => Math.abs(value - (inFile[i] ?? 0))));
  expect(farthest).toBeLessThan(0.11);
  expect(world.clock.running).toBe(false);
});

test("a voice starts and he stops, with a foot in the air, until it is over", async () => {
  const { world, show } = await walkToWall({ at: 1, turn: "heard" });
  expect(state()).toBe("walks");
  pass(world, 300);
  show({ at: 1, turn: "heard", isVoiceHeard: true });
  pass(world, 400);
  expect(state()).toBe("caught");
  const caught = drawing();
  pass(world, 20_000);
  expect([state(), drawing() === caught, world.clock.running]).toEqual(["caught", true, false]);

  show({ at: 1, turn: "heard" });
  pass(world, 4000);
  expect([state(), world.clock.running]).toEqual(["stands", false]);
  expect(placeOf()).toBeLessThan(96);
});

test("on a laptop, which cuts off the left edge of his wall, he comes in, too", async () => {
  const { world } = await walkToWall({ at: 1, turn: "heard" }, 1440, 900);
  expect(state()).toBe("walks");
  pass(world, 4000);
  expect([state(), placeOf()]).toEqual(["stands", 106]);
});

test("once there are only words to read he walks the rest, looks, and then stands still", async () => {
  const { world, show } = await walkToWall({ at: 1, turn: "heard" });
  pass(world, 300);
  show({ at: 1, turn: "heard", isVoiceHeard: true });
  pass(world, 2000);
  show({ at: 1, turn: "heard" });
  pass(world, 4000);
  show({ at: 2, turn: "told" });
  pass(world, 1500);
  expect(placeOf()).toBeCloseTo(106);
  pass(world, 4000);
  expect([state(), world.clock.running]).toEqual(["stands", false]);
  show({ at: 3, turn: "told" });
  pass(world, 4000);
  expect([state(), placeOf()]).toEqual(["stands", 106]);
});

test("while it is the Learner's turn nothing of him begins", async () => {
  const { world } = await walkToWall({ at: 1, turn: "waits" });
  expect([state(), placeOf(), world.clock.running]).toEqual(["stands", 106, false]);
});

test("a tap too early takes him no farther than to put his foot down", async () => {
  const { world, show } = await walkToWall({ at: 1, turn: "heard" });
  pass(world, 200);
  const before = placeOf();
  show({ at: 2, turn: "waits" });
  show({ at: 3, turn: "waits" });
  pass(world, 4000);
  expect([state(), world.clock.running]).toEqual(["stands", false]);
  expect(placeOf() - before).toBeLessThan(16);
});

test("a next page under the same voice doesn't let him go", async () => {
  const { world, show } = await walkToWall({ at: 1, turn: "heard" });
  pass(world, 300);
  show({ at: 1, turn: "heard", isVoiceHeard: true });
  pass(world, 400);
  const caught = drawing();
  show({ at: 2, turn: "waits", isVoiceHeard: true });
  pass(world, 4000);
  expect([state(), drawing() === caught]).toEqual(["caught", true]);
});

test("with less motion he stands where he is drawn, on every page", async () => {
  await page.viewport(390, 844);
  const { world, show } = openWall({ at: 1, turn: "heard", isGone: true }, talkWorld(true));
  show({ at: 1, turn: "heard" });
  await expectParts();
  show({ at: 2, turn: "told" });
  expect([state(), placeOf(), world.clock.running]).toEqual(["stands", 106, false]);
});

test("after a time in the background he goes on from where he was", async () => {
  const { world } = await walkToWall({ at: 1, turn: "heard" });
  pass(world, 300);
  const before = placeOf();
  world.clock.advance(60_000);
  expect([state(), placeOf() - before < 8]).toEqual(["walks", true]);
});

test("his picture leaves with him where he stands", async () => {
  const { world, show } = await walkToWall({ at: 1, turn: "heard" });
  pass(world, 300);
  const before = drawing();
  show({ at: 2, turn: "waits", isGone: true });
  expect([drawing() === before, world.clock.running]).toEqual([true, false]);
});

test("in a talk he comes in, and the woman with the keys stops him", async () => {
  const talk = await openDoorOfFirstEvening();
  const before = talk.audio.started.length;
  await talk.until(() => talk.audio.started.length > before);
  talk.pass(1000);
  await expect.poll(state, { interval: 4 }).toBe("caught");
  const caught = drawing();
  talk.pass(1000);
  expect([state(), drawing() === caught]).toEqual(["caught", true]);
});

test("who taps before her voice has begun stops him, too", async () => {
  const talk = await openDoorOfFirstEvening();
  talk.pass(200);
  const before = placeOf();
  talk.button(iSaidIt)?.click();
  talk.letPass(3000);
  expect(state()).toBe("caught");
  expect(placeOf() - before).toBeLessThan(40);
  expect(placeOf()).toBeLessThan(96);
});

/** From Ploy's desk to the Learner's own door, where a woman with keys will speak. */
async function openDoorOfFirstEvening(): Promise<OpenTalk> {
  await page.viewport(390, 844);
  await allowMotion();
  await holdAnimations();
  const talk = new OpenTalk({ evening: 1, hasMotion: true });
  await talk.start(3);
  await walkTo(talk, (words) => words.includes("is a friendly hello in Thailand"));
  talk.audio.clips = "by hand";
  talk.button("Go on")?.click();
  await expect.poll(state, { interval: 4 }).toBe("walks");
  return talk;
}

/** Lets his time pass in frames of 50 ms, as long as he asks for them. */
function pass({ clock }: TalkWorld, ms: number): void {
  for (let left = ms; left > 0; left -= 50) clock.advance(50);
}

async function expectParts(): Promise<void> {
  await expect
    .poll(() => document.querySelectorAll('[data-part="gecko"]').length, { interval: 4 })
    .toBe(1);
}

function gecko(): Element {
  const found = document.querySelector('[data-part="gecko"]');
  if (found === null) throw new Error("the gecko is not in the page");
  return found;
}

function state(): string | undefined {
  return document.querySelector<HTMLElement>('[data-slot="walking-gecko"]')?.dataset["gecko"];
}

function drawing(): string {
  return gecko().outerHTML;
}

function placeOf(): number {
  return Number(/translate\((\S+)/.exec(gecko().getAttribute("transform") ?? "")?.[1]);
}

/** Every number of his drawing and of his shadow. */
function numbersOf(where: ParentNode): readonly number[] {
  return [...where.querySelectorAll('[data-part="gecko"], [data-part="gecko-shadow"]')]
    .flatMap((figure) => [figure, ...figure.querySelectorAll('*:not([data-part="eyes"])')])
    .flatMap((shape) => ["transform", "d", "cx", "cy"].map((name) => shape.getAttribute(name)))
    .flatMap((value) => value?.match(/-?\d*\.?\d+/g) ?? [])
    .map(Number);
}
