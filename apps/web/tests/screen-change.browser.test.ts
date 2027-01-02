import { afterEach, beforeEach, expect, test } from "vitest";
import { cdp, page } from "vitest/browser";
import {
  browserHasShown,
  carryChange,
  createScreenChange,
  landScreen,
  screenChangeTypes,
  type ScreenChange,
} from "../src/lib/screen-change.ts";

beforeEach(async () => {
  await page.viewport(414, 896);
});

afterEach(async () => {
  await setMotion("reduce");
});

test.each([
  ["/", "/phrases", false],
  ["/days", "/", false],
  ["/", "/settings", ["push"]],
  ["/settings", "/phrases", ["pop"]],
  ["/settings", "/settings/help", ["push"]],
  ["/settings/help", "/settings", ["pop"]],
  ["/settings/help", "/privacy", ["push"]],
  ["/phrases", "/topics/food", ["push"]],
  ["/topics/food", "/phrases/hello", ["push"]],
  ["/phrases/hello", "/topics/food", ["pop", "carry"]],
  ["/phrases/hello", "/", ["pop", "carry"]],
  ["/phrases/hello/replies", "/topics/food", ["pop", "carry"]],
  ["/phrases/hello/replies", "/phrases/thanks", false],
  ["/phrases/hello", "/phrases/thanks", false],
  ["/phrases/hello", "/phrases/lines", ["pop"]],
  ["/topics/food", "/phrases/build/want", ["push"]],
  ["/phrases/build/want", "/topics/food", ["pop", "carry"]],
  ["/phrases/build/want/replies", "/topics/food", ["pop", "carry"]],
  ["/phrases/build/want", "/phrases/hello", false],
  ["/", "/phrases/words", ["push"]],
  ["/phrases/words", "/phrases", ["pop"]],
  ["/phrases/words", "/phrases/words/fruits", ["push"]],
  ["/topics/food", "/phrases/words/fruits", ["push"]],
  ["/phrases/words/fruits", "/topics/food", ["pop"]],
  ["/phrases/words/fruits", "/phrases/hello", ["push"]],
  ["/phrases/hello", "/phrases/words/fruits", ["pop"]],
  ["/phrases", "/prices", ["push"]],
  ["/prices", "/phrases", ["pop"]],
  ["/phrases", "/answers", ["push"]],
  ["/answers", "/phrases", ["pop"]],
  ["/topics/food", "/prices", ["push"]],
  ["/prices", "/topics/food", ["pop"]],
  ["/phrases/words/numbers", "/prices", ["push"]],
  ["/prices", "/phrases/words/numbers", ["pop"]],
  ["/topics/food", "/plans", ["push"]],
  ["/plans", "/terms", ["push"]],
  ["/terms", "/plans", ["pop"]],
  ["/", "/sounds", ["push"]],
  ["/", "/start", ["push"]],
  ["/", "/talk", ["push"]],
  ["/talk", "/", ["pop"]],
  ["/food", "/food/pad-thai", ["push"]],
  ["/phrases/hello", "/sounds", ["push"]],
  ["/sounds", "/phrases/hello", ["pop"]],
  ["/settings/help", "/sounds", ["push"]],
  ["/phrases/hello/replies", "/phrases/places/first", ["pop"]],
  ["/phrases/hello/replies", "/phrases/thanks", false],
] as const)("from %s to %s the types are %j", (from, to, types) => {
  expect(screenChangeTypes(from, to)).toEqual(types);
});

test("a phone changes screens with motion, and a link can carry its button along", async () => {
  await setMotion("no-preference");
  expect(typesOf(createScreenChange(window))).toEqual(["push"]);
  expect(typesOf(carryChange)).toEqual(["push"]);

  const start = document.createElement("button");
  start.className = "screen-act";
  document.body.append(start);
  expect(typesOf(carryChange)).toEqual(["push", "carry"]);
  start.remove();
});

test("a new screen says whether the button that was carried is alone", () => {
  landScreen();
  expect(document.documentElement.hasAttribute("data-act-alone")).toBe(true);

  const play = document.createElement("button");
  play.className = "screen-act";
  document.body.append(play);
  landScreen();
  expect(document.documentElement.hasAttribute("data-act-alone")).toBe(false);
  play.remove();
});

test("reduced motion and desktop have no screen change", async () => {
  expect(typesOf(createScreenChange(window))).toBe(false);
  await setMotion("no-preference");
  await page.viewport(1280, 800);
  expect(typesOf(createScreenChange(window))).toBe(false);
  expect(typesOf(carryChange)).toBe(false);
});

test("after a swipe that the browser has animated, only the next change moves again", async () => {
  await setMotion("no-preference");
  const change = createScreenChange(window);

  window.dispatchEvent(new PopStateEvent("popstate", { hasUAVisualTransition: true }));
  expect(typesOf(change)).toBe(false);
  expect(browserHasShown()).toBe(true);
  expect(typesOf(change)).toEqual(["push"]);
  expect(browserHasShown()).toBe(false);

  window.dispatchEvent(new PopStateEvent("popstate"));
  expect(typesOf(change)).toEqual(["push"]);
});

test("a way back slides the screen out, also to a page that lies deeper", async () => {
  await setMotion("no-preference");
  const fromLocation = { pathname: "/phrases/how-much" };
  const toLocation = { pathname: "/prices" };
  const change = createScreenChange(window);
  expect(change?.types({ fromLocation, toLocation })).toEqual(["push"]);
  const back = { ...toLocation, state: { isWayBack: true } };
  expect(change?.types({ fromLocation, toLocation: back })).toEqual(["pop"]);
});

function typesOf(change: ScreenChange | undefined) {
  return change?.types({
    fromLocation: { pathname: "/settings" },
    toLocation: { pathname: "/settings/help" },
  });
}

async function setMotion(value: "reduce" | "no-preference") {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  });
}
