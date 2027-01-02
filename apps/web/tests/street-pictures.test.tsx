import { designTokensCss } from "@streetthai/ui";
import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { Drawing } from "../src/features/street-pictures/drawing.tsx";
import { Gecko } from "../src/features/street-pictures/gecko.tsx";
import {
  geckoFiles,
  geckoSizes,
  streetPictureFiles,
  streetPictureSizes,
  streetThingFiles,
} from "../src/features/street-pictures/pictures/files.ts";
import { StreetPicture } from "../src/features/street-pictures/street-picture.tsx";
import globalCss from "../src/styles.css?inline";
import { channelsOf, loaded, paintedAt, shownUse } from "./painted-picture.ts";
import { boxOf } from "./screen-checks.ts";

const unmounts: (() => void)[] = [];

beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
});

beforeEach(async () => {
  await page.viewport(390, 844);
});

afterEach(() => {
  for (const unmount of unmounts.splice(0)) unmount();
  document.documentElement.classList.remove("dark");
});

const streetPictures = Object.entries(streetPictureFiles).flatMap(([name, files]) =>
  Object.keys(files).map((format) => ({ name, format, size: sizeIn(streetPictureSizes, format) })),
);
const scenes = streetPictures.filter(({ format }) => format === "tile");
const geckos = Object.entries(geckoFiles).flatMap(([place, files]) =>
  Object.keys(files).map((mood) => ({ place, mood, size: sizeIn(geckoSizes, place) })),
);

test.each(["light", "dark"])(
  "every picture and the gecko come in each format, at their size, when the page is %s",
  async (theme) => {
    mount(
      <div className={theme}>
        {streetPictures.map(({ name, format }) => (
          <AnyStreetPicture key={`${name} ${format}`} name={name} format={format} />
        ))}
        {geckos.map(({ place, mood }) => (
          <AnyGecko key={`${place} ${mood}`} place={place} mood={mood} />
        ))}
      </div>,
    );
    const shown = pictures();
    await Promise.all(shown.map(shownUse).map(loaded));
    expect(shown.map(boxOf).map(({ width, height }) => ({ width, height }))).toEqual(
      [...streetPictures, ...geckos].map(({ size }) => size),
    );
    expect(shown.filter((picture) => picture.getAttribute("aria-hidden") !== "true")).toEqual([]);
  },
);

test("the same file is painted in the colours of the theme, and follows a change at once", async () => {
  mount(<Gecko place="wall" mood="asks" />);
  const [gecko] = pictures();
  if (gecko === undefined) throw new Error("there is no gecko");
  const wall = [0.02, 0.5] as const;
  expect(await paintedAt(gecko, ...wall)).toEqual(channelsOf("#9fd2da"));
  document.documentElement.classList.add("dark");
  expect(await paintedAt(gecko, ...wall)).toEqual(channelsOf("#173e55"));
});

test("a movable picture shows at once, and then its parts stand in the page, in the colours of the theme", async () => {
  mount(<Gecko place="wall" mood="asks" isMovable />);
  const [gecko] = pictures();
  expect(gecko?.querySelectorAll("use")).toHaveLength(1);
  await expect.poll(() => gecko?.querySelectorAll('[data-part="eyes"]').length).toBe(1);
  expect(gecko?.querySelectorAll("use")).toHaveLength(0);
  const wall = gecko?.querySelector("rect");
  if (!wall) throw new Error("the wall is not in the page");
  expect(getComputedStyle(wall).fill).toBe("rgb(159, 210, 218)");
  document.documentElement.classList.add("dark");
  expect(getComputedStyle(wall).fill).toBe("rgb(23, 62, 85)");
});

test("the small wall is bare until the story puts something on it, also two things at a time", async () => {
  const showNext = mount(<Gecko place="wall-small" mood="asks" />);
  const [gecko] = pictures();
  if (gecko === undefined) throw new Error("there is no gecko");
  const [envelope, oranges] = [[0.415, 0.735] as const, [0.792, 0.733] as const];
  expect(await paintedAt(gecko, ...envelope)).not.toEqual(channelsOf("#ffffff"));
  expect(await paintedAt(gecko, ...oranges)).toEqual(channelsOf("#506e98"));
  showNext(<Gecko place="wall-small" mood="asks" things={["envelope", "oranges"]} />);
  expect(await paintedAt(gecko, ...envelope)).toEqual(channelsOf("#ffffff"));
  expect(await paintedAt(gecko, ...oranges)).toEqual(channelsOf("#f0973c"));
});

