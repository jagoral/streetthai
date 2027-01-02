import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { MangoTable } from "../src/features/acts/mango-table.tsx";
import { actingOnTable, useTable } from "../src/features/acts/use-acting.ts";
import { Place } from "../src/features/daily-talk/place.tsx";
import { SaidPage, type SaidPageEvent } from "../src/features/daily-talk/said-page.tsx";
import { TalkScreen } from "../src/features/daily-talk/talk-screen.tsx";
import type { TalkVoice } from "../src/features/daily-talk/talk-voice.ts";
import { actsWithMango } from "../src/features/acts/acts.ts";
import { boxOf } from "./screen-checks.ts";
import { holdAnimations } from "./stepped-motion.ts";
import {
  allowMotion,
  expectStarted,
  finishClip,
  mountTalk,
  pass,
  soundTo,
  talkLine,
  talkWorld,
  useTalkPage,
  type TalkWorld,
} from "./talk-harness.tsx";

useTalkPage();

const like = talkLine("like-it-a-lot");
const starts = like.spoken.clip?.timing?.starts ?? [];
const tip = page.getByText("Tap a word. It does what it says.");
const onceMore = page.getByRole("button", { name: "Say it once more" });
const word = (name: string) => page.getByRole("button", { name: new RegExp(`^${name}`) });

interface TableAndLineProps {
  voice: TalkVoice;
  onEvent: (event: SaidPageEvent) => void;
}

function TableAndLine({ voice, onEvent }: TableAndLineProps) {
  const { pose, tell } = useTable();
  const acts = actsWithMango("like-it-a-lot", like.spoken) ?? [];
  return (
    <TalkScreen ground="stairs">
      <Place
        picture={{ gecko: "asks" }}
        view={{ zoom: 1, x: 0.44, y: 0.64, height: 340 }}
        inside={<MangoTable pose={pose} motion={voice.clock} />}
      />
      <SaidPage
        line={like.spoken}
        meaning={like.meaning}
        voice={voice}
        acting={actingOnTable(acts, { tell }, true)}
        onEvent={onEvent}
      />
    </TalkScreen>
  );
}

async function openTable(world: TalkWorld = talkWorld(), width = 390, height = 844) {
  await page.viewport(width, height);
  const events: SaidPageEvent[] = [];
  mountTalk(world, (voice) => (
    <TableAndLine voice={voice} onEvent={(event) => events.push(event)} />
  ));
  return { world, events };
}

async function openMoving() {
  await allowMotion();
  await holdAnimations();
  return openTable();
}

test("each word does what it says at the moment when the voice says it", async () => {
  const { world } = await openMoving();
  await expectStarted(world, 1);
  expect([holds(), fallen()]).toEqual(["false", 0]);
  soundTo(world, like.spoken, (starts[0] ?? 0) + 0.05);
  expect([holds(), fallen()]).toEqual(["true", 0]);
  expect(moving()).toBe("like");
  soundTo(world, like.spoken, (starts[1] ?? 0) + 0.05);
  expect([fallen(), moving()]).toEqual([5, "a-lot"]);
  soundTo(world, like.spoken, (starts[2] ?? 0) + 0.05);
  expect(moving()).toBe("nod");
});

test("a tap acts once more and counts nothing, and only “Say it once more” tells the talk", async () => {
  const { world, events } = await openTable();
  await expectStarted(world, 1);
  await finishClip(world);
  await expect.poll(fallen, { interval: 4 }).toBe(5);
  await expect.element(tip).toBeVisible();
  await expect.element(onceMore).not.toBeInTheDocument();

  const piles: number[] = [];
  for (let taps = 0; taps < 3; taps += 1) {
    await word("mâak").click();
    piles.push(fallen());
  }
  pass(world, 2000);
  expect(piles).toEqual([10, 16, 5]);
  expect(events).toEqual([{ type: "heard", hasFailed: false }]);

  await onceMore.click();
  expect(events.at(-1)).toEqual({ type: "again", word: 1 });
});

test("two fast taps: what the first let fall still lands, and Play clears the table at once", async () => {
  const { world } = await openMoving();
  await expectStarted(world, 1);
  await finishClip(world);
  await expect.poll(fallen, { interval: 4 }).toBe(5);

  await word("mâak").click();
  pass(world, 120);
  await word("kâ").click();
  expect([fallen(), moving()]).toEqual([10, "nod"]);
  expect(inSight()).toBeLessThan(10);
  pass(world, 1500);
  expect(inSight()).toBe(10);

  await word("mâak").click();
  await page.getByRole("button", { name: "Play" }).click();
  expect([fallen(), holds()]).toEqual([0, "false"]);
  await expectStarted(world, 2);
});

test("the first tap may come as soon as the voice is over, while the line still acts", async () => {
  const { world } = await openMoving();
  await expectStarted(world, 1);
  soundTo(world, like.spoken, (starts[2] ?? 0) + 0.05);
  expect(moving()).toBe("nod");
  await finishClip(world);
  await word("chɔ̂ɔp").click();
  expect([holds(), fallen(), moving()]).toEqual(["true", 5, "like"]);
  pass(world, 1500);
  expect(inSight()).toBe(5);
});

test("with less motion the whole line stands there as one picture from the start, and nothing moves", async () => {
  const { world } = await openTable(talkWorld(true));
  expect([holds(), fallen()]).toEqual(["true", 5]);
  await expectStarted(world, 1);
  await finishClip(world);
  await word("mâak").click();
  expect(fallen()).toBe(10);
  expect(inSight()).toBe(10);
});

test("without the sound the line has acted, and a tap still acts", async () => {
  const world = talkWorld();
  world.switches.soundOff.set(true);
  await openTable(world);
  await expect.poll(fallen, { interval: 4 }).toBe(5);
  await word("mâak").click();
  expect(fallen()).toBe(10);
});

test("on 360 x 640 the cat and the largest pile stand in sight, over the words", async () => {
  const { world } = await openTable(talkWorld(), 360, 640);
  await expectStarted(world, 1);
  await finishClip(world);
  await word("mâak").click();
  await word("mâak").click();
  pass(world, 2000);
  const frame = boxOf(part("place"));
  for (const one of [
    '[data-part="head"]',
    ".table-top",
    '[data-slot="fallen-mango"]:last-of-type',
  ]) {
    const box = boxOf(part("mango-table").querySelector(one) ?? document.body);
    expect(box.top).toBeGreaterThanOrEqual(frame.top);
    expect(box.bottom).toBeLessThanOrEqual(frame.bottom);
    expect(box.right).toBeLessThanOrEqual(frame.right);
  }
  await expect.element(onceMore).toBeVisible();
});

function part(slot: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
  if (found === null) throw new Error(`there is no ${slot}`);
  return found;
}

function table(): HTMLElement {
  return part("mango-table");
}

function holds(): string | undefined {
  return table().dataset["holds"];
}

function moving(): string | undefined {
  return table().dataset["moves"];
}

function fallen(): number {
  return table().querySelectorAll('[data-slot="fallen-mango"]').length;
}

function inSight(): number {
  return table().querySelectorAll('[data-slot="fallen-mango"][opacity="1"]').length;
}
