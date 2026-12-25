import { expect, test } from "vitest";
import { createFocusReturn } from "../src/lib/focus-return.ts";

test("going back one screen at a time focuses each opener once", () => {
  const focusReturn = createFocusReturn();
  const [row, extend] = [button(), button()];
  focusReturn.opened("row");
  focusReturn.opened("extend");

  focusReturn.returnFocus("extend", extend);
  expect(document.activeElement).toBe(extend);
  focusReturn.returnFocus("row", row);
  expect(document.activeElement).toBe(row);
  extend.focus();
  focusReturn.returnFocus("row", row);
  expect(document.activeElement).toBe(extend);
});

test("going straight back to the first screen forgets the openers after it", () => {
  const focusReturn = createFocusReturn();
  const [row, extend] = [button(), button()];
  focusReturn.opened("row");
  focusReturn.opened("extend");

  focusReturn.returnFocus("row", row);
  focusReturn.returnFocus("extend", extend);
  expect(document.activeElement).toBe(row);
});

test("once the Learner has moved on, the row where they are takes the focus, until they are back at the first", () => {
  const focusReturn = createFocusReturn();
  const [start, build] = [button(), button()];
  focusReturn.opened("topic:start", "topic:one");
  expect(focusReturn.follow("topic", "one")).toBe(false);
  expect(focusReturn.follow("topic", "build:can")).toBe(true);
  expect(focusReturn.follow("topic", "one")).toBe(false);
  focusReturn.returnFocus("topic:build:can", build);
  expect(document.activeElement).not.toBe(build);
  expect(focusReturn.follow("topic", "build:can")).toBe(true);
  focusReturn.returnFocus("topic:start", start);
  expect(document.activeElement).not.toBe(start);
  focusReturn.returnFocus("topic:build:can", build);
  expect(document.activeElement).toBe(build);
});

test("a list that is forgotten gives no focus back, and the others still do", () => {
  const focusReturn = createFocusReturn();
  const [row, other] = [button(), button()];
  focusReturn.opened("saved:one");
  focusReturn.opened("topic:one");
  focusReturn.forget("topic");
  expect(focusReturn.follow("topic", "two")).toBe(false);
  focusReturn.returnFocus("topic:one", row);
  expect(document.activeElement).not.toBe(row);
  focusReturn.returnFocus("saved:one", other);
  expect(document.activeElement).toBe(other);
});

function button(): HTMLButtonElement {
  const element = document.createElement("button");
  document.body.append(element);
  return element;
}
