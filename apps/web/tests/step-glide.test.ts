import { expect, test } from "vitest";
import {
  createStepGlide,
  type GlideStep,
  type GlideWord,
  type StepGlide,
} from "../src/features/build-up/step-glide.ts";

const [can, orNot, pay, polite] = [0, 1, 2, 3];

const steps: readonly GlideStep[] = [
  [at(can, 0, 100, 128)],
  [at(can, 0, 150, 77), at(orNot, 190, 150, 77)],
  [at(pay, 0, 160, 51), at(can, 100, 160, 51), at(orNot, 220, 160, 51)],
  [
    at(pay, 190, 80, 47),
    at(can, 0, 250, 47, 1),
    at(orNot, 120, 250, 47, 1),
    at(polite, 220, 250, 47, 1),
  ],
];

const oneForm = new Map([can, orNot, pay, polite].map((id) => [id, 1]));

test("known words glide, and only then the new word arrives while the clip waits", () => {
  const glide = opened(0);
  glide.go(1, "next");
  glide.advance(90);
  expect(glide.look(can)?.word).toBeLessThan(128);
  expect(glide.look(can)?.word).toBeGreaterThan(77);
  expect(glide.title(0), "the old title is gone").toBe(0);
  glide.advance(150);
  expect(letters(glide, orNot), "nothing new before 240 ms").toBe(0);
  expect(glide.look(can)?.y).toBeCloseTo(150, -1);
  glide.advance(90);
  expect(glide.look(orNot)?.forms[0]).toMatchObject({ letters: 0.5, strokes: 1, lift: 4 });
  expect(glide.look(orNot)?.forms[0]?.drawn).toBeCloseTo(90 / 220);
  expect(glide.meanings(1)).toBe(0.5);
  glide.advance(189);
  expect(glide.isStill).toBe(false);
  glide.advance(1);
  expect(glide.isStill, "still at 520 ms").toBe(true);
  expect(glide.look(can)).toMatchObject({ x: 0, y: 150, word: 77 });
});

test("words that drop go down before they slide, and nothing new comes before 400 ms", () => {
  const glide = opened(2);
  glide.go(3, "next");
  glide.advance(119);
  expect(glide.look(can)?.x, "the dropping words slide from 120 ms").toBe(100);
  expect(glide.look(can)?.y).toBeGreaterThan(200);
  expect(glide.look(pay)).toMatchObject({ x: 0 });
  glide.advance(31);
  expect(glide.look(can)?.x).toBeLessThan(100);
  expect(glide.look(pay)?.x, "the others slide from 150 ms").toBe(0);
  glide.advance(250);
  expect(letters(glide, polite)).toBe(0);
  glide.advance(279);
  expect(glide.isStill).toBe(false);
  glide.advance(1);
  expect(glide.isStill, "still at 680 ms").toBe(true);
});

test("a step back fades what leaves in 80 ms, slides, and only then lifts", () => {
  const glide = opened(3);
  glide.go(2, "back");
  glide.advance(80);
  expect(letters(glide, polite)).toBe(0);
  expect(glide.look(polite)).toMatchObject({ x: 220, y: 250 });
  glide.advance(140);
  expect(glide.look(can)?.x).toBeGreaterThan(50);
  expect(glide.look(can)?.y, "it rises from 230 ms").toBe(250);
  run(glide, 480);
  expect(glide.isStill).toBe(true);
  expect(glide.look(can)).toMatchObject({ x: 100, y: 160, word: 51 });
  expect(glide.meanings(2)).toBe(1);
});

test("Next at 100 ms goes on from there with the same speed, and skips the word that had not come", () => {
  const glide = opened(0);
  glide.go(1, "next");
  glide.advance(100);
  const before = glide.look(can);
  glide.go(2, "next");
  expect(glide.look(can)).toEqual(before);
  glide.advance(1);
  expect(glide.look(can)?.y, "it does not stop first").toBeGreaterThan(before?.y ?? 0);
  glide.advance(238);
  expect([letters(glide, orNot), letters(glide, pay)]).toEqual([0, 0]);
  expect(glide.look(orNot)).toMatchObject({ x: 220, y: 160 });
  glide.advance(100);
  expect([letters(glide, orNot), letters(glide, pay)]).toEqual([99 / 180, 99 / 180]);
});

test("Next while a word arrives lets it finish its stroke on the way", () => {
  const glide = opened(0);
  glide.go(1, "next");
  glide.advance(330);
  glide.go(2, "next");
  expect(letters(glide, orNot)).toBe(0.5);
  glide.advance(130);
  expect(glide.look(orNot)?.forms[0]).toMatchObject({ letters: 1, drawn: 1 });
  expect(glide.look(orNot)?.x).toBeGreaterThan(190);
});

