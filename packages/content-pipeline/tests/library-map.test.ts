import { expect, test } from "vitest";
import {
  conversationOccupations,
  conversationPhrases,
  conversationReplies,
  parseStudioPack,
  soundIntroScreens,
} from "@streetthai/content";
import frozenLibrary from "../../../src/content/fixtures/frozen-library.json";
import introducingYourself from "../lib/data/library/texts/introducing-yourself.json";
import {
  buildUps,
  introWords,
  people,
  proposals,
  toneItems,
  topics,
  verbFamilies,
  verdicts,
  wordSets,
} from "../library-map.ts";

const existing = frozenLibrary.map(parseStudioPack);
const existingPhrases = existing.flatMap((pack) => pack.phrases);
const scenes = topics.flatMap((topic) => topic.scenes);
const phrases = scenes.flatMap((scene) => scene.phrases);
const phraseIds = new Set(phrases.map(({ id }) => id));

test("every recordable item has its own id", () => {
  const ids = [
    ...phrases,
    ...buildUps.flatMap(({ steps }) => steps.filter((step) => "id" in step)),
    ...phrases.flatMap(({ variants = [] }) => variants),
    ...wordSets.flatMap(({ words }) => words),
    ...introWords,
    ...toneItems,
  ].map(({ id }) => id);
  expect(repeated(ids)).toEqual([]);
  expect(repeated(phrases.map(({ meaning }) => meaning))).toEqual([]);
  expect(repeated([...topics, ...scenes].map(({ id }) => id))).toEqual([]);
});

test("the library has the agreed size", () => {
  expect(topics).toHaveLength(24);
  expect(phrases.length).toBeGreaterThanOrEqual(190);
  expect(phrases.length).toBeLessThanOrEqual(530);
  expect(buildUps).toHaveLength(11);
  expect(toneItems).toHaveLength(40);
  const words = wordSets.flatMap((set) => set.words);
  expect(words.length).toBeGreaterThanOrEqual(75);
  expect(words.length).toBeLessThanOrEqual(490);
});

test("the Sound Spelling intro has the words of its screens, and those that left it are proposed as cut", () => {
  const cut = new Set(proposals.filter(({ decision }) => decision === "Cut").map(({ id }) => id));
  const ids = introWords.map(({ id }) => id).filter((id) => !cut.has(id));
  expect(ids).toEqual(soundIntroScreens.flat());
});

test("the first conversation finds its phrases and occupations in the library", () => {
  const ids = [...Object.values(conversationPhrases), ...conversationOccupations];
  expect(ids.filter((id) => !phraseIds.has(id))).toEqual([]);
});

test("the neighbour's lines still say the words that the first conversation explains", () => {
  const { beeName, askCountry, niceToMeetYouToo } = conversationReplies;
  const said = [beeName, askCountry, niceToMeetYouToo].map(({ to, place, wordMeanings }) => {
    const words = introducingYourself[to].replies[place]?.line.split(" ") ?? [];
    const spelled = words.flatMap((word) => word.split("=")[1]?.replaceAll(/:[a-z]/gu, "") ?? []);
    return spelled.map((word, at) => [word, wordMeanings[at]]);
  });
  expect(said).toEqual([
    [
      ["chʉ̂ʉ", "name"],
      ["bii", "Bee"],
    ],
    [
      ["maa", "come"],
      ["jàak", "from"],
      ["nǎi", "where"],
    ],
    [["chên-gan", "likewise"]],
  ]);
});

test("Topics hold 10-22 phrases in Scenes of 4-7", () => {
  const sizes = topics.map((topic) => ({
    id: topic.id,
    size: topic.scenes.reduce((sum, scene) => sum + scene.phrases.length, 0),
  }));
  expect(sizes.filter(({ size }) => size < 10 || size > 22)).toEqual([]);
  const wrongScenes = scenes.filter(({ phrases: { length } }) => length < 4 || length > 7);
  expect(wrongScenes.map(({ id }) => id)).toEqual([]);
});

test("stories stay within 35 words and culture notes within 60", () => {
  expect(topics.filter(({ story }) => wordCount(story) > 35).map(({ id }) => id)).toEqual([]);
  const notes = topics.flatMap(({ cultureNotes }) => cultureNotes);
  expect(notes.filter(({ text }) => wordCount(text) > 60).map(({ title }) => title)).toEqual([]);
});

test("only the first three Topics are free", () => {
  expect(topics.slice(0, 3).map(({ id }) => id)).toEqual([
    "greetings",
    "introducing-yourself",
    "first-days",
  ]);
  expect(topics.map(({ access }) => access)).toEqual([
    "free",
    "free",
    "free",
    ...topics.slice(3).map(() => "pass"),
  ]);
});

test("Greetings and small talk holds the 19 agreed phrases", () => {
  expect(idsIn("greetings").toSorted()).toEqual(
    [
      "hello",
      "eaten-yet",
      "eaten-already",
      "not-yet-hungry",
      "where-off-to",
      "out-for-walk",
      "hows-it-going",
      "im-good",
      "table-for-two",
      "slept-well",
      "long-time-no-see",
      "thank-you",
      "thank-you-so-much",
      "sorry",
      "so-hot-today",
      "really-really-delicious",
      "awesome",
      "im-off-see-you",
      "take-care",
    ].toSorted(),
  );
  expect(topics[0]?.cultureNotes).toHaveLength(2);
});

test("Introducing yourself holds the lines of the first conversation", () => {
  expect(idsIn("introducing-yourself")).toEqual([
    "my-name-sam",
    "and-you",
    "whats-your-name",
    "sorry-what",
    "say-that-again",
    "nice-to-meet-you",
    "where-from",
    "from-uk",
    "on-holiday",
    "live-here",
    "what-do-you-do",
    "work-online",
    "im-a-teacher",
    "work-at-a-company",
    "studying",
    "retired",
  ]);
});