test.each([
  ["envelope", "envelope", 1],
  ["suitcase", "suitcase", 1],
  ["oranges", "oranges", 1],
  ["bag", "bag", 1],
  ["two-bags", "bag", 2],
  ["three-bags", "bag", 3],
  ["fan", "blades", 1],
  ["four-fans", "blades", 4],
  ["book", "book", 1],
  ["four-books", "book", 4],
  ["pot", "lid", 1],
  ["four-pots", "lid", 4],
  ["ice-bucket", "bucket", 1],
  ["two-plates", "plate", 2],
] as const)("%s on the wall can move, and so can the gecko", async (thing, part, count) => {
  mount(<Gecko place="wall-small" mood="sure" things={[thing]} isMovable />);
  const [gecko] = pictures();
  await expect.poll(() => gecko?.querySelectorAll("use").length).toBe(0);
  expect(gecko?.querySelectorAll(`[data-part="${part}"]`)).toHaveLength(count);
  expect(gecko?.querySelectorAll('[data-part="eyes"]')).toHaveLength(1);
});

test("a street is as it always is until the story puts something there, and the box stands before the bus", async () => {
  const showNext = mount(<StreetPicture name="trips/bus-station" format="tile" />);
  const [station] = pictures();
  if (station === undefined) throw new Error("there is no bus station");
  const [sky, box] = [[0.28, 0.15] as const, [0.415, 0.634] as const];
  expect(await paintedAt(station, ...sky)).toEqual(channelsOf("#e0e9f5"));
  showNext(<StreetPicture name="trips/bus-station" format="tile" things={["box", "bus"]} />);
  expect(await paintedAt(station, ...sky)).toEqual(channelsOf("#e2583e"));
  expect(await paintedAt(station, ...box)).toEqual(channelsOf("#d3a368"));
});

test("it is evening in a picture of a light page when the story says so, also on what the story puts there", async () => {
  const showNext = mount(<StreetPicture name="stall/closed" format="tile" />);
  const [stall] = pictures();
  if (stall === undefined) throw new Error("there is no stall");
  const [wall, fan] = [[0.02, 0.5] as const, [0.476, 0.935] as const];
  expect(await paintedAt(stall, ...wall)).toEqual(channelsOf("#f8e3e2"));
  showNext(<StreetPicture name="stall/closed" format="tile" things={["three-fans"]} isEvening />);
  expect(await paintedAt(stall, ...wall)).toEqual(channelsOf("#4b2739"));
  expect(await paintedAt(stall, ...fan)).toEqual(channelsOf("#7f6aa6"));
});

test("everything that the story puts into a street can move", async () => {
  const files = Object.entries(streetThingFiles).flatMap(([scene, things]) =>
    Object.entries(things).map(([thing, file]) => ({ name: `${scene} ${thing}`, file })),
  );
  const drawing = { size: streetPictureSizes.tile, slot: "street-picture", className: "" };
  mount(files.map(({ name, file }) => <Drawing key={name} {...drawing} file={file} isMovable />));
  const shown = pictures();
  await Promise.all(shown.map(partsIn));
  const parts = shown.map((picture) =>
    [...picture.querySelectorAll("[data-part]")].map((part) => part.getAttribute("data-part")),
  );
  expect(Object.fromEntries(files.map(({ name }, index) => [name, parts[index]]))).toEqual({
    "ploy/desk lunch-eaten": ["lunch-eaten"],
    "ploy/desk lunch-open": ["lunch-open"],
    "ride/motorbike box": ["box"],
    "ride/motorbike box-open": ["small-helmet", "box"],
    "ride/motorbike box-with-ticket": ["box", "ticket"],
    "ride/motorbike box-in-basket": ["box"],
    "ride/motorbike power-out": ["lamp", "headlight"],
    "ride/traffic food-box": ["food-box"],
    "stall/dinner pies": ["pie", "pie", "pie"],
    "stall/dinner empty-chair": ["empty-chair"],
    "stall/dinner power-out": ["candle", "flame"],
    "stall/closed three-fans": ["blades", "blades", "blades"],
    "trips/bus-station bus": ["bus", "tea"],
    "trips/bus-station helmet": ["helmet"],
    "trips/bus-station box": ["box"],
  });
});

test("every scene and every gecko has parts that can move", async () => {
  mount(
    <>
      {scenes.map(({ name, format }) => (
        <AnyStreetPicture key={name} name={name} format={format} isMovable />
      ))}
      {geckos.map(({ place, mood }) => (
        <AnyGecko key={`${place} ${mood}`} place={place} mood={mood} isMovable />
      ))}
    </>,
  );
  const shown = pictures();
  expect(shown).toHaveLength(scenes.length + geckos.length);
  await Promise.all(shown.map(partsIn));
});