test("Next then back at 300 ms, and back then Next at 40 ms, never jump", () => {
  const glide = opened(0);
  glide.go(1, "next");
  glide.advance(300);
  const [word, seen] = [glide.look(can), letters(glide, orNot)];
  glide.go(0, "back");
  expect(glide.look(can)).toEqual(word);
  expect(letters(glide, orNot)).toBe(seen);
  glide.advance(40);
  const fading = letters(glide, orNot);
  expect(fading).toBeLessThan(seen);
  glide.go(1, "next");
  expect(letters(glide, orNot), "it fades back in from where it is").toBe(fading);
  run(glide, 520);
  expect(glide.isStill).toBe(true);
  expect(letters(glide, orNot)).toBe(1);
});

test("a finger moves the known words, down first and then to the side, and the new word waits", () => {
  const glide = opened(2);
  glide.drag(0, 0);
  glide.drag(-32, 16);
  expect(glide.look(can)).toMatchObject({ x: 100, y: 205 });
  glide.drag(-64, 32);
  expect(glide.look(can)).toMatchObject({ x: 100, y: 250 });
  expect(glide.meanings(2)).toBeCloseTo(0);
  glide.drag(-112, 48);
  expect(glide.look(can)?.x).toBeCloseTo(50);
  expect(letters(glide, polite)).toBe(0);
  glide.drag(-400, 64);
  expect(glide.look(can), "nothing goes on after the whole way").toMatchObject({ x: 0, y: 250 });
});

test("on the way back a finger moves them to the side first", () => {
  const glide = opened(3);
  glide.drag(0, 0);
  glide.drag(24, 8);
  expect(glide.look(can)?.x, "it waits for the words that leave").toBe(0);
  glide.drag(60, 16);
  expect(glide.look(can)?.x).toBeCloseTo(50);
  expect(glide.look(can)?.y).toBe(250);
  glide.drag(128, 32);
  expect(glide.look(can)?.x).toBe(100);
  expect(glide.look(can)?.y).toBeCloseTo(205);
});

test("words that the step before does not have fade under a finger that goes back, and stay gone", () => {
  const glide = opened(3);
  glide.drag(0, 0);
  glide.drag(12, 16);
  expect(letters(glide, polite)).toBeCloseTo(0.5);
  glide.drag(112, 32);
  expect(letters(glide, polite), "nothing slides over another word").toBe(0);
  expect(letters(glide, can)).toBe(1);
  glide.go(2, "swipe");
  for (let time = 0; time < 700; time += 10) {
    glide.advance(10);
    expect(letters(glide, polite)).toBe(0);
  }
  expect(glide.isStill).toBe(true);
});

test("a finger that lets go early brings the pale words back", () => {
  const glide = opened(3);
  glide.drag(0, 0);
  glide.drag(48, 16);
  glide.go(3, "cancel");
  glide.advance(90);
  expect(letters(glide, polite)).toBeGreaterThan(0.25);
  expect(letters(glide, polite)).toBeLessThan(1);
  glide.advance(600);
  expect(letters(glide, polite)).toBe(1);
});

test("a step back in the middle of the way answers at once", () => {
  const glide = opened(2);
  glide.go(3, "next");
  glide.advance(150);
  const before = glide.look(pay)?.word ?? 0;
  glide.go(2, "back");
  glide.advance(60);
  expect(glide.look(pay)?.word).toBeGreaterThan(before);
});

test("a finger may turn back through its start", () => {
  const glide = opened(1);
  glide.drag(0, 0);
  glide.drag(-80, 16);
  expect(glide.look(can)?.x).toBe(50);
  glide.drag(0, 32);
  expect(glide.look(can)).toMatchObject({ x: 0, y: 150, word: 77 });
  glide.drag(80, 48);
  expect(glide.look(can)?.word).toBeCloseTo((77 + 128) / 2);
});

test("a finger that lands in a glide takes the words from where they are", () => {
  const glide = opened(0);
  glide.go(1, "next");
  glide.advance(90);
  const word = glide.look(can);
  glide.drag(0, 0);
  expect(glide.look(can)).toEqual(word);
  glide.drag(-160, 16);
  expect(glide.look(can), "the gap is gone after the whole way").toMatchObject({ x: 100, y: 160 });
});

test("after a swipe the new word comes once the known ones are within 4 px", () => {
  const glide = opened(0);
  glide.drag(0, 0);
  glide.drag(-80, 160);
  glide.go(1, "swipe");
  let waited = 0;
  while (letters(glide, orNot) === 0 && waited < 1000) {
    glide.advance(10);
    waited += 10;
  }
  const away = Math.abs(150 - (glide.look(can)?.y ?? 0));
  expect(away).toBeLessThan(4);
  expect(waited).toBeLessThan(400);
  run(glide, 280);
  expect(glide.isStill).toBe(true);
});

