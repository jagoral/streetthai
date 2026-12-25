import { readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { topics, wordSets } from "../packages/content-pipeline/library-map.ts";

const pictureDir = join(import.meta.dirname, "../apps/web/src/features/topics/pictures");

test("every picture has the id of a Topic or a Word Set on the library map, so a wrong name cannot hide it", () => {
  const ids = [...topics, ...wordSets].map(({ id }) => id);
  const pictures = readdirSync(pictureDir).filter((name) => name.endsWith(".svg"));
  expect(pictures.length).toBeGreaterThan(0);
  expect(pictures.filter((name) => !ids.includes(name.replace(".svg", "")))).toEqual([]);
});
