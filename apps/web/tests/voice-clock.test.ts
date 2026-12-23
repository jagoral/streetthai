import { expect, test } from "vitest";
import { createVoiceClock } from "../src/ride/voice-clock.ts";

const length = 2;
const frame = 1000 / 60;

test("the voice is not heard while the clock sticks just above 0, as it does when a clip starts", () => {
  const { step } = clock();
  const sticking = [0, 0, 0.023, 0.023, 0.024, 0.025, 0.031, ...Array<number>(15).fill(0.032)];
  expect(sticking.map((reading) => step(reading))).toEqual(sticking.map(() => undefined));

  expect(step(0.054)).toBe(0.054);
});

test("a clip that is still loading has no voice", () => {
  const voice = createVoiceClock(() => undefined);
  expect([0, 100, 200].map((time) => voice.at(time))).toEqual([undefined, undefined, undefined]);
});

test.each([
  [1, 100],
  [0.75, 100],
  [1, 190],
  [0.75, 190],
])("at %sx, a clock that ticks every %s ms still moves the voice on every frame", (speed, tick) => {
  const { step } = clock(speed);
  const heard = play({ step, speed, from: 0, frames: 90, tick });

  for (const { position, real, moved } of heard.slice(1)) {
    expect(moved).toBeGreaterThan(0.5 * speed * (frame / 1000));
    expect(moved).toBeLessThan(1.5 * speed * (frame / 1000));
    expect(Math.abs(position - real)).toBeLessThan(0.03);
  }
});

test("a clock that sticks for three frames and goes on from there slows the voice, never stops it", () => {
  const { step } = clock();
  play({ step, speed: 1, from: 0, frames: 30, tick: 0 });
  const stuck = (30 * frame) / 1000;
  const positions = [
    stuck,
    stuck,
    stuck,
    ...Array.from({ length: 40 }, (_, index) => later(index)),
  ].map((reading) => step(reading) ?? Number.NaN);
  function later(index: number): number {
    return stuck + ((index + 1) * frame) / 1000;
  }

  for (const [index, position] of positions.slice(1).entries()) {
    expect(position).toBeGreaterThan(positions[index] ?? Number.NaN);
  }
  expect(positions.at(-1)).toBeCloseTo(later(39), 2);
});

test("a clip that stalls holds the voice, and it goes on without going back", () => {
  const { step } = clock();
  play({ step, speed: 1, from: 0, frames: 30, tick: 0 });
  const stalled = Array.from({ length: 60 }, () => step(0.5) ?? Number.NaN);
  const held = stalled.at(-1) ?? Number.NaN;
  expect(held).toBeLessThan(0.75);
  expect(new Set(stalled.slice(-45)).size).toBe(1);

  let last = held;
  for (let index = 1; index <= 60; index += 1) {
    const position = step(0.5 + (index * frame) / 1000) ?? Number.NaN;
    expect(position).toBeGreaterThanOrEqual(last);
    last = position;
  }
  expect(last).toBeCloseTo(1.5, 1);
});

test("frames that stop for a while, as in a hidden tab, bring the voice back at the reading", () => {
  const { step } = clock();
  play({ step, speed: 1, from: 0, frames: 10, tick: 0 });
  expect(step(1.4, 1300)).toBeCloseTo(1.4, 1);
});

test("the voice never passes the end of the clip", () => {
  const { step } = clock();
  play({ step, speed: 1, from: 1.9, frames: 5, tick: 0 });
  step(1.995);
  expect([step(1.995), step(1.995)]).toEqual([length, length]);
});

test("a clip that starts again waits for its own sound", () => {
  const { step, restart } = clock();
  play({ step, speed: 1, from: 0, frames: 30, tick: 0 });
  restart();
  expect([step(0.02), step(0.02), step(0.06)]).toEqual([undefined, undefined, 0.06]);
});

interface Steps {
  /** Draws the next frame while the player reads `position`, and returns where the voice is. */
  readonly step: (position: number, ms?: number) => number | undefined;
  readonly restart: () => void;
}

function clock(speed = 1): Steps {
  let position = 0;
  let time = 5000;
  const voice = createVoiceClock(() => ({ position, length, speed }));
  return {
    step(reading, ms = frame) {
      position = reading;
      time += ms;
      return voice.at(time)?.position;
    },
    restart: voice.restart,
  };
}

interface Playing {
  readonly step: Steps["step"];
  readonly speed: number;
  readonly from: number;
  readonly frames: number;
  /** How often the player's clock changes, in ms. */
  readonly tick: number;
}

interface Heard {
  readonly position: number;
  readonly real: number;
  readonly moved: number;
}

/** Plays a clip whose clock shows only every tick, and returns each frame on which it is heard. */
function play({ step, speed, from, frames, tick }: Playing): readonly Heard[] {
  const heard: Heard[] = [];
  for (let index = 1; index <= frames; index += 1) {
    const passed = index * frame;
    const shown = tick === 0 ? passed : Math.floor(passed / tick) * tick;
    const position = step(from + (shown / 1000) * speed);
    if (position === undefined) continue;
    const real = from + (passed / 1000) * speed;
    heard.push({ position, real, moved: position - (heard.at(-1)?.position ?? 0) });
  }
  return heard;
}
