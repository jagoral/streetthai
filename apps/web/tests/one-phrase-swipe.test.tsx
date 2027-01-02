import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { useAppPage, type MountedApp } from "./app-harness.tsx";
import { key, phrase } from "./one-phrase-page.ts";
import { mountPlaces } from "./places-device.ts";
import { expectBeside } from "./screen-checks.ts";

useAppPage("one-phrase-swipe-test", [360, 740]);

test("the phrase follows the finger, and a far drag opens the one beside it", async () => {
  const app = await between();
  finger("pointerdown", { x: 300 });
  finger("pointermove", { x: 280 });
  finger("pointermove", { x: 180 });
  expect(shift()).toBe(-100);
  finger("pointermove", { x: 140 });
  finger("pointerup", { x: 140, after: 500 });
  await expect.poll(app.address).toBe(at("check-bill"));
});

test("a short slow drag opens nothing, and a quick flick the phrase before", async () => {
  const app = await between();
  finger("pointerdown", { x: 100 });
  finger("pointermove", { x: 115 });
  finger("pointermove", { x: 160, after: 400 });
  finger("pointerup", { x: 160, after: 200 });
  await expect.poll(shift).toBe(0);
  expect(app.address()).toBe(at("how-much"));
  finger("pointerdown", { x: 100 });
  finger("pointermove", { x: 115 });
  finger("pointermove", { x: 160, after: 16 });
  finger("pointerup", { x: 160, after: 8 });
  await expect.poll(app.address).toBe(at("not-spicy"));
});

test("a cancelled drag, a scroll and the edges of the screen leave the phrase in its place", async () => {
  const app = await between();
  finger("pointerdown", { x: 100 });
  finger("pointermove", { x: 115 });
  finger("pointermove", { x: 300 });
  finger("pointercancel", { x: 300 });
  await expect.poll(shift).toBe(0);
  finger("pointerdown", { x: 100, y: 300 });
  finger("pointermove", { x: 120, y: 360 });
  expect(shift()).toBe(0);
  finger("pointerup", { x: 120, y: 360 });
  for (const x of [20, 340]) {
    finger("pointerdown", { x });
    finger("pointermove", { x: 180 });
    finger("pointermove", { x: 170 });
    expect(shift()).toBe(0);
    finger("pointerup", { x: 170 });
  }
  expect(app.address()).toBe(at("how-much"));
});

test("the last line of a list gives way a little and stays", async () => {
  const app = await mountPlaces(at("check-bill"), learned);
  await expect.element(heading("The bill, please.")).toBeVisible();
  await expectBeside("before", "How much is this?");
  finger("pointerdown", { x: 300 });
  finger("pointermove", { x: 280 });
  finger("pointermove", { x: 100 });
  expect(shift()).toBe(-36);
  finger("pointerup", { x: 100, after: 200 });
  await expect.poll(shift).toBe(0);
  expect(app.address()).toBe(at("check-bill"));
});

test("a swipe stops the sound, and the next line waits in silence", async () => {
  const app = await between();
  await key("Play: How much is this?").click();
  await expect.poll(() => app.audio.started).toHaveLength(1);
  finger("pointerdown", { x: 300 });
  finger("pointermove", { x: 280 });
  finger("pointermove", { x: 100 });
  finger("pointerup", { x: 100, after: 200 });
  await expect.element(heading("The bill, please.")).toBeVisible();
  expect(app.audio.stops).toBeGreaterThan(0);
  expect(app.audio.started).toHaveLength(1);
});

const learned = { learned: ["not-spicy", "how-much", "check-bill"] };

/** A phrase with one before it and one after it in the list. */
async function between(): Promise<MountedApp> {
  const app = await mountPlaces(at("how-much"), learned);
  await expect.element(heading("How much is this?")).toBeVisible();
  await expectBeside("before", "Not spicy, please.");
  await expectBeside("after", "The bill, please.");
  return app;
}

function at(id: string): string {
  return `${phrase(id)}?list=learned`;
}

interface FingerPlace {
  x: number;
  y?: number;
  /** How long, in ms, after the event before it. */
  after?: number;
}

let clock = 0;

function finger(type: string, { x, y = 300, after = 100 }: FingerPlace): void {
  clock += after;
  const event = new PointerEvent(type, {
    bubbles: true,
    isPrimary: true,
    pointerId: 1,
    clientX: x,
    clientY: y,
  });
  Object.defineProperty(event, "timeStamp", { value: clock });
  track().dispatchEvent(event);
}

function track(): HTMLElement {
  const element = document.querySelector('[data-slot="phrase-swipe"]');
  if (!(element instanceof HTMLElement)) throw new Error("no phrase to swipe");
  return element;
}

function shift(): number {
  return new DOMMatrixReadOnly(getComputedStyle(track()).transform).m41;
}

function heading(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}
