import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { clipSchema } from "../index.ts";

const fixtureClipPath = join(import.meta.dirname, "../../../src/content/fixtures/fixture-clip.mp3");

test("the committed fixture clip is a small MP3 that fits the clip schema", () => {
  expect(statSync(fixtureClipPath).size).toBeLessThan(4096);
  const bytes = readFileSync(fixtureClipPath);
  const frameSync = bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe0) === 0xe0;
  const id3 = bytes.subarray(0, 3).toString("latin1") === "ID3";
  expect(frameSync || id3).toBe(true);
  expect(clipSchema.parse({ url: fixtureClipPath, source: "preview" }).source).toBe("preview");
});
