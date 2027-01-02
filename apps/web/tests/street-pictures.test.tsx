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
  const [envelope, oranges] = [[0.415, 0.735] as const, [0.801, 0.786] as const];
  expect(await paintedAt(gecko, ...envelope)).toEqual(channelsOf("#f0f2cb"));
  expect(await paintedAt(gecko, ...oranges)).toEqual(channelsOf("#2d607e"));
  showNext(<Gecko place="wall-small" mood="asks" things={["envelope", "oranges"]} />);
  expect(await paintedAt(gecko, ...envelope)).toEqual(channelsOf("#ffffff"));
  expect(await paintedAt(gecko, ...oranges)).toEqual(channelsOf("#f5983f"));
});

test.each([
  ["envelope", "envelope", 1],
  ["suitcase", "suitcase", 1],
  ["oranges", "oranges", 1],
  ["bag", "bag", 1],
  ["two-bags", "bag", 2],
  ["three-bags", "bag", 3],
] as const)("%s on the wall can move, and so can the gecko", async (thing, part, count) => {
  mount(<Gecko place="wall-small" mood="sure" things={[thing]} isMovable />);
  const [gecko] = pictures();
  await expect.poll(() => gecko?.querySelectorAll("use").length).toBe(0);
  expect(gecko?.querySelectorAll(`[data-part="${part}"]`)).toHaveLength(count);
  expect(gecko?.querySelectorAll('[data-part="eyes"]')).toHaveLength(1);
});

test("every wide scene and every gecko has parts that can move", async () => {
  mount(
    <>
      {streetPictures
        .filter(({ format }) => format === "wide")
        .map(({ name, format }) => (
          <AnyStreetPicture key={name} name={name} format={format} isMovable />
        ))}
      {geckos.map(({ place, mood }) => (
        <AnyGecko key={`${place} ${mood}`} place={place} mood={mood} isMovable />
      ))}
    </>,
  );
  const shown = pictures();
  expect(shown).toHaveLength(21 + geckos.length);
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
  const html = renderToString(<StreetPicture name="stall/dinner" format="wide" isMovable />);
  expect(html).toContain(`<use href="${streetPictureFiles["stall/dinner"].wide}#picture"`);
});

test("a picture has the corners it is drawn for, and another size from its place keeps its shape", () => {
  mount(
    <div style={{ width: 171 }}>
      <StreetPicture name="trips/sea" format="wide" className="h-auto w-full" />
    </div>,
  );
  const [picture] = pictures();
  if (picture === undefined) throw new Error("there is no picture");
  expect(boxOf(picture)).toMatchObject({ width: 171, height: 84 });
  expect(getComputedStyle(picture).borderRadius).toBe("26px");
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