test("a fuller version comes after its simple phrase, which is not a fuller version itself", () => {
  const wrong = phrases.filter(({ fullerVersionOf }, index) => {
    if (fullerVersionOf === undefined) return false;
    const simple = phrases.slice(0, index).find(({ id }) => id === fullerVersionOf);
    return simple === undefined || simple.fullerVersionOf !== undefined;
  });
  expect(wrong.map(({ id }) => id)).toEqual([]);
});

test("a simple phrase has one fuller version at most", () => {
  expect(repeated(phrases.flatMap(({ fullerVersionOf }) => fullerVersionOf ?? []))).toEqual([]);
});

test("First days holds today's free phrases and the emergency lines the owner made free", () => {
  const freeToday = existing
    .filter(({ topic }) => topic?.access === "free")
    .flatMap((pack) => pack.phrases);
  expect(idsIn("first-days").toSorted()).toEqual(
    [
      ...freeToday.map(({ id }) => id),
      "help-me",
      "to-hospital",
      "im-lost",
      "call-an-ambulance",
    ].toSorted(),
  );
});

test("everything the friends asked for is in", () => {
  const askedFor = [
    "hello",
    "hows-it-going",
    "im-off-see-you",
    "slept-well",
    "eaten-yet",
    "really-really-delicious",
    "awesome",
    "from-uk",
    "im-thirty",
    "on-holiday",
    "work-online",
    "learning-thai",
    "the-red-one",
    "like-mango-best",
  ];
  expect(askedFor.filter((id) => !phraseIds.has(id))).toEqual([]);
  const setIds = wordSets.map(({ id }) => id);
  expect(["colours", "fruits"].filter((id) => !setIds.includes(id))).toEqual([]);
});

test("every existing phrase has one verdict, and the map follows it", () => {
  expect(verdicts.map(({ id }) => id).toSorted()).toEqual(
    existingPhrases.map(({ id }) => id).toSorted(),
  );
  const ignored = verdicts.filter((verdict) =>
    verdict.verdict === "replace"
      ? phraseIds.has(verdict.id) || !phraseIds.has(verdict.replacedBy)
      : !phraseIds.has(verdict.id),
  );
  expect(ignored).toEqual([]);
});

test("every verb family is in at least three phrases", () => {
  const rare = Object.keys(verbFamilies).filter(
    (family) => phrases.filter(({ verbs }) => verbs.some((verb) => verb === family)).length < 3,
  );
  expect(rare).toEqual([]);
});

test("every person is spoken to", () => {
  const spokenTo = new Set<string>(phrases.map(({ to }) => to));
  expect(Object.keys(people).filter((person) => !spokenTo.has(person))).toEqual([]);
});

test("a reaction has a cue and no replies, every other phrase one or two different replies", () => {
  const wrong = phrases.filter(({ cue, replies }) =>
    cue === undefined
      ? replies.length < 1 || replies.length > 2 || repeated(replies).length > 0
      : replies.length > 0,
  );
  expect(wrong.map(({ id }) => id)).toEqual([]);
});

test("a register warning says how locals use the line", () => {
  const silent = phrases.filter(
    ({ warnings, localUse }) => warnings.includes("register") && localUse === undefined,
  );
  expect(silent.map(({ id }) => id)).toEqual([]);
});

test("a Build-up has 3-5 steps of one Topic and ends on a phrase with its verb", () => {
  const wrong = buildUps.filter(({ verb, steps }) => {
    const stepIds = steps.flatMap((step) => ("phraseId" in step ? [step.phraseId] : []));
    const last = steps.at(-1);
    const ending = phrases.find(({ id }) => last && "phraseId" in last && id === last.phraseId);
    return (
      steps.length < 3 ||
      steps.length > 5 ||
      ending?.verbs.includes(verb) !== true ||
      !topics.some(({ id }) => stepIds.every((stepId) => idsIn(id).includes(stepId)))
    );
  });
  expect(wrong).toEqual([]);
});

test("every Word Set ends on a phrase of the map", () => {
  expect(wordSets.filter(({ endsOnPhraseId }) => !phraseIds.has(endsOnPhraseId))).toEqual([]);
});

test("the words of a tone group have different tones and one bare spelling", () => {
  const groups = Map.groupBy(toneItems, ({ group }) => group);
  const wrong = [...groups.values()].filter((items) => {
    const spellings = items.flatMap(({ soundSpelling }) => soundSpelling ?? []).map(withoutTone);
    return (
      items.length < 2 ||
      repeated(items.map(({ tone }) => tone)).length > 0 ||
      new Set(spellings).size > 1
    );
  });
  expect(wrong).toEqual([]);
});

test("the map holds no Thai script and no allergy wording", () => {
  const text = JSON.stringify([
    topics,
    people,
    verbFamilies,
    verdicts,
    buildUps,
    wordSets,
    introWords,
    toneItems,
  ]);
  expect(text).not.toMatch(/\p{Script=Thai}/u);
  expect(text).not.toMatch(/allerg/i);
});

function idsIn(topicId: string): string[] {
  const topic = topics.find(({ id }) => id === topicId);
  return topic?.scenes.flatMap((scene) => scene.phrases.map(({ id }) => id)) ?? [];
}

function repeated(values: readonly string[]): string[] {
  return values.filter((value, index) => values.indexOf(value) !== index);
}

function wordCount(text: string): number {
  return text.split(/\s+/).length;
}

function withoutTone(spelling: string): string {
  return spelling.normalize("NFD").replaceAll(/[\u0300\u0301\u0302\u030C]/g, "");
}
