import { renderToStaticMarkup } from "react-dom/server";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { Shelf } from "../src/features/shelf/shelf.tsx";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { setMotion } from "./moving-pictures-harness.tsx";
import { mountPlaces } from "./places-device.ts";
import { boxOf, soundBegins } from "./screen-checks.ts";
import { holdAnimations } from "./stepped-motion.ts";

useAppPage("shelf-test", [360, 640]);

const taught = ["too-spicy", "lets-go", "dont-eat-pork"];

test("the cat sleeps on the shelf and nothing moves, and the own lines stand under it on a small phone", async () => {
  await allowMotion();
  await mountPlaces(where.phrases, { taught });
  await expect.poll(sleeps).toBe(true);
  expect(moving()).toEqual([]);
  const first = boxOf(play("It's a bit too spicy.").element());
  const bar = boxOf(page.getByRole("link", { name: "My days" }).element());
  expect(first.bottom).toBeLessThan(bar.top);
  expect(boxOf(shelf()).height).toBe(118);
});

test("the cat is there before the code of the shelf has loaded, so a line that plays early finds no empty box", () => {
  expect(renderToStaticMarkup(<Shelf />)).toContain('data-slot="sleeping-cat"');
});

test("a small word waits for the voice and acts after it, and another tap ends it at once", async () => {
  await allowMotion();
  await holdAnimations();
  const app = await mountPlaces(where.phrases, { taught });
  await expect.poll(sleeps).toBe(true);
  await play("It's a bit too spicy.").click();
  await expect.poll(sign).toBe("too-much waits");
  expect(moving()).toEqual([]);
  await soundBegins(app.audio);
  expect(sign()).toBe("too-much waits");
  app.audio.finish();
  await expect.poll(sign).toBe("too-much acts");
  expect(moving()).not.toEqual([]);
  await play("It's a bit too spicy.").click();
  await expect.poll(sign).toBe("too-much waits");
  expect(moving()).toEqual([]);
});

test("a second tap stops the line, and the cat sleeps again", async () => {
  const app = await mountPlaces(where.phrases, { taught });
  await expect.poll(sleeps).toBe(true);
  await play("It's a bit too spicy.").click();
  await expect.poll(sleeps).toBe(false);
  await play("It's a bit too spicy.").click();
  await expect.poll(sleeps).toBe(true);
  expect(app.audio.started).toHaveLength(1);
});

test("a line without a small word shows its Moving Picture, and one about what somebody can't eat shows nothing", async () => {
  await allowMotion();
  await holdAnimations();
  const app = await mountPlaces(where.phrases, { taught });
  await play("Let's go!").click();
  await expect.poll(() => picture()?.getAttribute("data-picture")).toBe("word-do-go");
  expect(picture()?.querySelector("[data-step]")?.getAttribute("data-step")).toBe("0");
  app.audio.finish();
  await expect.poll(() => picture()?.querySelector('[data-step="1"]')).not.toBeNull();
  expect(moving()).not.toEqual([]);
  await play("I don't eat pork.").click();
  await expect.poll(sleeps).toBe(true);
  app.audio.finish();
  await expect.element(play("I don't eat pork.")).toHaveAttribute("aria-pressed", "false");
  expect(sleeps()).toBe(true);
  expect(moving()).toEqual([]);
});

test("with less motion one still picture stands there from the start", async () => {
  const app = await mountPlaces(where.phrases, { taught });
  await play("It's a bit too spicy.").click();
  await expect.poll(sign).toBe("too-much still");
  app.audio.finish();
  await expect.element(play("It's a bit too spicy.")).toHaveAttribute("aria-pressed", "false");
  expect(sign()).toBe("too-much still");
  expect(moving()).toEqual([]);
});

test("the shelf makes room for the search", async () => {
  await mountPlaces(where.phrases, { taught });
  await expect.poll(sleeps).toBe(true);
  await page.getByRole("searchbox").click();
  await expect.poll(() => document.querySelector("[data-slot=shelf]")).toBeNull();
});

const play = (meaning: string) => page.getByRole("button", { name: `Play: ${meaning}` });

async function allowMotion(): Promise<void> {
  onTestFinished(async () => {
    await setMotion("reduce");
  });
  await setMotion("no-preference");
}

function shelf(): Element {
  const element = document.querySelector("[data-slot=shelf]");
  if (element === null) throw new Error("no shelf");
  return element;
}

function sleeps(): boolean {
  return shelf().querySelector("[data-slot=sleeping-cat]") !== null;
}

function sign(): string | undefined {
  const drawn = shelf().querySelector("[data-sign]");
  const pose = drawn?.parentElement?.getAttribute("data-pose");
  return drawn === null ? undefined : `${drawn.getAttribute("data-sign")} ${pose}`;
}

function picture(): Element | null {
  return shelf().querySelector("[data-slot=shelf-picture]");
}

function moving(): readonly Animation[] {
  return shelf()
    .getAnimations({ subtree: true })
    .filter((one) => one instanceof CSSAnimation && one.animationName !== "cat-tail");
}