test("the gecko keeps his face until the next one is there, so he never vanishes between two moods", async () => {
  const showNext = mount(<Gecko place="picture" mood="asks" isMovable />);
  const [gecko] = pictures();
  const face = () => gecko?.querySelector('[data-part="head"]')?.innerHTML;
  await expect.poll(face).toBeDefined();
  const asks = face();
  showNext(<Gecko place="picture" mood="asleep" isMovable />);
  expect(face()).toBe(asks);
  await expect.poll(face).not.toBe(asks);
  expect(face()).toBeDefined();
});

test("when the next drawing does not come, the old one does not stay in its place", async () => {
  const drawing = { size: geckoSizes.picture, slot: "gecko", className: "", isMovable: true };
  const showNext = mount(<Drawing {...drawing} file={geckoFiles.picture.asks} />);
  const [gecko] = pictures();
  await expect.poll(() => gecko?.querySelectorAll('[data-part="head"]').length).toBe(1);
  showNext(<Drawing {...drawing} file="/no-such-drawing.svg" />);
  await expect.poll(() => gecko?.querySelectorAll('[data-part="head"]').length).toBe(0);
  expect(gecko?.querySelector("use")?.getAttribute("href")).toBe("/no-such-drawing.svg#picture");
});

test("the page of the server has the picture already, without any code of the app", () => {
  const html = renderToString(<StreetPicture name="stall/dinner" format="tile" isMovable />);
  expect(html).toContain(`<use href="${streetPictureFiles["stall/dinner"].tile}#picture"`);
});

test("a picture has the corners it is drawn for, and another size from its place keeps its shape", () => {
  mount(
    <div style={{ width: 82 }}>
      <StreetPicture name="trips/sea" format="tile" className="h-auto w-full" />
    </div>,
  );
  const [picture] = pictures();
  if (picture === undefined) throw new Error("there is no picture");
  expect(boxOf(picture)).toMatchObject({ width: 82, height: 56 });
  expect(getComputedStyle(picture).borderRadius).toBe("20px");
});

interface AnyStreetPictureProps {
  readonly name: string;
  readonly format: string;
  readonly isMovable?: boolean;
}

function AnyStreetPicture({ name, format, isMovable = false }: AnyStreetPictureProps) {
  if (!isKeyOf(streetPictureFiles, name) || !isKeyOf(streetPictureFiles[name], format)) {
    throw new Error(`there is no ${name} in ${format}`);
  }
  return <StreetPicture name={name} format={format} isMovable={isMovable} />;
}

interface AnyGeckoProps {
  readonly place: string;
  readonly mood: string;
  readonly isMovable?: boolean;
}

function AnyGecko({ place, mood, isMovable = false }: AnyGeckoProps) {
  if (!isKeyOf(geckoFiles, place) || !isKeyOf(geckoFiles[place], mood)) {
    throw new Error(`there is no gecko who ${mood} in ${place}`);
  }
  return <Gecko place={place} mood={mood} isMovable={isMovable} />;
}

function isKeyOf<T extends object>(object: T, key: PropertyKey): key is keyof T {
  return key in object;
}

interface Size {
  readonly width: number;
  readonly height: number;
}

function sizeIn(sizes: Readonly<Record<string, Size>>, name: string): Size {
  const size = sizes[name];
  if (size === undefined) throw new Error(`${name} has no size`);
  return size;
}

/** Returns what shows another screen in the same place. */
function mount(screen: ReactNode): (next: ReactNode) => void {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const show = (next: ReactNode) => flushSync(() => root.render(next));
  show(screen);
  unmounts.push(() => {
    root.unmount();
    container.remove();
  });
  return show;
}

function pictures(): readonly Element[] {
  return [...document.querySelectorAll('[data-slot="street-picture"], [data-slot="gecko"]')];
}

/** Resolves when the drawing stands in the page. Only the time limit of the test ends a longer wait. */
async function partsIn(picture: Element): Promise<void> {
  const isThere = () => picture.querySelector("[data-part]") !== null;
  if (isThere()) return;
  await new Promise<void>((resolve) => {
    const observer = new MutationObserver(() => {
      if (!isThere()) return;
      observer.disconnect();
      resolve();
    });
    observer.observe(picture, { childList: true, subtree: true });
  });
}
