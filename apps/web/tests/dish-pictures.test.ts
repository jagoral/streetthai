import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createContentCatalog } from "@streetthai/content";
import { dishOrders } from "@streetthai/content/dish-orders";
import { committedLibrary } from "@streetthai/content/committed";
import { describe, expect, test } from "vitest";

const layersEnd = "-layers.svg";
const directory = join(import.meta.dirname, "../src/features/food/pictures");
const files = readdirSync(directory).filter((name) => name.endsWith(".svg"));
const read = (name: string) => readFileSync(join(directory, name), "utf8");
const pictures = files
  .filter((name) => !name.endsWith(layersEnd))
  .map((name) => ({
    slug: name.replace(".svg", ""),
    svg: read(name),
  }));

const plates = files
  .filter((name) => name.endsWith(layersEnd))
  .map((name) => ({ slug: name.replace(layersEnd, ""), svg: read(name) }));

const css = readFileSync(join(directory, "colours.css"), "utf8");
const index = readFileSync(join(directory, "files.ts"), "utf8");

test("each picture belongs to a dish of the app, and the list names every file", async () => {
  const { dishes } = await createContentCatalog("internal", committedLibrary).loadLists();
  const slugs = new Set(dishes.map(({ slug }) => slug));
  expect(pictures.length).toBeGreaterThan(0);
  expect(pictures.map(({ slug }) => slug).filter((slug) => !slugs.has(slug))).toEqual([]);
  const [first = ""] = index.split("export const livingPlateFiles");
  expect(slugsIn(first)).toEqual(pictures.map(({ slug }) => slug).toSorted());
  const imported = [...index.matchAll(/from "\.\/([^"?]+)\?url&no-inline"/g)].map(
    ([, name]) => name,
  );
  expect(imported.toSorted()).toEqual(files.toSorted());
});

test("each plate with another meat is one that somebody can order", () => {
  const usual = new Set(pictures.map(({ slug }) => slug));
  const orders = Object.entries(dishOrders).flatMap(
    ([
      slug,
      {
        orders: [, ...others],
      },
    ]) => others.flatMap(({ choice }) => (choice === undefined ? [] : [`${slug}-${choice.meat}`])),
  );
  const withMeat = plates.map(({ slug }) => slug).filter((slug) => !usual.has(slug));
  expect(withMeat.length).toBeGreaterThan(0);
  expect(withMeat.filter((slug) => !orders.includes(slug))).toEqual([]);
});

describe.each([...pictures, ...plates])("the picture of $slug", ({ svg }) => {
  test("holds the large and the small drawing and nothing that needs another file", () => {
    const ids = [...svg.matchAll(/ id="([^"]*)"/g)].map(([, id]) => id);
    expect([
      ["large", "small"],
      ["always", "last-chili", "more-chili"],
      ["always", "last-chili", "more-chili", "fried-egg"],
    ]).toContainEqual(ids);
    expect(svg).not.toMatch(/<(text|image|filter|mask|style|script|foreignObject)|url\(/);
  });

  test("takes only colours from the page that both themes set", () => {
    const [light = "", dark = ""] = css.split(".dark {");
    const used = new Set([...svg.matchAll(/var\((--dish-[\w-]+)\)/g)].map(([, name]) => name));
    expect(used.size).toBeGreaterThan(0);
    const missing = [...used].filter(
      (name) => !light.includes(`${name}: `) || !dark.includes(`${name}: `),
    );
    expect(missing).toEqual([]);
  });
});

test.each(plates)(
  "the plate of $slug holds the food of its picture, two chilies for less spicy and none for no chili",
  ({ slug, svg }) => {
    const large = drawingOf(pictures.find((picture) => picture.slug === slug)?.svg ?? "", "large");
    const [always = "", lastChili = "", moreChili = ""] = [
      "always",
      "last-chili",
      "more-chili",
    ].map((id) => drawingOf(svg, id));
    expect([always, lastChili, moreChili].map(piecesOfChili)).toEqual([0, 2, 2]);
    const food = colourCounts(always + lastChili + moreChili + drawingOf(svg, "fried-egg"));
    for (const [colour, count] of colourCounts(large)) {
      expect(food.get(colour) ?? 0, `${colour} in ${slug}`).toBeGreaterThanOrEqual(count);
    }
  },
);

function slugsIn(list: string): (string | undefined)[] {
  return [...list.matchAll(/^ {2}"?([a-z-]+)"?: /gm)].map(([, slug]) => slug);
}

function drawingOf(svg: string, id: string): string {
  return svg.split(`<symbol id="${id}"`)[1]?.split("</symbol>")[0] ?? "";
}

function piecesOfChili(drawing: string): number {
  return drawing.split('fill="#ee3b2f"').length - 1;
}

function colourCounts(drawing: string): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const [colour] of drawing.matchAll(/#[0-9a-f]{6}|var\(--dish-[\w-]+\)/g))
    counts.set(colour, (counts.get(colour) ?? 0) + 1);
  return counts;
}
