import type { OrderChange } from "@streetthai/content";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { livingPlateFiles } from "../src/features/food/pictures/files.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { todaysCatalog } from "./dish-content.ts";

useAppPage("living-plate-test", [390, 844]);

const content = todaysCatalog;
const dishes = await Promise.all(
  (await content.loadLists()).dishes.map(async ({ slug }) => ({
    slug,
    changes: await content.getOrderChanges(slug),
  })),
);

const orders = Object.keys(livingPlateFiles).flatMap((slug) =>
  everyOrder(slug).map((names) => ({ slug, names, order: names.join(" and ") || "nothing" })),
);

test.each(orders)("the plate of $slug with $order", async ({ slug, names }) => {
  await mountApp(`/food/${slug}`, { content });
  await expect.poll(layers).toContain("always");
  for (const name of names) await extra(name).click();
  const wantsNoChili = names.includes("No chili");
  const wantsLessChili = wantsNoChili || names.includes("Less spicy");
  await expect
    .poll(layers)
    .toEqual([
      "always",
      ...(wantsNoChili ? [] : ["last-chili"]),
      ...(wantsLessChili ? [] : ["more-chili"]),
      ...(names.includes("Fried egg") ? ["fried-egg"] : []),
    ]);
});

test.each(orders)("$slug: a second press on $order gives the usual plate back", async (order) => {
  await mountApp(`/food/${order.slug}`, { content });
  await expect.poll(layers).toEqual(["always", "last-chili", "more-chili"]);
  for (const name of [...order.names, ...order.names]) await extra(name).click();
  await expect.poll(layers).toEqual(["always", "last-chili", "more-chili"]);
});

test("sauce on the side does not take the sauce out of the picture", async () => {
  const slug = dishes.find(({ changes }) =>
    changes.some(({ name }) => name === "Sauce on the side"),
  )?.slug;
  if (slug === undefined) throw new Error("no dish has its sauce on the side");
  await mountApp(`/food/${slug}`, { content });
  await expect.poll(picture).not.toBe("");
  const usual = picture();
  await extra("Sauce on the side").click();
  await expect.element(extra("Sauce on the side")).toHaveAttribute("aria-pressed", "true");
  expect(picture()).toBe(usual);
});

test("no button takes away what somebody could be allergic to", () => {
  const names = dishes.flatMap(({ changes }) => changes.map(({ name }) => name));
  expect(names.length).toBeGreaterThan(20);
  expect(
    names.filter((name) => /\b(no|without)\b.*(egg|nut|shrimp|fish|milk|soy|sesame)/i.test(name)),
  ).toEqual([]);
});

/** Every order that somebody can make: nothing, each extra alone, and two that go together. */
function everyOrder(slug: string): readonly (readonly string[])[] {
  const { changes = [] } = dishes.find((dish) => dish.slug === slug) ?? {};
  if (changes.length === 0) throw new Error(`nothing can be asked for with ${slug}`);
  const pairs = changes.flatMap((one, index) =>
    changes
      .slice(index + 1)
      .filter((other) => !(isChili(one) && isChili(other)))
      .map((other) => [one.name, other.name]),
  );
  return [[], ...changes.map((change) => [change.name]), ...pairs];
}

function isChili({ id }: OrderChange): boolean {
  return id === "less-spicy" || id === "no-chili";
}

function extra(name: string) {
  return page.getByRole("group", { name: "Change your order" }).getByRole("button", { name });
}

function layers(): readonly (string | undefined)[] {
  return [...document.querySelectorAll<SVGUseElement>("main [data-layer]")]
    .filter((layer) => layer.dataset["there"] !== "false")
    .map((layer) => layer.dataset["layer"]);
}

function picture(): string {
  return [...document.querySelectorAll('main [data-slot="dish-picture"] use')]
    .map((use) => use.getAttribute("href"))
    .join();
}
