import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { phoneTextScript } from "../src/lib/phone-text.ts";

test.each([
  ["at its usual size", 17, 1],
  ["at the top of the slider", 23, 23 / 17],
  ["that hides it", Number.NaN, 1],
])("an iPhone %s tells its text size before the first paint", (_size, font, scale) => {
  expect(ranOn({ fonts: [font] }).scales).toEqual([scale]);
});

test("a changed size is found when the Learner comes back, and not while they are away", () => {
  const phone = ranOn({ fonts: [17, 17, 23] });
  phone.show(true);
  expect([phone.scales, phone.resizes()]).toEqual([[1], 0]);
  phone.show(false);
  expect(phone.scales).toEqual([1]);
  phone.show(true);
  expect([phone.scales, phone.resizes()]).toEqual([[1, 23 / 17], 1]);
});

test("a browser that is not Safari on iOS, or does not know the font, keeps its size", () => {
  expect(ranOn({ fonts: [17], isIos: false }).scales).toEqual([]);
  expect(ranOn({ fonts: [17], knowsFont: false }).scales).toEqual([]);
});

/** A size in px would stay small on a phone with larger text. Only the large sample on the landing page may. */
test("no text of the app has a size or a line height in px", () => {
  const source = new URL("../src", import.meta.url).pathname;
  const inPx = readdirSync(source, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.(tsx?|css)$/.test(file))
    .flatMap((file) =>
      [
        ...readFileSync(join(source, file), "utf8").matchAll(
          /(?:text|leading)-\[[\d.]+px\]|(?:font-size|line-height): *[\d.]+px/g,
        ),
      ].map(([size]) => `${file} ${size}`),
    );
  expect(inPx).toEqual(
    [43, 54, 66].map((size) => `features/landing/landing-page.tsx text-[${size}px]`),
  );
});

interface FakePhone {
  /** The size of the system font, each time the script asks for it. */
  readonly fonts: readonly number[];
  readonly isIos?: boolean;
  readonly knowsFont?: boolean;
}

function ranOn({ fonts, isIos = true, knowsFont = true }: FakePhone) {
  const scales: number[] = [];
  const left = [...fonts];
  let resizes = 0;
  const listeners: (() => void)[] = [];
  const page = {
    hidden: false,
    documentElement: {
      append: () => {},
      style: { setProperty: (_name: string, scale: number) => scales.push(scale) },
    },
    createElement: () => ({ style: {}, remove: () => {} }),
    addEventListener: (_type: string, listener: () => void) => listeners.push(listener),
  };
  new Function(
    "document",
    "navigator",
    "CSS",
    "getComputedStyle",
    "dispatchEvent",
    phoneTextScript,
  )(
    page,
    isIos ? { standalone: false } : {},
    { supports: () => knowsFont },
    () => ({ fontSize: `${left.shift()}px` }),
    () => (resizes += 1),
  );
  return {
    scales,
    /** How often the page heard that the size of the window is new. */
    resizes: () => resizes,
    show: (isShown: boolean) => {
      page.hidden = !isShown;
      for (const listener of listeners) listener();
    },
  };
}
