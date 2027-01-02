import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { useAppPage } from "./app-harness.tsx";
import { OpenVisit } from "./first-visit-harness.tsx";
import { soupButtons, walkToEnd, type Walker } from "./first-visit-walk.ts";
import {
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  expectTextInside,
  expectWordsWhole,
  type PageSize,
} from "./screen-checks.ts";

useAppPage("first-visit-sizes-test", [390, 844]);

const red: Walker = { soup: "spicy", voice: "female" };
const pale: Walker = { soup: "mild", voice: "male" };

interface Look {
  readonly size: PageSize;
  readonly walker: Walker;
  readonly isDark?: boolean;
  readonly textSize?: string;
  readonly learned?: readonly string[];
}

const looks: Readonly<Record<string, Look>> = {
  "on a phone of 360 by 640, in the dark": { size: [360, 640], walker: pale, isDark: true },
  "at 200 percent text": { size: [390, 844], walker: pale, textSize: "200%" },
  "on a laptop": { size: [1280, 800], walker: red },
  "for somebody from the old app": {
    size: [390, 844],
    walker: pale,
    learned: ["thank-you", "not-spicy"],
  },
};

test.each(Object.entries(looks))(
  "every screen can be read and tapped %s",
  async (_, { size, walker, isDark = false, textSize, learned }) => {
    await page.viewport(...size);
    document.documentElement.classList.toggle("dark", isDark);
    if (textSize !== undefined) document.documentElement.style.fontSize = textSize;
    onTestFinished(() => {
      document.documentElement.style.removeProperty("font-size");
    });
    const visit = new OpenVisit({ learned, ...(learned && { polite: walker.voice }) });
    const screens: string[] = [];
    const look = () => {
      const { container } = visit;
      screens.push(visit.words());
      try {
        const words = container.querySelector('[data-slot="talk-middle"]') ?? container;
        expectNoHorizontalOverflow(words);
        expectTextInside(container);
        expectTargets(container);
        if (textSize === undefined) expectWordsWhole(container);
        expectReadable(words);
      } catch (error) {
        throw new Error(`At ${visit.visit?.step ?? "the soups"}`, { cause: error });
      }
    };
    if (learned === undefined) {
      await visit.until(() => visit.buttons().length > 2);
      look();
      await visit.press(soupButtons[walker.soup]);
    }
    await walkToEnd(visit, walker, look);
    expect(screens.length).toBeGreaterThan(12);
  },
);
