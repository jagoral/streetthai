import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { lab } from "../tools/street-art/check.ts";
import { topics, wordSets } from "../packages/content-pipeline/library-map.ts";

const pictureDir = join(import.meta.dirname, "../apps/web/src/features/topics/pictures");

const waysIntoPhrases = ["answers-by-ear", "prices-by-ear", "words"];

test("every picture has the id of a Topic, a Word Set or a way in to Phrases, so a wrong name cannot hide it", () => {
  const ids = [...[...topics, ...wordSets].map(({ id }) => id), ...waysIntoPhrases];
  const pictures = readdirSync(pictureDir).filter((name) => name.endsWith(".svg"));
  expect(pictures.length).toBeGreaterThan(0);
  expect(pictures.filter((name) => !ids.includes(name.replace(".svg", "")))).toEqual([]);
});

test("every way in to Phrases has a picture, because its row has no other sign", () => {
  const pictures = readdirSync(pictureDir);
  expect(waysIntoPhrases.filter((id) => !pictures.includes(`${id}.svg`))).toEqual([]);
});

test("in the dark theme every ground is a coloured evening, never grey and never black", () => {
  const [, dark = ""] = readFileSync(join(pictureDir, "colours.css"), "utf8").split(".dark {");
  const grounds = [...dark.matchAll(/--picture-(?:blue|leaf|rose|lilac)2?: (#[0-9a-f]{6});/g)];
  expect(grounds).toHaveLength(8);
  for (const [, colour = ""] of grounds) {
    const { l: lightness, a, b } = lab(colour);
    expect(lightness).toBeGreaterThanOrEqual(20);
    expect(lightness).toBeLessThanOrEqual(36);
    expect(Math.hypot(a, b)).toBeGreaterThanOrEqual(15);
  }
});
