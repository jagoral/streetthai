import { pictureOf, type WordPicture } from "@streetthai/content/word-pictures";
import { expect, test } from "vitest";
import { pictureBeside } from "../acts.ts";
import { linesWithPicture } from "../lib/data/line-pictures.ts";
import { linesWithoutPicture } from "../lib/data/lines-without-picture.ts";
import { linesToAsk } from "./lines-to-ask.ts";
import { published } from "./real-library.ts";

const lines = await linesToAsk();
const pictured = lines.flatMap(({ id, meaning }) => {
  const line = published.find(id, "female") ?? published.find(id, "male");
  const word = line && pictureOf(line.spoken);
  return line && word ? [{ id, meaning, picture: word.picture, spoken: line.spoken }] : [];
});
const shown = pictured.filter(({ id, spoken }) => pictureBeside(id, spoken) !== undefined);
const decided: readonly string[] = [
  ...linesWithPicture,
  ...Object.values(linesWithoutPicture).flat(),
];

test("somebody has decided for every line with a Moving Picture whether it may stand there, once", () => {
  expect(pictured.map(({ id }) => id).filter((id) => !decided.includes(id))).toEqual([]);
  expect(decided.filter((id, place) => decided.indexOf(id) !== place)).toEqual([]);
  const known = lines.map(({ id }) => id);
  expect(decided.filter((id) => !known.includes(id))).toEqual([]);
});

const elephants: readonly WordPicture[] = [
  "hello",
  "word-do-come",
  "word-do-drink",
  "word-do-sit",
  "word-listening-to-music",
  "word-spicy",
  "word-travel",
];

test("an elephant never stands beside a line in which the Learner speaks of themselves", () => {
  const wrong = shown.filter(
    ({ meaning, picture }) => elephants.includes(picture) && /\b(I|I'm|I've|we|me)\b/.test(meaning),
  );
  expect(wrong.map(({ id }) => id)).toEqual([]);
});

test("no picture stands beside a line about where somebody comes from or about their family", () => {
  const wrong = shown.filter(({ meaning }) => /\bfrom\b|partner|married|years old/.test(meaning));
  expect(wrong.map(({ id }) => id)).toEqual([]);
});

test("the picture is the one of a word that the line says and doesn't deny", () => {
  const like = published.find("like-cooking", "female");
  expect(like && pictureBeside("like-cooking", like.spoken)?.picture).toBe("word-cooking");
  const notSpicy = published.find("not-spicy", "female");
  expect(notSpicy && pictureBeside("not-spicy", notSpicy.spoken)).toBeUndefined();
  const music = published.find("like-music", "female");
  expect(music && pictureBeside("like-music", music.spoken)).toBeUndefined();
});
