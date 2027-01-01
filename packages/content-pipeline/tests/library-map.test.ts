import { expect, test } from "vitest";
import {
  conversationCountries,
  conversationOccupations,
  conversationPhrases,
  conversationReplies,
  moreConversationCountries,
  parseStudioPack,
  soundIntroScreens,
  setsOfPairs,
  wordGroups,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { hobbyUses } from "@streetthai/content/verb-lines";
import frozenLibrary from "../../../src/content/fixtures/frozen-library.json";
import greetings from "../lib/data/library/texts/greetings.json";
import introducingYourself from "../lib/data/library/texts/introducing-yourself.json";
import {
  buildUps,
  coreLines,
  introWords,
  newCoreWords,
  people,
  proposals,
  talkOnlyLines,
  talkPeople,
  toneItems,
  topics,
  verbFamilies,
  verdicts,
  wordSets,
} from "../library-map.ts";

/**
 * Agreed with the owner on 25 December 2026 (TOM-131). The first six Scenes are a day each. Since
 * TOM-178 the four lines for an emergency stand in one Scene. After the talks of 26 December the Learner has
 * "Please say that again." on the second day and "I can speak a little Thai." on the fourth. The owner
 * then said yes to "Yes, please.", "Three days." and "Please call the police!": 67 free phrases, and
 * 23 phrases in two of the Topics. On 27 December they moved "Three days." to directly after "I'm here on
 * holiday.", whose answer asks for it. The same day they said yes to a 68th free phrase, for this one only:
 * "How do you say … in Thai?", with which a Learner gets new words from the people around them. Later that day they moved "I'm from the UK." to the first day and "What do
 * you do?" to the sixth, because the Learner hears "Where are you from?" and the question about work there.
 */
const firstWeek = {
  greetings: [
    ["hello", "my-name-sam", "from-uk", "whats-your-name", "and-you", "thank-you"],
    ["sorry", "no-worries", "dont-understand", "speak-slowly", "say-that-again", "how-do-you-say"],
    ["how-much", "have-this-one", "no-thank-you", "yes-please", "bottle-of-water", "check-bill"],
    ["thats-right", "it-isnt", "ok-can-do", "speak-a-little-thai", "im-off-see-you"],
  ],
  "introducing-yourself": [
    ["where-from", "live-here", "on-holiday", "three-days", "nice-to-meet-you"],
    ["hows-it-going", "im-good", "do-you-like-thailand", "yes-i-like-it", "what-do-you-do"],
    [
      "eaten-yet",
      "eaten-already",
      "not-yet-hungry",
      "so-hot-today",
      "table-for-two",
      "delicious",
      "where-toilet",
    ],
    ["work-online", "im-a-teacher", "work-at-a-company", "studying", "retired"],
  ],
  "first-days": [
    ["sorry-what", "dont-know", "learning-thai", "thank-you-so-much"],
    ["eat-here", "not-spicy", "no-chili", "less-sweet"],
    ["takeaway", "no-bag", "can-i-pay-by-card", "pay-cash", "to-this-place", "stop-here"],
    ["where-off-to", "out-for-walk", "really-really-delicious", "awesome"],
    ["im-lost", "help-me", "call-an-ambulance", "to-hospital", "call-the-police"],
  ],
} as const;

const existing = frozenLibrary.map(parseStudioPack);
const existingPhrases = existing.flatMap((pack) => pack.phrases);
const scenes = topics.flatMap((topic) => topic.scenes);
const phrases = scenes.flatMap((scene) => scene.phrases);
const phraseIds = new Set(phrases.map(({ id }) => id));

test("every recordable item has its own id", () => {
  const ids = [
    ...phrases,
    ...buildUps.flatMap(({ steps }) => steps.filter((step) => "id" in step)),
    ...phrases.flatMap(({ variants = [], moreLines }) => [
      ...variants,
      ...(moreLines?.lines ?? []),
    ]),
    ...wordSets.flatMap(({ words }) => words),
    ...introWords,
    ...toneItems,
    ...newCoreWords,
    ...coreLines,
    ...talkOnlyLines,
  ].map(({ id }) => id);
  expect(repeated(ids)).toEqual([]);
  expect(repeated(phrases.map(({ meaning }) => meaning))).toEqual([]);
  expect(repeated([...topics, ...scenes].map(({ id }) => id))).toEqual([]);
});

test("an extra line of a phrase is in the app only with the sound of both voices", async () => {
  const lines = phrases.flatMap(({ moreLines }) => moreLines?.lines ?? []);
  const packs = await Promise.all(
    committedLibrary.entries.map(async ({ load }) => parseStudioPack(await load())),
  );
  const inApp = packs.flatMap(({ words }) => words);
  const silent = lines.filter(({ id }) => {
    const card = inApp.find((word) => word.id === id);
    return card !== undefined && !(card.lines.male?.clip && card.lines.female?.clip);
  });
  expect(lines.length).toBeGreaterThan(0);
  expect(silent).toEqual([]);
});

test("the library has the agreed size", () => {
  expect(topics).toHaveLength(24);
  expect(phrases.length).toBeGreaterThanOrEqual(190);
  expect(phrases.length).toBeLessThanOrEqual(530);
  expect(buildUps).toHaveLength(11);
  expect(toneItems).toHaveLength(40);
  const words = [...wordSets.flatMap((set) => set.words), ...newCoreWords];
  expect(words.length).toBeGreaterThanOrEqual(75);
  expect(words.length).toBeLessThanOrEqual(600);
});

test("the Sound Spelling intro has the words of its screens, and those that left it are proposed as cut, or kept without being said", () => {
  const cut = new Set(proposals.filter(({ decision }) => decision === "Cut").map(({ id }) => id));
  const ids = introWords.map(({ id }) => id).filter((id) => !cut.has(id));
  const inWordSets = new Set(wordSets.flatMap(({ words }) => words.map(({ id }) => id)));
  const said = soundIntroScreens.flat();
  const ownWords = new Set<string>(said.filter((id) => !inWordSets.has(id)));
  expect(ids.filter((id) => ownWords.has(id))).toEqual([...ownWords]);
  expect(ids.filter((id) => !ownWords.has(id))).toEqual(["intro-you-to-a-close-friend"]);
  expect(said.filter((id) => inWordSets.has(id))).toEqual(["word-do-walk"]);
});

test("the first conversation finds its phrases and occupations in the library", () => {
  const ids = [...Object.values(conversationPhrases), ...conversationOccupations];
  expect(ids.filter((id) => !phraseIds.has(id))).toEqual([]);
});

test("the neighbour's lines still say the words that the first conversation explains", () => {
  const { beeName, askCountry, niceToMeetYouToo } = conversationReplies;
  const conversationTexts = { ...greetings, ...introducingYourself };
  const said = [beeName, askCountry, niceToMeetYouToo].map(({ to, place, wordMeanings }) => {
    const words = conversationTexts[to].replies[place]?.line.split(" ") ?? [];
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

test("Topics hold 10-23 phrases in Scenes of 4-7", () => {
  const sizes = topics.map((topic) => ({
    id: topic.id,
    size: topic.scenes.reduce((sum, scene) => sum + scene.phrases.length, 0),
  }));
  expect(sizes.filter(({ size }) => size < 10 || size > 23)).toEqual([]);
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

test("the free Topics hold the 68 phrases of the agreed first week, Scene by Scene", () => {
  const free = topics
    .slice(0, 3)
    .map(({ id, scenes: own }) => [
      id,
      own.map((scene) => scene.phrases.map((phrase) => phrase.id)),
    ]);
  expect(Object.fromEntries(free)).toEqual(firstWeek);
  expect(Object.values(firstWeek).flat(2)).toHaveLength(68);
});

test("a learner needs 33 phrases for the first conversation, six a day at most", () => {
  const days = [...firstWeek.greetings, ...firstWeek["introducing-yourself"].slice(0, 2)];
  expect(days.map(({ length }) => length)).toEqual([6, 6, 6, 5, 5, 5]);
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

test("a phrase without replies has a cue, every other phrase one or two different replies", () => {
  const wrong = phrases.filter(({ cue, replies }) =>
    replies.length === 0 ? cue === undefined : replies.length > 2 || repeated(replies).length > 0,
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

test("a Word Set comes after the easier one that it builds on", () => {
  const met = wordGroups.flatMap(({ setIds }) => setIds);
  const tooEarly = wordSets.filter(
    ({ id, buildsOn }) =>
      buildsOn !== undefined &&
      !(met.indexOf(buildsOn) >= 0 && met.indexOf(buildsOn) < met.indexOf(id)),
  );
  expect(wordSets.find(({ id }) => id === "building-numbers")?.buildsOn).toBe("numbers");
  expect(tooEarly.map(({ id }) => id)).toEqual([]);
  expect(met[0]).toBe("numbers");
});

test("each Word Set has its place in one group of the list, and no group names a set that is not there", () => {
  const listed = wordGroups.flatMap(({ setIds }) => setIds);
  expect(listed.toSorted()).toEqual(wordSets.map(({ id }) => id).toSorted());
  const titles = wordGroups.map(({ title }) => title);
  const taken = new Set([...topics, ...wordSets].map(({ title }) => title));
  expect(titles.filter((title) => taken.has(title))).toEqual([]);
  expect(new Set(titles).size).toBe(titles.length);
});

test("one Word Set of a paid Topic is free, on the word of the owner, and stands first in its group", () => {
  const free = wordSets.filter(({ freeBy }) => freeBy !== undefined);
  expect(free.map(({ id, freeBy }) => [id, freeBy?.answer])).toEqual([["thai-dishes", "1.. Yes"]]);
  const group = wordGroups.find(({ setIds }) => setIds.includes("thai-dishes"));
  expect(group?.setIds[0]).toBe("thai-dishes");
});

test("a set of pairs is in the library and has no word without its partner", () => {
  const sets = setsOfPairs.map((id) => wordSets.find((set) => set.id === id));
  expect(sets.map((set) => (set?.words.length ?? 1) % 2)).toEqual(setsOfPairs.map(() => 0));
});

test("each word of the Hobbies has three lines, in the order of the set, and every recorded line is there", () => {
  const set = wordSets.find(({ id }) => id === "free-time-activities");
  expect(Object.keys(hobbyUses)).toEqual(set?.words.map(({ id }) => id));
  const uses = Object.values(hobbyUses);
  expect(uses.filter(({ length }) => length !== 3)).toEqual([]);
  const missing = uses.flat().filter((use) => {
    if ("line" in use) return false;
    const phrase = phrases.find(({ id }) => id === ("phrase" in use ? use.phrase : use.to));
    return phrase === undefined || ("answer" in use && !phrase.replies.includes(use.answer));
  });
  expect(missing).toEqual([]);
});

test("each Word Set stands in the Topic it was given", () => {
  expect(wordSetsInOrder().map(({ id, topicId }) => `${topicId}: ${id}`)).toMatchInlineSnapshot(`
    [
      "greetings: numbers",
      "greetings: building-numbers",
      "greetings: countries",
      "greetings: counting-words",
      "introducing-yourself: question-words",
      "introducing-yourself: when-and-how-often",
      "introducing-yourself: jobs",
      "first-days: everyday-actions",
      "reactions: animals",
      "about-me: family",
      "about-me: i-you-we",
      "about-me: minutes-hours-years",
      "street-food: foods",
      "street-food: coffee",
      "street-food: drinks",
      "street-food: tastes",
      "street-food: thai-dishes",
      "street-food: on-the-table",
      "street-food: fried-grilled-boiled",
      "shopping: toiletries",
      "shopping: opposites",
      "getting-around: where-things-are",
      "opinions: joining-words",
      "opinions: useful-verbs",
      "opinions: speaking-and-thinking",
      "opinions: good-bad-easy-difficult",
      "weather: weather-and-nature",
      "free-time: feelings",
      "free-time: free-time-activities",
      "fruit: fruits",
      "colours-clothes: colours",
      "colours-clothes: size-weight-age-speed",
      "colours-clothes: clothes",
      "transport: transport-words",
      "transport: places-in-town",
      "hotel: in-your-room",
      "errands: head-and-face",
      "plans: times",
      "plans: days",
      "plans: more-everyday-verbs",
      "visiting: people",
      "special-days: months",
      "health: arms-legs-back",
    ]
  `);
});

/** The owner's choice of 27 December 2026. Germany was left to us. */
const firstCountries = ["UK", "US", "Poland", "Australia", "Germany"];

test('every list of countries has the five first ones, and then the alphabet without "the"', () => {
  const { words = [] } = wordSets.find(({ id }) => id === "countries") ?? {};
  const names = words.map(({ meaning }) => countryIn(meaning));
  expect(names).toEqual(inOrder(names));
  expect(names.slice(0, 5)).toEqual(firstCountries);

  const card = phrases.find(({ id }) => id === "from-uk");
  const lines = new Map([card, ...(card?.variants ?? [])].map((line) => [line?.id, line?.meaning]));
  const said = (id: string) => countryIn(lines.get(id) ?? "");
  const shown = conversationCountries.map(said);
  expect(shown).toEqual(inOrder(shown));
  expect(shown.slice(0, 5)).toEqual(firstCountries);
  const further = moreConversationCountries.map(said);
  expect(further).toEqual(further.toSorted());
  expect([...shown, ...further].toSorted()).toEqual(
    [...lines.values()].map((line) => countryIn(line ?? "")).toSorted(),
  );
});

test("the set Bigger numbers goes up, from eleven to twelve thousand", () => {
  const { words = [] } = wordSets.find(({ id }) => id === "building-numbers") ?? {};
  expect(words.map(({ meaning }) => meaning)).toEqual([
    "eleven",
    "twelve",
    "twenty-one",
    "thirty-five",
    "forty-five",
    "sixty",
    "a hundred and twenty",
    "a hundred and fifty",
    "one thousand two hundred",
    "twelve thousand",
  ]);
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
    newCoreWords,
    coreLines,
    talkOnlyLines,
    talkPeople,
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

/** The Word Sets as Learners meet them: by the Topic of the phrase each ends on, then as in the map. */
function wordSetsInOrder() {
  return topics.flatMap((topic) => {
    const own = new Set(topic.scenes.flatMap((scene) => scene.phrases.map(({ id }) => id)));
    return wordSets
      .filter(({ endsOnPhraseId }) => own.has(endsOnPhraseId))
      .map(({ id, buildsOn }) => ({ id, buildsOn, topicId: topic.id }));
  });
}

/** The country in "I'm from the Netherlands." or "the Netherlands", as it stands in the alphabet. */
function countryIn(text: string): string {
  return text
    .replace(/^I'm from /u, "")
    .replace(/^the /u, "")
    .replace(/\.$/u, "");
}

function inOrder(names: readonly string[]): readonly string[] {
  const rest = names.filter((name) => !firstCountries.includes(name));
  return [...firstCountries, ...rest.toSorted()];
}
