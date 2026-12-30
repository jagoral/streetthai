import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountLanding, useLandingStyles } from "./landing-harness.tsx";
import { loadStreetFilm } from "../src/features/landing/street/street-film.ts";

useLandingStyles();

beforeEach(async () => {
  await page.viewport(390, 844);
});

test("Start on the first screen keeps the focus that it gets while the page stands far below", async () => {
  const { started } = mountLanding({ loadFilm: loadStreetFilm });
  await expect.poll(() => document.querySelector(".street.has-film")).not.toBeNull();
  await userEvent.click(page.getByRole("heading", { name: "All 24 topics" }));
  await expect.poll(scenesInPicture).toEqual([]);

  const start = document.querySelector<HTMLElement>("#street-glass .start");
  start?.focus();
  expect(start?.matches(":focus-visible")).toBe(false);
  await expect.poll(scenesInPicture).toEqual(["street-glass"]);
  expect(document.activeElement).toBe(start);
  await userEvent.keyboard("{Enter}");
  expect(started).toHaveLength(1);
});

function scenesInPicture(): readonly string[] {
  return [...document.querySelectorAll(".scene:not(.is-gone)")].map(({ id }) => id);
}