test("a finger that lets go early gives the words and their meanings back", () => {
  const glide = opened(2);
  glide.drag(0, 0);
  glide.drag(-40, 16);
  expect(glide.isStill).toBe(false);
  glide.go(2, "cancel");
  run(glide, 600);
  expect(glide.isStill).toBe(true);
  expect(glide.look(can)).toMatchObject({ x: 100, y: 160 });
  expect([glide.meanings(2), glide.title(2)]).toEqual([1, 1]);
});

test("the speed of the finger carries the words on, but not after it rested", () => {
  const flick = opened(0);
  flick.drag(0, 0);
  flick.drag(-40, 16);
  flick.go(1, "swipe");
  const rested = opened(0);
  rested.drag(0, 0);
  rested.drag(-40, 16);
  rested.drag(-40, 116);
  rested.go(1, "swipe");
  flick.advance(16);
  rested.advance(16);
  expect(flick.look(can)?.y).toBeGreaterThan(rested.look(can)?.y ?? 0);
});

test("at both ends the line follows a quarter of the way, 24 px at most, and springs back", () => {
  const glide = opened(0);
  glide.drag(0, 0);
  glide.drag(40, 16);
  expect(glide.look(can)?.x).toBe(10);
  glide.drag(400, 32);
  expect(glide.look(can)?.x).toBe(24);
  glide.go(0, "cancel");
  run(glide, 800);
  expect(glide.look(can)?.x).toBe(0);
  const last = opened(3);
  last.drag(0, 0);
  last.drag(-400, 16);
  expect(last.look(pay)?.x).toBe(190 - 24);
});

test("kâ that becomes ká changes its letters in 120 ms and draws its stroke again", () => {
  const word = (form: number, x: number): GlideWord => ({ ...at(polite, x, 100, 60), form });
  const glide = createStepGlide([[word(0, 100)], [at(pay, 100, 100, 50), word(1, 200)]], twoForms);
  glide.go(1, "next");
  glide.advance(60);
  expect(glide.look(polite)?.forms.map((form) => form.letters)).toEqual([0, 0]);
  glide.advance(60);
  expect(glide.look(polite)?.forms.map((form) => form.letters)).toEqual([0, 1]);
  expect(glide.look(polite)?.forms[1]?.drawn).toBeCloseTo(120 / 220);
  expect(glide.look(polite)?.forms[1]?.lift, "it is not a new word").toBe(0);
  glide.advance(100);
  expect(glide.look(polite)?.forms[1]?.drawn).toBeCloseTo(1);
  glide.go(0, "back");
  run(glide, 700);
  expect(glide.look(polite)?.forms.map((form) => form.letters)).toEqual([1, 0]);
});

test("at once everything stands in its place, also in the middle of a glide", () => {
  const glide = opened(0);
  glide.go(1, "next");
  glide.advance(100);
  glide.go(2, "at-once");
  expect(glide.isStill).toBe(true);
  expect(glide.look(can)).toMatchObject({ x: 100, y: 160, word: 51 });
  expect([letters(glide, pay), glide.meanings(2), glide.title(2), glide.title(0)]).toEqual([
    1, 1, 1, 0,
  ]);
});

test("new places in the middle of a glide only turn the words", () => {
  const glide = opened(0);
  glide.go(1, "next");
  glide.advance(100);
  const before = glide.look(can);
  glide.fit([[at(can, 0, 80, 104)], [at(can, 0, 120, 70), at(orNot, 170, 120, 70)], [], []]);
  expect(glide.look(can)).toEqual(before);
  run(glide, 420);
  expect(glide.look(can)).toMatchObject({ y: 120, word: 70 });
  glide.fit(steps);
  expect(glide.look(can), "words that stand still are there at once").toMatchObject({ y: 150 });
});

const twoForms = new Map([
  [polite, 2],
  [pay, 1],
]);

function opened(step: number): StepGlide {
  return createStepGlide(steps, oneForm, step);
}

function run(glide: StepGlide, ms: number): void {
  for (let time = 0; time < ms; time += 10) glide.advance(10);
}

function letters(glide: StepGlide, id: number): number {
  return glide.look(id)?.forms[0]?.letters ?? 0;
}

function at(id: number, x: number, y: number, word: number, row = 0): GlideWord {
  return { id, form: 0, row, place: { x, y, word, rise: 1, high: 1.3 } };
}
