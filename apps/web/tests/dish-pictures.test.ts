import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createContentCatalog, dishTastes } from "@streetthai/content";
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

/** What a plate with other portions has in its name, after the dish and its meat. */
const portions = /-(?:less-rice|fewer|more|less-rice-more|fewer-more)$/;
/** Pad thai has no loose chili, so its plate has only one layer. */
const withChili = plates.filter(({ slug }) => !slug.startsWith("pad-thai"));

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
  const withMeat = plates
    .map(({ slug }) => slug.replace(portions, ""))
    .filter((slug) => !usual.has(slug));
  expect(withMeat.length).toBeGreaterThan(0);
  expect(withMeat.filter((slug) => !orders.includes(slug))).toEqual([]);
});

test("a plate changes only the portions that the dish can be asked for", () => {
  const asked = plates.filter(({ slug }) => portions.test(slug)).map(({ slug }) => slug);
  expect(asked).toHaveLength(18);
  const wrong = asked.filter((slug) => {
    const { changes } = dishTastes[slug.startsWith("pad-thai") ? "pad-thai" : "pad-kra-pao"] ?? {};
    return (
      (slug.includes("less-rice") && changes?.includes("less-rice") !== true) ||
      (slug.includes("fewer") && changes?.includes("fewer-noodles") !== true)
    );
  });
  expect(wrong).toEqual([]);
});

test.each(plates.filter(({ slug }) => portions.test(slug)))(
  "the food of the plate of $slug is still all there",
  ({ slug, svg }) => {
    const whole = plates.find((plate) => plate.slug === slug.replace(portions, ""));
    expect(coloursOf(svg)).toEqual(coloursOf(whole?.svg ?? ""));
  },
);

describe.each([...pictures, ...plates])("the picture of $slug", ({ svg }) => {
  test("holds the large and the small drawing and nothing that needs another file", () => {
    const ids = [...svg.matchAll(/ id="([^"]*)"/g)].map(([, id]) => id);
    expect([
      ["large", "small"],
      ["always"],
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

test.each(withChili)(
  "the plate of $slug holds the food of its picture, one chili for less spicy and none for no chili",
  ({ slug, svg }) => {
    const large = drawingOf(
      pictures.find((picture) => picture.slug === slug.replace(portions, ""))?.svg ?? "",
      "large",
    );
    const [always = "", lastChili = "", moreChili = ""] = [
      "always",
      "last-chili",
      "more-chili",
    ].map((id) => drawingOf(svg, id));
    expect([always, lastChili, moreChili].map(piecesOfChili)).toEqual([0, 1, 3]);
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

function coloursOf(svg: string): readonly string[] {
  return [...colourCounts(svg).keys()].toSorted();
}

function colourCounts(drawing: string): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const [colour] of drawing.matchAll(/#[0-9a-f]{6}|var\(--dish-[\w-]+\)/g))
    counts.set(colour, (counts.get(colour) ?? 0) + 1);
  return counts;
}

test("a dish lies on the same white plate in both themes", () => {
  const [light, dark] = css.split(".dark {").map(plateIn);
  expect(light).toHaveLength(3);
  expect(light).toContain("--dish-rim: #ffffff;");
  expect(dark).toEqual(light);
});

function plateIn(theme: string): readonly string[] {
  return theme.match(/--dish-(?:rim|plate|bowl): #[0-9a-f]{6};/g) ?? [];
}
