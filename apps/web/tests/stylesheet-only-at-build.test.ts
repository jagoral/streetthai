import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

const publicDir = join(import.meta.dirname, "../.output/public");
const built = (file: string) => readFileSync(join(publicDir, file), "utf8");

test("no phone builds the stylesheet of the design tokens again at its start", () => {
  const page = built("index.html");
  const scripts = [...page.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map(
    ([, file = ""]) => file,
  );
  expect(scripts.length).toBeGreaterThan(10);
  expect(scripts.filter((file) => built(file).includes(":root{"))).toEqual([]);
});
