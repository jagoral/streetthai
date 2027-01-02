import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import lists from "../../../src/content/lists.json" with { type: "json" };
import talk from "../../../src/content/talk-lines.json" with { type: "json" };

const publicDir = join(import.meta.dirname, "../.output/public");
const built = (file: string) => readFileSync(join(publicDir, file), "utf8");
const page = built("index.html");
const laterScripts = () =>
  readdirSync(join(publicDir, "assets"))
    .map((file) => `assets/${file}`)
    .filter((file) => file.endsWith(".js") && !scripts.includes(file))
    .map(built);
const scripts = [...page.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map(
  ([, file = ""]) => file,
);

test.each([
  ["builds the stylesheet of the design tokens again", ":root{"],
  ["loads the script that watches the loading, which is in the HTML", "did not load completely"],
  ["loads the drawing of the launch image, which only iOS needs", "apple-touch-startup-image"],
  ["loads the client of server functions, which the app does not have", "x-tsr-serverFn"],
])("no phone %s at its start", (_name, words) => {
  expect(scripts.length).toBeGreaterThan(10);
  expect(scripts.filter((file) => built(file).includes(words))).toEqual([]);
});

test("no phone loads the Word Sets or the dishes at its start, and one other file has them all", () => {
  const dishes = lists.dishes.map(({ description }) => description);
  const notes = lists.wordSets.flatMap(({ note }) => note ?? []);
  expect(Math.min(dishes.length, notes.length)).toBeGreaterThan(10);
  const texts = [...dishes, ...notes].map((text) => text.slice(0, 40));
  const start = scripts.map(built);
  expect(texts.filter((text) => start.some((code) => code.includes(text)))).toEqual([]);
  const whole = laterScripts().filter((code) => texts.every((text) => code.includes(text)));
  expect(whole).toHaveLength(1);
});

test("no phone loads the lines of the talks at its start, and one other file has them all", () => {
  const clips = talk.lines.map(({ lines }) => lines.female.clip.url);
  expect(clips.length).toBeGreaterThan(100);
  const hasAll = (code: string) => clips.every((clip) => code.includes(clip));
  expect(scripts.map(built).filter(hasAll)).toEqual([]);
  expect(laterScripts().filter(hasAll)).toHaveLength(1);
});

test("the HTML still has the script that watches the loading", () => {
  expect(page).toContain("did not load completely");
});
