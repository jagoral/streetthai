import { talkLineMeanings } from "@streetthai/content/talk-lines";
import { street } from "@streetthai/talk/street";
import { expect, test } from "vitest";
import { directions, rowsOfLines } from "../src/features/talk-page/stage-directions.ts";

const words = JSON.stringify(street);

test("every stage direction is for a sentence of a script", () => {
  const gone = Object.keys(directions).filter(
    (sentence) => !words.includes(JSON.stringify(sentence).slice(1, -1)),
  );
  expect(gone).toEqual([]);
});

test("a line with rows of its own is a line of the library", () => {
  expect(Object.keys(rowsOfLines).filter((id) => !(id in talkLineMeanings))).toEqual([]);
});
