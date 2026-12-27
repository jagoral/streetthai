import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

const publicDir = join(import.meta.dirname, "../.output/public");
const built = (file: string) => readFileSync(join(publicDir, file), "utf8");
const page = built("index.html");
const scripts = [...page.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map(
  ([, file = ""]) => file,
);

test.each([
  ["builds the stylesheet of the design tokens again", ":root{"],
  ["loads the script that watches the loading, which is in the HTML", "did not load completely"],
  ["loads the drawing of the launch image, which only iOS needs", "apple-touch-startup-image"],
])("no phone %s at its start", (_name, words) => {
  expect(scripts.length).toBeGreaterThan(10);
  expect(scripts.filter((file) => built(file).includes(words))).toEqual([]);
});

test("the HTML still has the script that watches the loading", () => {
  expect(page).toContain("did not load completely");
});
