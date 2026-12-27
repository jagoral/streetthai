import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { expect, test } from "vitest";
import { inBowl, inOwnThing } from "../src/features/food/dish-plate.tsx";
import { withPlatesInPage } from "../src/features/food/plates-in-page.ts";

const directory = join(import.meta.dirname, "../src/features/food/pictures");
const plate = (name: string) => `<svg><use href="/assets/${name}.svg#large"></use></svg>`;
const read = (address: string) => readFileSync(join(directory, basename(address)), "utf8");

test("the plates of the first kind of dish are inside the page, and the others stay files", () => {
  const html = `<body><section data-kind="rice">${plate("khao-pad")}${plate("joke")}</section><section data-kind="noodles">${plate("pad-thai")}</section></body>`;
  const page = withPlatesInPage(html, read);
  const shown = [...page.matchAll(/<use href="([^"]+)"/g)].map(([, href]) => href);
  expect(shown).toEqual(["#in-page-0", "#in-page-1", "/assets/pad-thai.svg#large"]);
  const inside = [...page.matchAll(/<symbol id="([^"]+)" viewBox="0 0 200 200"/g)];
  expect(inside.map(([, id]) => id)).toEqual(["in-page-0", "in-page-1"]);
  expect(page.endsWith("</symbol></svg></body>")).toBe(true);
});

test.each([
  ["has no dishes", "<body></body>"],
  ["has a first kind without a picture", '<body><section data-kind="rice"></section></body>'],
])("the build stops when the page %s", (_name, html) => {
  expect(() => withPlatesInPage(html, read)).toThrow("There is no large picture of a dish");
});

test("the empty plate of each dish is the plate, bowl or neither of its picture", () => {
  const pictures = readdirSync(directory)
    .filter((name) => name.endsWith(".svg") && !name.endsWith("-layers.svg"))
    .toSorted();
  const having = (part: string) =>
    pictures
      .filter((name) => readFileSync(join(directory, name), "utf8").includes(part))
      .map((name) => basename(name, ".svg"));
  const bowls = having('large" viewBox="0 0 200 200" overflow="visible"><g><path d="M5 82C5 132');
  const plates = having(
    'large" viewBox="0 0 200 200" overflow="visible"><g><circle cx="100" cy="100" r="95"',
  );
  expect(bowls).toEqual([...inBowl]);
  const others = pictures.map((name) => basename(name, ".svg"));
  expect(others.filter((slug) => !bowls.includes(slug) && !plates.includes(slug))).toEqual([
    ...inOwnThing,
  ]);
});
