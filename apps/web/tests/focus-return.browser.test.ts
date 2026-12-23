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

function button(): HTMLButtonElement {
  const element = document.createElement("button");
  document.body.append(element);
  return element;
}
