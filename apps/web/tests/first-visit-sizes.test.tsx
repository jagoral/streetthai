import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import desk from "../src/features/street-pictures/pictures/ploy-desk-tile.svg?raw";
import { streetPictureSizes } from "../src/features/street-pictures/pictures/files.ts";
import { useAppPage } from "./app-harness.tsx";
import { OpenVisit } from "./first-visit-harness.tsx";
import { soupButtons, walkToEnd, walkUntil, type Walker } from "./first-visit-walk.ts";
import { TalkPhone } from "./talk-phone.ts";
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
    const withBanana = new Set<string>();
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
        for (const frame of framesWithBanana(container, visit.visit?.step)) {
          expect(shareOfBananas(frame), "how much of the bananas can be seen").toBeGreaterThan(0.5);
          withBanana.add(visit.visit?.step ?? "");
        }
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
    expect([...withBanana]).toEqual(
      expect.arrayContaining(learned === undefined ? ["banana", "her-word"] : ["her-word"]),
    );
  },
);

test.each([red, pale])(
  "on a low phone every answer of a silent visit is in full view, $soup",
  async (walker) => {
    await page.viewport(360, 640);
    const phone = new TalkPhone();
    phone.open().switches.neverSpeak.set(true);
    const visit = new OpenVisit({ phone });
    await visit.press(soupButtons[walker.soup]);
    const withAnswers: string[] = [];
    const cut: string[] = [];
    await walkToEnd(visit, walker, () => {
      const step = visit.visit?.step ?? "";
      const answers = answersOn(visit);
      if (answers.length > 1) withAnswers.push(step);
      if (answers.some((one) => isCut(one, visit))) cut.push(step);
    });
    expect(withAnswers.length).toBeGreaterThan(8);
    expect(cut).toEqual([]);
  },
);

test("on a low phone every answer is still in full view after one that doesn't fit", async () => {
  await page.viewport(360, 640);
  const visit = new OpenVisit();
  await visit.press(soupButtons.mild);
  await walkUntil(visit, pale, "answer-her");
  await visit.press("I can't talk here");
  await visit.press(/^sà-wàt/);
  const answers = answersOn(visit);
  expect(answers).toHaveLength(3);
  expect(answers.filter((one) => isCut(one, visit))).toEqual([]);
});

test("an arrow stands over words that are out of sight, and brings them", async () => {
  await page.viewport(390, 844);
  const visit = new OpenVisit();
  await visit.press(soupButtons.mild);
  await walkUntil(visit, pale, "polite-word");
  const arrow = page.getByRole("button", { name: "Show more" });
  await expect.element(arrow).not.toBeInTheDocument();
  document.documentElement.style.fontSize = "200%";
  onTestFinished(() => {
    document.documentElement.style.removeProperty("font-size");
  });
  await arrow.click();
  await expect.element(arrow).not.toBeInTheDocument();
});

/** Cards, pictures, "This one" and the two buttons at the foot. */
function answersOn({ container }: OpenVisit): readonly Element[] {
  return [
    ...container.querySelectorAll(
      '[data-slot="answer-cards"] button, ul button:has([data-slot="banana"], [data-slot="soup"]), [data-form="choice"] button, [role="group"] button:last-child:not([aria-label])',
    ),
  ];
}

function isCut(answer: Element, { container }: OpenVisit): boolean {
  const middle = answer.closest('[data-slot="talk-middle"]') ?? container;
  const { bottom } = answer.getBoundingClientRect();
  return bottom > Math.min(window.innerHeight, middle.getBoundingClientRect().bottom);
}

/** Where the desk of Ploy has to show her bananas: while they are given, and on the answer "Your banana". */
function framesWithBanana(container: Element, step: string | undefined): readonly Element[] {
  const isGiven = step === "banana" || step === "say-thanks";
  return [
    ...container.querySelectorAll(`[data-slot="banana"]${isGiven ? ', [data-slot="place"]' : ""}`),
  ];
}

/** How much of the bananas stands inside the frame, and not behind the card or the button that leaves. From 0 to 1. */
function shareOfBananas(frame: Element): number {
  const picture = frame.querySelector('[data-slot="street-picture"]')?.getBoundingClientRect();
  const { left, right, top, bottom } = frame.getBoundingClientRect();
  if (picture === undefined) return 0;
  const over = [
    ...document.querySelectorAll('[data-slot="speaker-card"], [aria-label="Leave the talk"]'),
  ];
  const covers = over.map((one) => one.getBoundingClientRect());
  const steps = Array.from({ length: 20 }, (_, index) => (index + 0.5) / 20);
  const points = steps.flatMap((across) =>
    steps.map((down) => ({
      x: picture.left + picture.width * (bananas.x + bananas.width * across),
      y: picture.top + picture.height * (bananas.y + bananas.height * down),
    })),
  );
  const seen = points.filter(
    ({ x, y }) =>
      x > left &&
      x < right &&
      y > top &&
      y < bottom &&
      !covers.some((one) => x > one.left && x < one.right && y > one.top && y < one.bottom),
  );
  return seen.length / points.length;
}

/** Where the bananas lie on the drawing of the desk, as shares of its width and height. */
const bananas = placeOnDrawing("bananas");

function placeOnDrawing(part: string): DOMRect {
  const { width, height } = streetPictureSizes.tile;
  const host = document.createElement("div");
  host.innerHTML = desk.replace("<symbol", "<svg").replace("</symbol>", "</svg>");
  document.body.append(host);
  const file = host.querySelector("svg");
  file?.setAttribute("width", `${width}`);
  file?.setAttribute("height", `${height}`);
  const all = file?.getBoundingClientRect();
  const thing = host.querySelector(`[data-part="${part}"]`)?.getBoundingClientRect();
  host.remove();
  if (thing === undefined || all === undefined) throw new Error(`The desk has no ${part}`);
  return new DOMRect(
    (thing.x - all.x) / width,
    (thing.y - all.y) / height,
    thing.width / width,
    thing.height / height,
  );
}
