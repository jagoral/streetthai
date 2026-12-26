import { committedLibrary } from "@streetthai/content/committed";
import { createContentCatalog } from "@streetthai/content";
import { expect, test } from "vitest";
import { aboutFoodNotEaten } from "../src/features/phrases/allergy-line.tsx";

test("every phrase that says what the Learner does not eat has the line on allergies, and no other", () => {
  const { phrases } = createContentCatalog("internal", committedLibrary);
  const saysSo = phrases.filter(({ meaning }) =>
    /\b(don't|do not|can't|cannot|never) eat\b|\bstrict\b|\bvegetarian\b|\bvegan\b/i.test(meaning),
  );
  expect(saysSo.map(({ id }) => id).toSorted()).toEqual([...aboutFoodNotEaten].toSorted());
});
