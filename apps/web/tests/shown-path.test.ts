import { expect, test } from "vitest";
import { shownPath } from "../src/lib/shown-path.ts";

const root = { pathname: "/" };

test("while the next page loads, the old one keeps its frame", () => {
  const matches = [root, { pathname: "/" }];
  expect(shownPath({ matches, location: { pathname: "/topics/hotel" } })).toBe("/");
});

test("an address without a page counts as itself, not as the first page", () => {
  expect(shownPath({ matches: [root], location: { pathname: "/nothing" } })).toBe("/nothing");
});

test("a slash at the end makes no difference", () => {
  const matches = [root, { pathname: "/terms/" }];
  expect(shownPath({ matches, location: { pathname: "/terms/" } })).toBe("/terms");
});
