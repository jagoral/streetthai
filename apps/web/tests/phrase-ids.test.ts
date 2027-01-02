import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";

test("no phrase takes the address of a page under /phrases", () => {
  const taken = ["app-shell", "build", "lines", "places", "practise", "words"];
  const { phrases } = createContentCatalog("internal", committedLibrary);
  expect(phrases.length).toBeGreaterThan(100);
  expect(phrases.map(({ id }) => id).filter((id) => taken.includes(id))).toEqual([]);
});
