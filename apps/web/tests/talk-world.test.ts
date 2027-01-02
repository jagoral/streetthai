import { linesIn, parseTalkRecord, type TalkWorld } from "@streetthai/talk";
import { street } from "@streetthai/talk/street";
import { expect, test } from "vitest";
import {
  addressesAhead,
  hasLinesFor,
  talkWorld,
  type LearnerNow,
  type OnPhone,
} from "../src/features/talk-page/talk-world.ts";
import { TalkPhone } from "./talk-phone.ts";

const record = parseTalkRecord(null);

async function worldWith(now: Partial<LearnerNow> = {}, onPhone?: OnPhone) {
  const phone = new TalkPhone();
  const talk = phone.open();
  const learner = { ...phone.learner(talk), ...now };
  const texts = await phone.textsOf(talk, learner);
  return { texts, learner, world: talkWorld(texts, learner, onPhone) };
}

const own = [
  ...new Set(linesIn(street).flatMap(({ line, by }) => (by === "learner" ? [line] : []))),
];
const playableIn = ({ library }: TalkWorld) =>
  own.filter((line) => library.lengthOf({ line, voice: "female" }) !== undefined);

test("the talk says also the lines of the Thailand Pass, and never asks who has it", async () => {
  const { world, texts } = await worldWith();
  const isOfPass = (line: string) => texts.lines.find(line, "female")?.access === "pass";
  const recorded = own.filter((line) => texts.lines.find(line, "female")?.spoken.clip);
  expect(playableIn(world)).toEqual(recorded);
  expect(recorded.filter(isOfPass).length).toBeGreaterThan(5);
});

test("without a signal a line plays only when its recording is on the phone", async () => {
  const { world, texts } = await worldWith({}, new Set());
  expect(playableIn(world)).toEqual([]);
  const hello = texts.lines.find("hello", "female")?.spoken.clip?.url ?? "";
  const one = await worldWith({}, new Set([hello]));
  expect(playableIn(one.world)).toEqual(["hello"]);
});

test("nobody says where they are from before they chose a country", async () => {
  const { world } = await worldWith();
  expect(world.ownLines).toEqual({ "from-uk": "country-not-chosen" });
  expect(playableIn(world)).not.toContain("country-not-chosen");
  const german = await worldWith({ country: "from-germany" });
  expect(german.world.ownLines).toEqual({ "from-uk": "from-germany" });
});

test("a dish has the English of the word that the Learner says for it, and its kinds", async () => {
  const { world } = await worldWith();
  const dishes = world.library.answersIn("dishes");
  const friedRice = dishes.find(({ id }) => id === "khao-pad");
  expect(friedRice?.words).toBe("fried rice");
  expect(friedRice?.kinds?.map(({ name, words }) => [name, words])).toEqual(
    expect.arrayContaining([
      ["Chicken", "fried rice with chicken"],
      ["Just fried rice", "fried rice"],
    ]),
  );
  const all = dishes.flatMap(({ kinds = [] }) => kinds.map((kind) => kind.words));
  expect(all).toContain("plain pad thai");
  expect(all.filter((kind) => /with (plain|just)/.test(kind ?? ""))).toEqual([]);
});

test("whatever the cook brings instead has a name", async () => {
  const { world } = await worldWith();
  const near = world.library.near({ line: "order-khao-pad-chicken", voice: "female" });
  expect(near.map(({ word }) => word).toSorted()).toEqual(["pork", "seafood", "shrimp"]);
});

test("a line of “Learn it next” has its words and its recording before the talk", async () => {
  const wanted = ["wifi-password"];
  const { world, texts } = await worldWith({ learnNow: () => wanted });
  const clip = texts.lines.find("wifi-password", "female")?.spoken.clip?.url;
  expect(clip).toBeDefined();
  expect(addressesAhead(record, world, texts, wanted)).toContain(clip);
  expect(addressesAhead(record, world, texts, [])).not.toContain(clip);
});

test("the recordings of the next talk have their addresses, and no line is missing in the texts", async () => {
  const { world, texts, learner } = await worldWith();
  const urls = addressesAhead(record, world, texts, []);
  expect(urls.length).toBeGreaterThan(20);
  expect(new Set(urls).size).toBe(urls.length);
  expect(hasLinesFor(texts, record, learner)).toBe(true);
  const saved = { ...learner, saved: ["line-that-nobody-loaded"] };
  expect(hasLinesFor(texts, record, saved)).toBe(false);
});
