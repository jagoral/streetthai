import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { useLandingStyles } from "./landing-harness.tsx";
import { newlySeenStreet } from "../src/features/landing/street/remembered.ts";
import { jumpTo, mountFilm } from "./street-film-harness.tsx";

useLandingStyles();

beforeEach(async () => {
  await page.viewport(390, 844);
});

test("Start on the first screen keeps the focus that it gets while the page stands far below", async () => {
  const { started } = await mountFilm();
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
  const { landing, started } = await mountFilm({}, (before) => {
    window.scrollTo({ top: 5 * window.innerHeight, behavior: "instant" });
    before.querySelector<HTMLElement>("#street-glass .start")?.focus();
  });
  const start = landing.querySelector("#street-glass .start");
  await userEvent.keyboard("{Enter}");
  expect(started).toHaveLength(1);
  expect(document.activeElement).toBe(start);
  expect(scenesInPicture()).toEqual(["street-glass"]);
});

test("the arrow keys go along the string of lights", async () => {
  await mountFilm();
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
  await mountFilm();
  const turn = new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true });
  document.querySelector("#street-stage")?.dispatchEvent(turn);
  await expect.poll(scenesInPicture).toEqual(["street-app"]);
  await userEvent.tab();
  expect(document.activeElement?.closest(".scene")?.id).toBe("street-app");
  await expect.poll(scenesInPicture).toEqual(["street-app"]);
});

test("in the scene of near Tab reaches both words without leaving it", async () => {
  await mountFilm();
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
  await mountFilm();
  for (const scene of ["street-app", "street-stall", "street-ride"]) {
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(scenesInPicture).toEqual([scene]);
  }
  await userEvent.tab();
  expect(document.activeElement?.id).toBe("street-road");
  await expect.poll(scenesInPicture).toEqual(["street-ride"]);
});

test("a key that leads on leaves no focus ring on the Play that was clicked before", async () => {
  await mountFilm();
  const play = document.querySelector<HTMLElement>("#street-glass .say-it");
  if (play === null) throw new Error("The first scene has no Play.");
  await userEvent.click(play, { position: { x: 20, y: 20 } });
  expect(document.activeElement).toBe(play);
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(scenesInPicture).toEqual(["street-app"]);
  expect(document.activeElement?.id).toBe("street-app");
});

test("whoever comes back from a Topic of the list has the focus on its name again", async () => {
  const remembered = newlySeenStreet();
  await mountFilm({ remembered });
  rowOfList().scrollIntoView({ block: "center" });
  const place = window.scrollY;
  rowOfList().addEventListener("click", (event) => event.preventDefault());
  rowOfList().dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  await mountFilm({ remembered }, () => window.scrollTo({ top: place, behavior: "instant" }));
  expect(document.activeElement).toBe(rowOfList());
  expect(window.scrollY).toBe(place);
});

test("the focus comes back also when the page finds its old place only after the film began", async () => {
  const remembered = newlySeenStreet();
  await mountFilm({ remembered });
  rowOfList().scrollIntoView({ block: "center" });
  const place = window.scrollY;
  rowOfList().addEventListener("click", (event) => event.preventDefault());
  rowOfList().dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  await mountFilm({ remembered }, () => window.scrollTo({ top: 0, behavior: "instant" }));
  expect(document.activeElement).toBe(document.body);
  window.scrollTo({ top: place, behavior: "instant" });
  await expect.poll(() => document.activeElement).toBe(rowOfList());
  expect(window.scrollY).toBe(place);
});

test("whoever opened the Topic with a finger or a mouse finds no focus ring after Back", async () => {
  const remembered = newlySeenStreet();
  await mountFilm({ remembered });
  rowOfList().scrollIntoView({ block: "center" });
  const place = window.scrollY;
  rowOfList().addEventListener("click", (event) => event.preventDefault());
  await userEvent.click(rowOfList());
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  await mountFilm({ remembered }, () => window.scrollTo({ top: place, behavior: "instant" }));
  expect(rowOfList().getBoundingClientRect().top).toBeGreaterThan(0);
  expect(document.activeElement).toBe(document.body);
});

test("Tab at the second stop of the lights stays at that stop", async () => {
  const { landing } = await mountFilm();
  await jumpTo("roof", landing);
  const place = window.scrollY;
  landing.querySelector<HTMLElement>(".topic-card:not(.is-out) .change-word")?.focus();
  await userEvent.tab({ shift: true });
  await userEvent.tab({ shift: true });
  expect(document.activeElement?.closest("#street-topic")).not.toBeNull();
  expect(document.activeElement?.matches(":focus-visible")).toBe(true);
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(window.scrollY).toBe(place);
});

test("after the buttons of the bar Tab goes on in the scene that is seen", async () => {
  await page.viewport(1440, 900);
  const { landing } = await mountFilm();
  await jumpTo("ride", landing);
  landing.querySelector<HTMLElement>("#street-bar .sound")?.focus();
  await userEvent.tab();
  expect(document.activeElement?.closest("#street-bar")).not.toBeNull();
  await userEvent.tab();
  expect(document.activeElement?.closest(".scene")?.id).toBe("street-ride");
  expect(scenesInPicture()).toEqual(["street-ride"]);
});

test("whoever has read down the list goes on by Tab from the row that they see", async () => {
  const { landing } = await mountFilm();
  await jumpTo("end", landing);
  await userEvent.keyboard("{PageDown}");
  await expect.poll(() => document.activeElement?.id).toBe("all-topics");
  await expect.poll(scenesInPicture).toEqual([]);
  rowOfList().scrollIntoView({ block: "center" });
  const place = window.scrollY;
  await userEvent.tab();
  expect(document.activeElement?.closest(".topic-row")).not.toBeNull();
  expect(Math.abs(window.scrollY - place)).toBeLessThan(5);
});

function topicShown(): string | null | undefined {
  return document.querySelector(".topic-card:not(.is-out) .topic-name")?.textContent;
}

function rowOfList() {
  return page.getByRole("link", { name: "Muay Thai", exact: true }).element();
}
