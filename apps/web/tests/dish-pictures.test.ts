import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { describe, expect, test } from "vitest";

const directory = join(import.meta.dirname, "../src/features/food/pictures");
const pictures = readdirSync(directory)
  .filter((name) => name.endsWith(".svg"))
  .map((name) => ({
    slug: name.replace(".svg", ""),
    svg: readFileSync(join(directory, name), "utf8"),
  }));

const css = readFileSync(join(directory, "colours.css"), "utf8");
const index = readFileSync(join(directory, "files.ts"), "utf8");

test("each picture belongs to a dish of the app, and the list names every file", () => {
  const { dishes } = createContentCatalog("internal", committedLibrary);
  const slugs = new Set(dishes.map(({ slug }) => slug));
  expect(pictures.length).toBeGreaterThan(0);
  expect(pictures.map(({ slug }) => slug).filter((slug) => !slugs.has(slug))).toEqual([]);
  expect([...index.matchAll(/^ {2}"?([a-z-]+)"?: /gm)].map(([, slug]) => slug)).toEqual(
    pictures.map(({ slug }) => slug).toSorted(),
  );
});

describe.each(pictures)("the picture of $slug", ({ svg }) => {
  test("holds the large and the small drawing and nothing that needs another file", () => {
    const ids = [...svg.matchAll(/ id="([^"]*)"/g)].map(([, id]) => id);
    expect(ids).toEqual(["large", "small"]);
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
