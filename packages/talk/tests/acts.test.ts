import { lineWords } from "@streetthai/content";
import { expect, test } from "vitest";
import { actsOfWords, pictureBeside, whoActsIn } from "../acts.ts";
import { linePictures } from "../lib/data/line-pictures.ts";
import { linesWithoutPicture } from "../lib/data/lines-without-picture.ts";
import { nobodyActs } from "../lib/data/nobody-acts.ts";
import { whoActs } from "../lib/data/who-acts.ts";
import { proposalFor } from "./act-questions.ts";
import { linesToAsk } from "./lines-to-ask.ts";
import { published } from "./real-library.ts";

const lines = await linesToAsk();
const acting = lines.filter(
  ({ id }) => whoActsIn(id) !== undefined || pictureBeside(id) !== undefined,
);
const nobody: readonly string[] = Object.values(nobodyActs).flat();

const ask = (meaning: string, id = "like-it-a-lot") => {
  const spoken = published.find(id, "female")?.spoken;
  return proposalFor({ id, meaning, words: spoken === undefined ? [] : lineWords(spoken) });
};

const isDrawnOnShelf = (id: string) =>
  ["not", "too-much", "not-yet", "already-eaten", "already"].includes(
    whoActsIn(id)?.does?.[0] ?? "",
  );

const actsOf = (id: string) => {
  const line = published.find(id, "female");
  return line && actsOfWords(line.spoken, whoActsIn(id));
};

test("somebody has decided for every line of the talks and every phrase who acts, once, and for no other line", () => {
  const decided = [...Object.keys(whoActs), ...nobody];
  expect(lines.length).toBeGreaterThan(900);
  expect(decided.toSorted()).toEqual(lines.map(({ id }) => id).toSorted());
});

test("a line has the picture of its own word, or somebody has read why not", () => {
  const readable = new Set<string>([...nobodyActs.nothing, ...Object.keys(whoActs)]);
  const pictured = lines.filter(({ id, picture }) => picture !== undefined && readable.has(id));
  const open = pictured.filter(
    ({ id }) => !isDrawnOnShelf(id) && !linesWithoutPicture.includes(id),
  );
  expect(open.map(({ id, picture }) => [id, picture])).toEqual(
    open.map(({ id }) => [id, pictureBeside(id)]),
  );
  const decided = [...linePictures.flatMap(([, ids]) => ids), ...linesWithoutPicture];
  const known = pictured.map(({ id }) => id);
  expect(decided.filter((id) => !known.includes(id))).toEqual([]);
  expect(new Set(decided).size).toBe(decided.length);
});

test("nothing acts in a line about health, about what somebody feels or about a person", () => {
  const delicate = acting.flatMap((line) => {
    const proposal = proposalFor(line);
    const isDelicate = "nobody" in proposal && proposal.nobody !== "nothing";
    return isDelicate ? [`${line.id}: ${line.meaning}`] : [];
  });
  expect(delicate).toEqual([]);
});

test("the questions find what is delicate before they look at a small word", () => {
  expect(ask("I like it a lot.")).toEqual({ does: ["like", "a-lot"] });
  expect(ask("It hurts a lot.")).toEqual({ nobody: "health" });
  expect(ask("Did they like it a lot?")).toEqual({ nobody: "feelings" });
  expect(ask("I like my partner a lot.")).toEqual({ nobody: "people" });
  expect(ask("No chili, please.", "no-chili")).toEqual({ does: ["not"] });
  expect(ask("It doesn't work.", "no-chili")).toEqual({ nobody: "nothing" });
});

test("every small word that acts is said in its line", () => {
  const missing = acting.flatMap(({ id, spoken }) => {
    if (spoken === undefined) return [];
    const acts = actsOfWords(spoken, whoActsIn(id));
    const silent = (whoActsIn(id)?.does ?? []).filter((act) => !acts.includes(act));
    return silent.map((act) => `${id}: ${act}`);
  });
  expect(missing).toEqual([]);
});

test("in the Learner's own line each word does what it says, and a denied word gets only “not”", () => {
  expect(actsOf("like-it-a-lot")).toEqual(["like", "a-lot", "nod"]);
  expect(actsOf("not-spicy")).toEqual(["not", undefined, "nod"]);
  expect(actsOf("brought-you-something")).toEqual([
    undefined,
    undefined,
    undefined,
    "as-a-gift",
    "nod",
  ]);
});

test("where a thing moves or nobody acts, no word does anything, not even the polite one", () => {
  expect(actsOf("its-raining")).toEqual([undefined, undefined, undefined]);
  expect(new Set(actsOf("not-married-yet"))).toEqual(new Set([undefined]));
});
