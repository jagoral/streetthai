import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountLanding, useLandingStyles } from "./landing-harness.tsx";
import { newlySeenStreet } from "../src/features/landing/street/remembered.ts";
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

test("Start keeps the focus that it had before the film began", async () => {
  const { promise: filmIsHere, resolve: bringFilm } = Promise.withResolvers<void>();
  const { started } = mountLanding({
    loadFilm: async () => {
      await filmIsHere;
      return loadStreetFilm();
    },
  });
  await expect.element(page.getByRole("heading", { level: 1 })).toBeVisible();
  window.scrollTo({ top: 5 * window.innerHeight, behavior: "instant" });
  const start = document.querySelector<HTMLElement>("#street-glass .start");
  start?.focus();
  bringFilm();
  await expect.poll(() => document.querySelector(".street.has-film")).not.toBeNull();
  await userEvent.keyboard("{Enter}");
  expect(started).toHaveLength(1);
  expect(document.activeElement).toBe(start);
  expect(scenesInPicture()).toEqual(["street-glass"]);
});

test("the arrow keys go along the string of lights", async () => {
  mountLanding({ loadFilm: loadStreetFilm });
  await expect.poll(() => document.querySelector(".street.has-film")).not.toBeNull();
  const lights = [...document.querySelectorAll<HTMLElement>(".bulb")];
  lights[0]?.focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect.poll(topicShown).toBe("Getting to know people");
  expect(document.activeElement).toBe(lights[1]);
  await userEvent.keyboard("{End}{ArrowRight}");
  await expect.poll(topicShown).toBe("Muay Thai");
  expect(document.activeElement).toBe(lights[23]);
  expect(lights.filter(({ tabIndex }) => tabIndex === 0)).toEqual([lights[23]]);
});

test("after the wheel Tab goes on from the scene that it led to", async () => {
  mountLanding({ loadFilm: loadStreetFilm });
  await expect.poll(() => document.querySelector(".street.has-film")).not.toBeNull();
  const turn = new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true });
  document.querySelector("#street-stage")?.dispatchEvent(turn);
  await expect.poll(scenesInPicture).toEqual(["street-app"]);
  await userEvent.tab();
  expect(document.activeElement?.closest(".scene")?.id).toBe("street-app");
  await expect.poll(scenesInPicture).toEqual(["street-app"]);
});

test("in the scene of near Tab reaches both words without leaving it", async () => {
  mountLanding({ loadFilm: loadStreetFilm });
  await expect.poll(() => document.querySelector(".street.has-film")).not.toBeNull();
  const gap = document.querySelectorAll<HTMLElement>(".stop")[1]?.offsetTop ?? 0;
  window.scrollTo({ top: 5 * gap, behavior: "instant" });
  await expect.poll(scenesInPicture).toEqual(["street-tone"]);
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => window.scrollY).toBe(6 * gap);
  await userEvent.tab();
  expect(document.activeElement?.getAttribute("data-to")).toBe("far");
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(window.scrollY).toBe(6 * gap);
});

function scenesInPicture(): readonly string[] {
  return [...document.querySelectorAll(".scene:not(.is-gone)")].map(({ id }) => id);
}

test("after the arrow keys Tab goes on from the scene that they led to", async () => {
  mountLanding({ loadFilm: loadStreetFilm });
  await expect.poll(() => document.querySelector(".street.has-film")).not.toBeNull();
  for (const scene of ["street-app", "street-stall", "street-ride"]) {
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(scenesInPicture).toEqual([scene]);
  }
  await userEvent.tab();
  expect(document.activeElement?.id).toBe("street-road");
  await expect.poll(scenesInPicture).toEqual(["street-ride"]);
});

test("a key that leads on leaves no focus ring on the Play that was clicked before", async () => {
  mountLanding({ loadFilm: loadStreetFilm });
  await expect.poll(() => document.querySelector(".street.has-film")).not.toBeNull();
  const play = document.querySelector<HTMLElement>("#street-glass .say-it");
  if (play === null) throw new Error("The first scene has no Play.");
  await userEvent.click(play, { position: { x: 20, y: 20 } });
  expect(document.activeElement).toBe(play);
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(scenesInPicture).toEqual(["street-app"]);
  expect(document.activeElement?.id).toBe("street-app");
});

test("whoever comes back from a Topic of the list has the focus on its name again", async () => {
  const name = "Muay Thai";
  const row = () => page.getByRole("link", { name, exact: true }).element();
  const remembered = newlySeenStreet();
  mountLanding({ loadFilm: loadStreetFilm, remembered });
  await expect.poll(() => document.querySelector(".street.has-film")).not.toBeNull();
  await expect.poll(() => document.querySelectorAll(".topic-row a").length).toBe(24);
  row().scrollIntoView({ block: "center" });
  const place = window.scrollY;
  row().addEventListener("click", (event) => event.preventDefault());
  row().dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  mountLanding({
    remembered,
    loadFilm: async () => {
      const startFilm = await loadStreetFilm();
      return (options) => {
        window.scrollTo({ top: place, behavior: "instant" });
        return startFilm(options);
      };
    },
  });
  await expect.poll(() => document.querySelector(".street.has-film")).not.toBeNull();
  expect(document.activeElement).toBe(row());
  expect(window.scrollY).toBe(place);
});

function topicShown(): string | null | undefined {
  return document.querySelector(".topic-card:not(.is-out) .topic-name")?.textContent;
}
