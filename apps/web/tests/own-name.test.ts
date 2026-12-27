import { createContentCatalog, voices, type TopicPhrase } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { quietPartOf } from "../src/audio/quiet-part.ts";
import { contentWithName, fitsName } from "../src/features/conversation/own-name.ts";
import { packCard, unpackCard } from "../src/features/topics/packed-cards.ts";

const library = createContentCatalog("user-testing", committedLibrary);
/** Every letter is as wide as an average one. */
const ruler = (name: string) => name.length * 0.6;
/** In the woman's clip the "s" of "Sam" sounds from 0.54 s, in the man's there is a pause from 0.76 s. */
const quietFrom = { male: 0.76, female: 0.54 };
const names = ["Walter", "Anna-Maria Li", "Samuel", "$& $1", "ธนา", "דוד", "李小龙", "Zoë 🌶"];

test.each(names)("the card says %s exactly as written, and makes no Thai for it", async (name) => {
  const example = await cardOf(library, "my-name-sam");
  const card = await cardOf(contentWithName(library, ` ${name} `, ruler), "my-name-sam");
  expect(card).toMatchObject({ id: "my-name-sam", meaning: `My name's ${name}.` });
  expect(card.replyVariants).toEqual(example.replyVariants);
  expect(card.tip).toBe("Thai often leaves out I, my and you.");
  for (const voice of voices) {
    const [line, before] = [card.lines[voice], example.lines[voice]];
    expect(line.thai).toBe("");
    expect(line.wordMeanings).toEqual(["name", "your name"]);
    expect(line.syllables.map(({ soundSpelling }) => soundSpelling)).toEqual(
      before.syllables.map(({ soundSpelling }) =>
        soundSpelling === "sɛɛm" ? name : soundSpelling,
      ),
    );
    const quiet = quietPartOf(line.clip?.url ?? "");
    expect(quiet?.from).toBeCloseTo(quietFrom[voice]);
    expect(quiet?.to).toBe(before.clip?.timing?.starts[2]);
    expect(line.clip?.url).not.toContain(name);
    expect(line.clip?.timing).toEqual(before.clip?.timing);
  }
});

test.each(names)("the question whether you are Sam asks for %s", async (name) => {
  const card = await cardOf(contentWithName(library, name, ruler), "thats-right");
  expect(card.cue).toBe(
    `Your neighbour Bee asks, “chʉ̂ʉ ${name} châi mái?”, your name's ${name}, right?`,
  );
});

test("only these two cards change, and every list says the name", async () => {
  const own = contentWithName(library, "Walter", ruler);
  const changed = own.phrases.filter((phrase, place) => phrase !== library.phrases[place]);
  expect(changed.map(({ meaning }) => meaning)).toEqual(["My name's Walter."]);
  const inTopics = own.topics.flatMap(({ scenes }) => scenes.flatMap(({ phrases }) => phrases));
  expect(inTopics.map(({ meaning }) => meaning)).toEqual(own.phrases.map(({ meaning }) => meaning));
  const [mine, before] = [await own.loadTopic("greetings"), await library.loadTopic("greetings")];
  const different = mine?.phrases.filter((card, place) => card !== before?.phrases[place]);
  expect(different?.map(({ id }) => id)).toEqual(["my-name-sam", "thats-right"]);
  for (const { id, cue, meaning, tip } of mine?.phrases ?? [])
    expect(`${id} ${cue} ${meaning} ${tip}`.replace("my-name-sam", "")).not.toMatch(
      /\bSam\b|sɛɛm/u,
    );
});

test.each(["", "   ", "Wolfeschlegelsteinhausenbergerdorff"])(
  "without a name that fits the line the example stays: %s",
  (name) => {
    expect(contentWithName(library, name, ruler)).toBe(library);
    expect(fitsName(name, ruler)).toBe(false);
  },
);

test.each(names)("a page hands over %s as it is", async (name) => {
  const { id, meaning, lines } = await cardOf(contentWithName(library, name, ruler), "my-name-sam");
  const { male, female } = unpackCard(packCard({ id, meaning, lines })).lines;
  expect(male.syllables).toEqual(lines.male.syllables);
  expect(female.syllables).toEqual(lines.female.syllables);
});

async function cardOf(content: typeof library, id: string): Promise<TopicPhrase> {
  const card = await content.getPhrase(id);
  if (card === undefined) throw new Error(`no phrase ${id}`);
  return card;
}
