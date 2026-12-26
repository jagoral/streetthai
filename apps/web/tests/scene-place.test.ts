import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { trailOf } from "../src/features/steps/trail.ts";
import { sceneTrail } from "../src/features/phrases/scene-place.ts";

test("the strokes of every Scene fit between Back and Save at 320 px", () => {
  const { topics } = createContentCatalog("internal", committedLibrary);
  const widths = topics.flatMap(({ scenes }) =>
    scenes.map(
      ({ phrases }) =>
        trailOf(
          phrases.map(({ tones }) => tones.male),
          sceneTrail,
        ).width,
    ),
  );
  expect(Math.max(...widths)).toBeLessThanOrEqual(150);
});
