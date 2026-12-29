import { expect, test } from "vitest";
import { page } from "vitest/browser";
import {
  hear,
  hobbiesId,
  movements,
  open,
  picture,
  rowOf,
  step,
  wordsIn,
} from "./moving-pictures-harness.tsx";
import { checkMovingSet } from "./moving-set-checks.tsx";
import { expectNoOverlap } from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

checkMovingSet(hobbiesId);

test("with less motion, at 360 px and with text twice as large, each hobby has a still picture that covers no word", async () => {
  await page.viewport(360, 740);
  await zoomText(2);
  const app = await open({}, hobbiesId);
  for (const { meaning } of wordsIn(hobbiesId)) {
    await hear(app, meaning);
    const parts = [
      ...rowOf(meaning).querySelectorAll(`${picture}, .word-lanes-english, .open-word-thai`),
    ];
    expect({ meaning, step: step(), movements: movements(), parts: parts.length }).toEqual({
      meaning,
      step: "1",
      movements: [],
      parts: 3,
    });
    expectNoOverlap(parts);
  }
});
