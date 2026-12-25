import { designTokens } from "@streetthai/ui";
import { afterEach, expect, test } from "vitest";
import { offerLaunchImages, type LaunchPage } from "../src/lib/launch-image.ts";
import { rgb } from "./screen-checks.ts";

const startupImages = 'link[rel="apple-touch-startup-image"]';
const capable = 'meta[name="apple-mobile-web-app-capable"][content="yes"]';

afterEach(() => {
  for (const tag of document.querySelectorAll(`${startupImages}, ${capable}`)) tag.remove();
});

test("Safari on an iPhone gets a light and a dark launch image of its exact size, once", async () => {
  offerLaunchImages(phone({ standalone: false, maxTouchPoints: 5 }));
  offerLaunchImages(phone({ standalone: false, maxTouchPoints: 5 }));

  expect(document.querySelectorAll(capable)).toHaveLength(1);
  const links = [...document.querySelectorAll<HTMLLinkElement>(startupImages)];
  expect(links.map(({ media }) => media)).toEqual([
    "(prefers-color-scheme: light)",
    "(prefers-color-scheme: dark)",
  ]);
  for (const [index, theme] of (["light", "dark"] as const).entries()) {
    const image = new Image();
    image.src = links[index]?.href ?? "";
    await image.decode();
    expect([image.naturalWidth, image.naturalHeight]).toEqual([1206, 2622]);
    const { background, brandRed } = designTokens[theme].color;
    expect(colorAt(image, 0, 0)).toBe(rgb(background));
    const toBall = ((34.98 - 60) * 112 * 3) / 88;
    expect(colorAt(image, 603 + toBall, 1311 + ((42.04 - 58) * 112 * 3) / 88)).toBe(rgb(brandRed));
  }
});

test.each([
  { name: "the installed app", navigator: { standalone: true, maxTouchPoints: 5 } },
  { name: "Safari on a Mac", navigator: { standalone: false, maxTouchPoints: 0 } },
  { name: "Android", navigator: { maxTouchPoints: 5 } },
])("$name gets no launch image", ({ navigator }) => {
  offerLaunchImages(phone(navigator));
  expect(document.querySelectorAll(`${startupImages}, ${capable}`)).toHaveLength(0);
});

function phone(navigator: LaunchPage["navigator"]): LaunchPage {
  return { document, navigator, screen: { width: 402, height: 874 }, devicePixelRatio: 3 };
}

function colorAt(image: HTMLImageElement, x: number, y: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("no canvas");
  context.drawImage(image, -Math.round(x), -Math.round(y));
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
  return `rgb(${red}, ${green}, ${blue})`;
}
