import { beforeEach, expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import type { Glide } from "../src/features/landing/street/film/glide.ts";
import { listenToSteps } from "../src/features/landing/street/film/steps.ts";

beforeEach(async () => {
  await page.viewport(1440, 900);
});

test("a wheel that goes on turning moves the list as soon as the list is there", () => {
  const { turnWheel, glide, stops } = mountSteps();
  goTo(end - gap);
  expect(turnWheel(120)).toBe("held");
  expect(glide.goal).toBe(end);

  goTo(end - 3);
  const turns = [1, 2, 3, 4].map(() => turnWheel(120));
  expect(turns).toEqual(["held", "held", "held", "held"]);
  expect(stops).toEqual([end + 120]);
  expect(turnWheel(120)).toBe("free");
});

test("the rest of a flick that led to the list does not move the list", () => {
  const { turnWheel, glide, stops } = mountSteps();
  goTo(end - gap);
  for (const delta of [30, 60, 45]) turnWheel(delta);
  expect(glide.goal).toBe(end);

  goTo(end - 3);
  const rest = [20, 12, 7, 4, 2, 1, 1, 1, 1, 1, 1].map(turnWheel);
  expect(new Set(rest)).toEqual(new Set(["held"]));
  expect(stops).toEqual([]);
});

const gap = 900;
const end = 2 * gap;

function goTo(top: number): void {
  window.scrollTo({ top, behavior: "instant" });
}

function mountSteps() {
  const landing = document.createElement("main");
  landing.innerHTML = `<div id="street-film" style="height:${end}px"></div><div style="height:3000px"></div>`;
  document.body.append(landing);
  const ending = new AbortController();
  onTestFinished(() => {
    ending.abort();
    landing.remove();
  });
  const stops: number[] = [];
  let goal: number | undefined;
  const glide: Glide = {
    get goal() {
      return goal;
    },
    to: (place) => (goal = place),
    hold: (place) => (goal = place),
    stopAt(place) {
      goal = undefined;
      stops.push(place);
      goTo(place);
    },
  };
  const scenes = ["glass", "end"] as const;
  listenToSteps({
    page: landing,
    signal: ending.signal,
    glide,
    getMap: () => ({ gap, scenes: scenes.map((name) => ({ name, comes: 0, leaves: 0 })) }),
    onLead: () => {},
  });
  const turnWheel = (deltaY: number) => {
    const event = new WheelEvent("wheel", { deltaY, bubbles: true, cancelable: true });
    return landing.dispatchEvent(event) ? "free" : "held";
  };
  return { turnWheel, glide, stops };
}
