import { createContentCatalog, libraryFrom } from "@streetthai/content";
import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { boxOf, settle } from "./screen-checks.ts";
import { topicOf } from "./topic-library.ts";
import { zoomText } from "./zoom-text.ts";

const content = createContentCatalog(
  "internal",
  libraryFrom([
    topicOf({ id: "greetings", access: "free", scenes: { meet: ["how-much", "takeaway"] } }),
    topicOf({ id: "not-drawn", access: "free", scenes: { pay: ["pay-cash"] } }),
    topicOf({ id: "shopping", access: "pass", scenes: { stall: ["pay-by-card"] } }),
  ]),
);

useAppPage("topic-pictures-test");

beforeEach(async () => {
  await page.viewport(390, 844);
});

test("on a phone every Topic in the list has its small picture, a locked one too", async () => {
  await open("/phrases");
  expect(pictures().map(sizeOf)).toEqual([56, 56, 56]);
  expect(pictures().map(drawingOf)).toEqual(["small", undefined, "small"]);
});

test("a Topic whose picture is not drawn yet has a plain coloured square", async () => {
  await open("/topics/not-drawn");
  const [picture] = pictures();
  if (picture === undefined) throw new Error("the Topic has no square");
  expect(sizeOf(picture)).toBe(112);
  expect(picture.childElementCount).toBe(0);
  expect(getComputedStyle(picture).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
});

test("a Topic and Home show the large drawing on a phone", async () => {
  const app = await open("/topics/greetings");
  expect(pictures().map(sizeOf)).toEqual([112]);
  expect(pictures().map(drawingOf)).toEqual(["large"]);
  await app.router.navigate({ to: "/" });
  await expect.element(page.getByRole("heading", { name: "The Scene meet" })).toBeVisible();
  expect(pictures().map(drawingOf)).toEqual(["large"]);
});

test("on a desktop the list has small pictures and the open Topic a large one", async () => {
  await page.viewport(1440, 900);
  await open("/topics/greetings");
  expect(pictures().map(sizeOf).toSorted()).toEqual([160, 44, 44, 44]);
  expect(
    pictures()
      .filter((picture) => drawingOf(picture) === "large")
      .map(sizeOf),
  ).toEqual([160]);
});

test("a screen reader hears the title of a Topic and no picture", async () => {
  await open("/phrases");
  for (const picture of pictures()) expect(picture.getAttribute("aria-hidden")).toBe("true");
  await expect
    .element(page.getByRole("link", { name: "The Topic greetings, 2 phrases", exact: true }))
    .toBeVisible();
});

test("the browser paints the file in the colours of the theme", async () => {
  await open("/topics/greetings");
  const [picture] = pictures();
  if (picture === undefined) throw new Error("the Topic has no picture");
  for (const theme of ["light", "dark"]) {
    document.documentElement.classList.toggle("dark", theme === "dark");
    await settle(page.getByRole("main").element());
    const ground = getComputedStyle(document.documentElement).getPropertyValue("--picture-blue");
    await expect.poll(() => paintedAt(picture, 0.15, 0.2)).toEqual(channelsOf(ground));
  }
});

test("with very large text the title takes the place of the picture in the list", async () => {
  await page.viewport(360, 640);
  await zoomText(2);
  await open("/phrases");
  expect(pictures().map(sizeOf)).toEqual([0, 0, 0]);
});

async function open(path: string) {
  const app = await mountApp(path, { content });
  await expect.element(page.getByRole("main")).toBeVisible();
  await expect.poll(() => pictures().length).toBeGreaterThan(0);
  return app;
}

function pictures(): readonly Element[] {
  return [...document.querySelectorAll('[data-slot="topic-picture"]')];
}

function sizeOf(picture: Element): number {
  const { width, height } = boxOf(picture);
  expect(width).toBe(height);
  return width;
}

function drawingOf(picture: Element): string | undefined {
  return picture.querySelector("use")?.getAttribute("href")?.split("#")[1];
}

/** The colour on the screen at a part of the way across and down the picture. */
async function paintedAt(picture: Element, across: number, down: number) {
  const base64 = await page.screenshot({ element: picture, save: false });
  const bytes = Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0));
  const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
  const context = new OffscreenCanvas(image.width, image.height).getContext("2d");
  if (context === null) throw new Error("no canvas");
  context.drawImage(image, 0, 0);
  const at = [Math.round(image.width * across), Math.round(image.height * down)] as const;
  return [...context.getImageData(...at, 1, 1).data].slice(0, 3);
}

function channelsOf(hex: string): readonly number[] {
  return [...hex.matchAll(/[0-9a-f]{2}/g)].map(([pair]) => Number.parseInt(pair, 16));
}
