import { expect, test } from "vitest";
import {
  centreOf,
  expectAtRest,
  expectNear,
  expectPhase,
  isShown,
  shortCard,
  slot,
  strokePoint,
  timingOf,
  type Place,
} from "./ball-ride-harness.tsx";
import { mountCard, play, useRideOnPage } from "./ride-on-page.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";

useRideOnPage("carry-ball-test");

test("a finger carries the ball along the strokes, and each syllable sounds as the ball enters it", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  const grip = { x: 3, y: 18 };
  const under = (index: number, progress: number) => shifted(strokePoint(index, progress), grip);
  finger("pointerdown", under(0, 0));
  await expectPhase("riding");
  motion.advance();
  expectNear(centreOf(slot("ball")), strokePoint(0, 0));

  for (const index of line.syllables.keys()) {
    for (const progress of [0.3, 0.7]) {
      finger("pointermove", under(index, progress));
      motion.advance(80);
      motion.advance(80);
      expectNear(centreOf(slot("ball")), strokePoint(index, progress));
    }
  }

  const { starts, ends } = timingOf(line);
  expect(audio.parts).toEqual(starts.map((from, index) => ({ from, to: ends[index] })));
  expect(audio.started).toEqual([]);

  finger("pointerup", under(0, 0));
  motion.advance();
  motion.advance(500);
  await expectPhase("riding");
  motion.advance(200);
  await expectPhase("home");
  motion.advance();
  expectAtRest(motion);
});

test("a finger that rushes to the end never skips a syllable", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  finger("pointerdown", strokePoint(0, 0));
  await expectPhase("riding");
  motion.advance();
  finger("pointermove", strokePoint(line.syllables.length - 1, 0.5));

  motion.advance(70);
  expect(audio.parts).toHaveLength(1);
  for (let frame = 0; frame < 40; frame += 1) motion.advance(16);

  expect(audio.parts.map(({ from }) => from)).toEqual(timingOf(line).starts);
  expectNear(centreOf(slot("ball")), strokePoint(line.syllables.length - 1, 0.5));
  finger("pointerup", strokePoint(0, 0));
});

test("Play wins over a ball that was just let go, and starts the clip from its beginning", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  finger("pointerdown", strokePoint(0, 0));
  await expectPhase("riding");
  motion.advance();
  finger("pointerup", strokePoint(0, 0));
  motion.advance();
  motion.advance(600);

  await play().click();
  await expectPhase("waiting");
  expect(audio.started).toEqual([line.clip?.url]);
  expect(slot("ball").style.opacity).toBe("");
});

test("a ball that is let go plays no word, and the phrase stays open, although it stands in a button and a page to swipe", async () => {
  const { app, audio, motion } = await mountCard(shortCard());
  const address = app.address();
  const ring = strokePoint(0, 0);
  const away = { x: ring.x - 200, y: ring.y };
  finger("pointerdown", ring);
  await expectPhase("riding");
  motion.advance();
  const heard = audio.parts.length;
  finger("pointermove", away);
  finger("pointerup", away);
  slot("ball-handle").click();
  motion.advance();
  motion.advance(700);
  await expectPhase("home");
  expect(audio.parts).toHaveLength(heard);
  expect(app.address()).toBe(address);
});

test("with reduced motion a carried ball follows the finger, and is gone as soon as it is let go", async () => {
  const { motion } = await mountCard(shortCard(), new FakeRideMotion(true));
  finger("pointerdown", strokePoint(0, 0));
  await expectPhase("riding");
  motion.advance();
  finger("pointermove", strokePoint(0, 0.8));
  motion.advance(16);
  expectNear(centreOf(slot("ball")), strokePoint(0, 0.8));

  finger("pointerup", strokePoint(0, 0.8));
  motion.advance(16);
  await expectPhase("home");
  expect(isShown("ball")).toBe(false);
});

function finger(type: "pointerdown" | "pointermove" | "pointerup", { x, y }: Place): void {
  slot("ball-handle").dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      isPrimary: true,
      pointerId: 1,
      clientX: x,
      clientY: y,
    }),
  );
}

function shifted(place: Place, by: Place): Place {
  return { x: place.x + by.x, y: place.y + by.y };
}
