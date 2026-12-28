import type { OrderChange } from "@streetthai/content";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { changesWith } from "../src/features/food/more-of-meat.ts";
import { livingPlateFiles } from "../src/features/food/pictures/files.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { todaysCatalog } from "./dish-content.ts";
import { pressButton } from "./screen-checks.ts";

useAppPage("living-plate-test", [390, 844]);

/** What each wish calls its part in the name of the picture, in the order of that name. */
const portions: Readonly<Record<string, string>> = {
  "Less rice": "less-rice",
  "Fewer noodles": "fewer",
  "More meat": "more",
  "More shrimp": "more",
};

const content = todaysCatalog;
const dishes = await Promise.all(
  (await content.loadLists()).dishes.map(async ({ slug }) => ({
    slug,
    changes: changesWith(await content.getOrderChanges(slug), undefined),
  })),
);

test.each(Object.keys(livingPlateFiles))(
  "the plate of %s shows every order, and is as usual after a second press on it",
  async (slug) => {
    await mountApp(`/food/${slug}`, { content });
    await expect.poll(layers).toContain("always");
    const usual = [layers(), picture()];
    const hasChili = slug !== "pad-thai";
    for (const names of everyOrder(slug)) {
      const order = names.join(" and ") || "nothing";
      for (const name of names) await pressButton(extra(name));
      const wantsNoChili = names.includes("No chili");
      const wantsLessChili = wantsNoChili || names.includes("Less spicy");
      await expect
        .poll(layers, { message: order })
        .toEqual([
          "always",
          ...(wantsNoChili || !hasChili ? [] : ["last-chili"]),
          ...(wantsLessChili || !hasChili ? [] : ["more-chili"]),
          ...(names.includes("Fried egg") ? ["fried-egg"] : []),
        ]);
      const isSeen = names.some(
        (name) => name in portions || name === "Fried egg" || (hasChili && wantsLessChili),
      );
      expect({ order, isSeen: picture() !== usual[1] }).toEqual({ order, isSeen });
      const drawn = Object.entries(portions).flatMap(([name, part]) =>
        names.includes(name) ? [part] : [],
      );
      expect(picture()).toContain(`${[slug, ...drawn].join("-")}-layers`);
      for (const name of names) await pressButton(extra(name));
      await expect.poll(() => [layers(), picture()], { message: order }).toEqual(usual);
    }
  },
);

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

/** Every order that changes the plate: nothing, each wish alone, and two that go together and are both to be seen. */
function everyOrder(slug: string): readonly (readonly string[])[] {
  const { changes = [] } = dishes.find((dish) => dish.slug === slug) ?? {};
  if (changes.length === 0) throw new Error(`nothing can be asked for with ${slug}`);
  const seen = changes.filter((change) => isChili(change) || isPart(change));
  const pairs = seen.flatMap((one, index) =>
    seen
      .slice(index + 1)
      .filter((other) => !(isChili(one) && isChili(other)))
      .map((other) => [one.name, other.name]),
  );
  return [[], ...changes.map((change) => [change.name]), ...pairs];
}

function isChili({ id }: OrderChange): boolean {
  return id === "less-spicy" || id === "no-chili";
}

function isPart({ name }: OrderChange): boolean {
  return name === "Fried egg" || name in portions;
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
    .filter((use) => use.getAttribute("data-there") !== "false")
    .map((use) => use.getAttribute("href"))
    .join();
}
