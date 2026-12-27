import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { dishGroups } from "../src/features/food/dish-groups.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";

useAppPage("food-kinds", [1024, 640]);

test("in the narrowest laptop window every kind of food is in sight, whichever is chosen", async () => {
  const content = createContentCatalog("user-testing", committedLibrary);
  await mountApp("/food", { content });
  const kinds = page.getByRole("navigation", { name: "Kinds of food" });
  await expect.element(kinds).toBeVisible();
  const groups = dishGroups(await content.listDishes());
  expect(kinds.getByRole("button").elements()).toHaveLength(groups.length);
  const longest = kinds.getByRole("button", { name: /Salads/ });
  await longest.click();
  await expect.element(longest).toHaveAttribute("aria-current", "true");
  expect(kinds.element().scrollWidth).toBeLessThanOrEqual(kinds.element().clientWidth);
});
