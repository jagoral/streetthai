import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import {
  finishMovements,
  movements,
  open,
  picture,
  playAll,
  rowOf,
  say,
  setMotion,
  slides,
  stage,
  step,
  useMovingPictures,
  word,
  wordNumber,
  wordsIn,
} from "./moving-pictures-harness.tsx";
import {
  boxOf,
  expectNoOverlap,
  framesPassed,
  pressButton,
  type PageSize,
} from "./screen-checks.ts";
import { holdAnimations } from "./stepped-motion.ts";

/** The smallest phone, the usual phone and the smallest laptop, where a row has the least room. */
const rowSizes: readonly PageSize[] = [
  [320, 640],
  [390, 844],
  [1024, 768],
];
/** The smallest phone and the lowest laptop, where the whole screen of a word has the least room. */
const stageSizes: readonly PageSize[] = [
  [320, 640],
  [1024, 600],
];

export interface MoreChecks {
  readonly rows?: readonly PageSize[];
  readonly stages?: readonly PageSize[];
  /** Whether nothing in the drawings but the ground may reach past the sides of the picture. */
  readonly staysInFrame?: boolean;
}

/**
 * What each set of moving pictures must keep with its own words and pictures. Every set has a test file that
 * calls this, so the files share the machines of CI. The larger pages are the same for all sets, so only the set
 * with the longest words measures them too, as `more`.
 */
export function checkMovingSet(id: string, more: MoreChecks = {}): void {
  useMovingPictures(`moving-set-${id}-test`);

  test("every picture stands until the voice, moves in both steps, and rests in the end", async () => {
    await setMotion("no-preference");
    const app = await open({}, id);
    await holdAnimations();
    const cut: string[] = [];
    for (const { meaning } of wordsIn(id)) {
      for (const wanted of ["1", "2"]) {
        const clips = app.audio.started.length;
        if (wanted === "1") await word(meaning).click();
        else await pressButton(word(meaning));
        await expect.poll(() => app.audio.started.length).toBe(clips + 1);
        app.audio.setClipTime({ position: 0.02, length: 0.8 });
        await expect.poll(step).toBe(wanted);
        expect(movements(), `${meaning}, step ${wanted}`).not.toEqual([]);
        finishMovements();
        for (const slide of slides()) slide.finish();
        await framesPassed();
        expect(movements(), `${meaning}, step ${wanted}`).toEqual([]);
        if (more.staysInFrame) cut.push(...cutShapes(meaning));
        await say(app, meaning);
      }
    }
    expect(cut).toEqual([]);
  });

  test.each([...stageSizes, ...(more.stages ?? [])])(
    "at %i x %i every word of the stage is whole at one size, with nothing to scroll",
    async (width, height) => {
      await page.viewport(width, height);
      const app = await open({}, id);
      await playAll().click();
      const sizes = new Set<string | null | undefined>();
      for (const [index] of wordsIn(id).entries()) {
        await expect.poll(() => app.audio.started.length).toBe(index + 1);
        await expect.element(wordNumber(index + 1, wordsIn(id).length)).toBeVisible();
        const popup = stage().element();
        expect(popup.scrollHeight).toBeLessThanOrEqual(popup.clientHeight);
        expect(popup.scrollWidth).toBeLessThanOrEqual(popup.clientWidth);
        const thai = popup.querySelector('[data-slot="tone-syllables"]');
        sizes.add(thai?.getAttribute("data-size"));
        app.audio.finish();
      }
      expect(sizes.size).toBe(1);
    },
  );

  test.each([...rowSizes, ...(more.rows ?? [])])(
    "at %i x %i an open row shows its picture and its word whole at one size, and covers nothing",
    async (width, height) => {
      await page.viewport(width, height);
      const app = await open({}, id);
      const sizes: (string | null | undefined)[] = [];
      const changes = keepSizeChanges();
      for (const { meaning } of wordsIn(id)) {
        await pressButton(word(meaning));
        await expect.poll(() => app.audio.started.length).toBe(sizes.length + 1);
        await say(app, meaning);
        expectWhole(meaning, [width, height]);
        sizes.push(rowOf(meaning).querySelector(openLine)?.getAttribute("data-size"));
        await new Promise(requestAnimationFrame);
      }
      await framesPassed();
      expect(sizes).toEqual(wordsIn(id).map(() => "long"));
      expect(changes).toEqual([]);
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
    },
  );
}

const openLine = '.open-word-thai [data-slot="tone-syllables"]';

/** Keeps each size that the word of an open row gives up, however short it had it, until the test ends. */
function keepSizeChanges(): readonly string[] {
  const changes: string[] = [];
  const observer = new MutationObserver((records) => {
    for (const { target, oldValue } of records) {
      if (target instanceof Element && target.matches(openLine)) {
        changes.push(`${target.textContent}: ${oldValue}`);
      }
    }
  });
  observer.observe(document.body, {
    subtree: true,
    attributeFilter: ["data-size"],
    attributeOldValue: true,
  });
  onTestFinished(() => observer.disconnect());
  return changes;
}

/** The shapes that the left or the right edge of the picture cuts. The ground may go on past both. */
function cutShapes(meaning: string): string[] {
  const drawing = rowOf(meaning).querySelector(`${picture} svg`);
  if (drawing === null) throw new Error("a row without its drawing");
  const frame = boxOf(drawing);
  return [...drawing.querySelectorAll("path, rect, circle, ellipse")]
    .filter((shape) => shape.checkVisibility({ opacityProperty: true }))
    .filter((shape) => {
      const { left, right } = boxOf(shape);
      const isGround = left < frame.left && right > frame.right;
      const isCut = left < frame.left - 1 || right > frame.right + 1;
      return isCut && !isGround;
    })
    .map((shape) => shape.outerHTML);
}

function expectWhole(meaning: string, [width, height]: PageSize): void {
  const row = rowOf(meaning);
  const [english, drawn, thai] = [".word-lanes-english span", picture, ".open-word-thai"].map(
    (part) => row.querySelector(part),
  );
  if (!english || !drawn || !thai) throw new Error("a row without its parts");
  const ground = boxOf(row);
  const seen = boxOf(drawn);
  const wide = ground.right - ground.left;
  const isBeside = width >= 1024 && row.querySelector('[data-slot="tone-twins"]') !== null;
  const room = isBeside ? Math.min(272, wide - 196, wide * 0.6) : Math.min(wide, height * 0.58);
  expect(seen.right - seen.left).toBeCloseTo(room, 0);
  expectNoOverlap([english, thai, drawn]);
  expect(boxOf(thai).bottom).toBeLessThanOrEqual(ground.bottom);
  expect(boxOf(thai).right).toBeLessThanOrEqual(ground.right);
  expect(row.querySelector(".word-lanes-thai")?.checkVisibility({ visibilityProperty: true })).toBe(
    false,
  );
  const foot = document.querySelector('[data-slot="screen-footer"]')?.getBoundingClientRect();
  expect(ground.bottom).toBeLessThanOrEqual((foot?.top ?? height) + 1);
  expect(ground.top).toBeGreaterThanOrEqual(0);
}
