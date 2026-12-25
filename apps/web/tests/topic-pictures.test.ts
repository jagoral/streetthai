import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

const directory = join(import.meta.dirname, "../src/features/topics/pictures");
const pictures = readdirSync(directory)
  .filter((name) => name.endsWith(".svg"))
  .map((name) => ({
    topic: name.replace(".svg", ""),
    svg: readFileSync(join(directory, name), "utf8"),
  }));

const css = readFileSync(join(directory, "colours.css"), "utf8");

test("there are pictures", () => {
  expect(pictures.length).toBeGreaterThan(0);
});

describe.each(pictures)("the picture of $topic", ({ svg }) => {
  test("holds the large and the small drawing and nothing that needs another file", () => {
    const ids = [...svg.matchAll(/ id="([^"]*)"/g)].map(([, id]) => id);
    expect(ids).toEqual(["large", "small"]);
    expect(svg).not.toMatch(/<(text|image|filter|mask|style|script|foreignObject)|url\(/);
  });

  test("takes only colours from the page that both themes set", () => {
    const [light = "", dark = ""] = css.split(".dark {");
    const used = new Set([...svg.matchAll(/var\((--picture-\w+)\)/g)].map(([, name]) => name));
    expect(used.size).toBeGreaterThan(0);
    const missing = [...used].filter(
      (name) => !light.includes(`${name}: `) || !dark.includes(`${name}: `),
    );
    expect(missing).toEqual([]);
  });
});
