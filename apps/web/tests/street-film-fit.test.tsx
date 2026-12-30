import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { boxOf } from "./screen-checks.ts";
import { jumpTo, inScene, mountFilm, useStreetPage } from "./street-film-harness.tsx";

useStreetPage();

test.for([
  [320, 568],
  [375, 553],
] as const)(
  "on a phone of %i by %i no word lies on the door of the neighbour",
  async ([width, height]) => {
    await page.viewport(width, height);
    const { landing } = await mountFilm();
    await jumpTo("door", landing);
    const door = landing.querySelector("#street-night-room");
    const words = [...landing.querySelectorAll("#street-door .say:not(.is-out) .for-whom")];
    expect(words).toHaveLength(2);
    await expect.poll(() => lowest(words) < highest(door)).toBe(true);
    expect(highest(landing.querySelector('[data-id="street-high-wall"]'))).toBeLessThan(0);
  },
);

test.for([
  [667, 375],
  [740, 360],
  [844, 390],
] as const)(
  "on a phone held sideways, %i by %i, no word of the first scene lies on the ice",
  async ([width, height]) => {
    await page.viewport(width, height);
    const { landing } = await mountFilm();
    const words = [
      ...landing.querySelectorAll("#street-glass :is(.for-whom, .word-meaning, .note)"),
    ];
    const shown = words.filter((word) => boxOf(word).height > 0);
    expect(shown.length).toBeGreaterThan(4);
    const ice = [...landing.querySelectorAll("#street-cup-art [data-ice] [data-cube]")];
    expect(ice.length).toBeGreaterThan(2);
    await expect.poll(() => lowest(shown) < Math.min(...ice.map(highest))).toBe(true);
  },
);

test("a scene says its line although the last pixels of its way are still to come", async () => {
  const { landing, audio } = await mountFilm();
  await inScene("glass").getByRole("button", { name: /^Hear/ }).click();
  audio.finish();
  const stall = 2 * window.innerHeight;
  document.documentElement.style.scrollSnapType = "none";
  let left = 7;
  const creep = () => {
    left = left === 7 ? 6 : 7;
    window.scrollTo({ top: stall - left, behavior: "instant" });
    return audio.started.length;
  };
  await expect.poll(creep, { interval: 20 }).toBe(2);
  document.documentElement.style.scrollSnapType = "";
  expect(landing.querySelector("#street-stall .sounds-now")).not.toBeNull();
});

function lowest(words: readonly Element[]): number {
  return Math.max(...words.map(boxOf).map(({ top, height }) => top + height));
}

function highest(drawing: Element | null): number {
  return drawing === null ? Number.NaN : boxOf(drawing).top;
}
