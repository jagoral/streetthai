import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import {
  hasBothVoices,
  indexOf,
  lineWords,
  parseStudioPack,
  retiredPhrases,
  type PhraseCard,
  type PhraseLine,
  type StudioPack,
  type Voice,
  type WordCard,
  soundIntroPack,
  soundIntroScreens,
} from "../../packages/content/index.ts";
import { listsOf } from "../../packages/content/lists.ts";
import { orderLinesOf } from "../../packages/content/order-lines.ts";
import { replyMeaningsOf } from "../../packages/content/replies.ts";
import { talkLinesOf } from "../../packages/content/talk-lines.ts";
import { topicLinesOf } from "../../packages/content/topic-lines.ts";
import { verbLinesOf } from "../../packages/content/verb-lines.ts";
import {
  buildUps,
  cuesOf,
  fullerVersionsOf,
  goodToKnowOf,
  introWords,
  topics as mapTopics,
  wordSets,
  type MapPhrase,
  type MapWord,
  type MapWordSet,
} from "../../packages/content-pipeline/library-map.ts";

/** Thrown when the command would overwrite the packs of the working copy it runs in. */
class WorkingCopyError extends Error {
  constructor() {
    super(
      "Name another checkout: bun tools/library-size/fill-library.ts <folder>. Only CI fills its own.",
    );
    this.name = "WorkingCopyError";
  }
}

/**
 * Fills a checkout with a pack for every Topic of the library map, so its build has the size the app
 * will have. Each phrase of the map, each step of its Build-ups, and each line that belongs to a phrase, as
 * "Less oil" belongs to "Less spicy", gets its own id, meaning and clip addresses and the lines of a published
 * card, its own if it has one, so nothing here is new Thai. So does each word of the Sound Spelling intro and
 * of each Word Set, which keeps its own card too. A line without Word Meanings gets some of
 * usual length. A phrase that left the app stays out, although the map still holds it. The result is measured
 * and never committed.
 */
const repoRoot = resolve(import.meta.dirname, "../..");
const root = resolve(process.argv[2] ?? repoRoot);
if (root === repoRoot && process.env["CI"] !== "true") throw new WorkingCopyError();

const topics = mapTopics.map((topic) => ({
  ...topic,
  scenes: topic.scenes.map((scene) => ({
    ...scene,
    phrases: scene.phrases.filter(({ id }) => !retiredPhrases.has(id)),
  })),
}));
const usualMeanings = ["yes or no?", "scan", "holy basil", "pay"];
const packsFolder = join(root, "src/content/packs");
const names = (await readdir(packsFolder)).toSorted();
const published = await Promise.all(
  names.map(async (name) =>
    parseStudioPack(JSON.parse(await readFile(join(packsFolder, name), "utf8"))),
  ),
);
const cards = published.flatMap(({ phrases }) => phrases);
const wordCards = published.flatMap(({ words }) => words).filter(hasBothVoices);
const made = [...topics.map(packOf), ...wordSets.map(setPack), introPack()];
const filled = [...made, ...published.filter(({ id }) => made.every((pack) => pack.id !== id))];

for (const name of names) await rm(join(packsFolder, name));
for (const pack of filled) {
  await writeFile(join(packsFolder, `${pack.id}.json`), JSON.stringify(pack));
}
await writeFile(join(root, "src/content/index.json"), JSON.stringify(indexOf(filled)));
await writeFile(join(root, "src/content/lists.json"), JSON.stringify(listsOf(filled)));
await writeFile(join(root, "src/content/order-lines.json"), JSON.stringify(orderLinesOf(filled)));
await writeFile(join(root, "src/content/verb-lines.json"), JSON.stringify(verbLinesOf(filled)));
await writeFile(join(root, "src/content/topic-lines.json"), JSON.stringify(topicLinesOf(filled)));
await writeFile(join(root, "src/content/talk-lines.json"), JSON.stringify(talkLinesOf(filled)));
await writeFile(join(root, "src/content/replies.json"), JSON.stringify(replyMeaningsOf(filled)));
await fillRegistry(filled.map(({ id }) => id));
console.log(
  `Filled ${root} with ${filled.length} packs and ${topics.flatMap(({ scenes }) => scenes.flatMap(({ phrases }) => phrases)).length} phrases.`,
);

function packOf(topic: (typeof topics)[number]) {
  const { id, title, access, story, canSay, scenes, bestKnown } = topic;
  const phrases = scenes.flatMap((scene) => scene.phrases);
  const own = buildUps.filter(({ steps }) =>
    steps.some(
      (step) => "phraseId" in step && phrases.some((phrase) => phrase.id === step.phraseId),
    ),
  );
  return parseStudioPack({
    id,
    automatedChecksPassed: true,
    spotCheck: null,
    isWhole: true,
    topic: {
      title,
      access,
      story,
      canSay,
      cultureNotes: [],
      scenes: scenes.map((scene) => ({
        id: scene.id,
        title: scene.title,
        phrases: scene.phrases.map((phrase) => phrase.id),
      })),
      bestKnown,
      ...fullerVersionsOf(topic),
      ...goodToKnowOf(topic),
      ...cuesOf(topic),
    },
    phrases: phrases.map(cardOf),
    prices: [],
    dishes: [],
    words: [
      ...phrases.flatMap((phrase) => (phrase.variants ?? []).map(variantOf(phrase))),
      ...phrases.flatMap(({ moreLines }) => (moreLines?.lines ?? []).map(wordOf)),
      ...own.flatMap(({ steps }) =>
        steps.flatMap((step, index) => ("id" in step ? [wordOf(step, index)] : [])),
      ),
    ],
    buildUps: own.map(({ verb, steps }) => ({
      id: `build-up-${verb}`,
      steps: steps.map((step) => ("id" in step ? { word: step.id } : { phrase: step.phraseId })),
    })),
  });
}

function setPack({ id, title, note, words, endsOnPhraseId, freeBy }: MapWordSet) {
  return parseStudioPack({
    id,
    isWhole: true,
    automatedChecksPassed: true,
    spotCheck: null,
    wordSet: {
      title,
      ...(note === undefined ? {} : { note }),
      endsOn: endsOnPhraseId,
      ...(freeBy === undefined ? {} : { access: "free" as const }),
    },
    phrases: [],
    prices: [],
    dishes: [],
    words: words.map(wordOf),
  });
}

function introPack() {
  return parseStudioPack({
    id: soundIntroPack,
    isWhole: true,
    automatedChecksPassed: true,
    spotCheck: null,
    phrases: [],
    prices: [],
    dishes: [],
    words: introWords
      .filter(({ id }) => soundIntroScreens.flat().some((shown) => shown === id))
      .map(wordOf),
  });
}

/** A variant without a card borrows the line of its own phrase, so it has as many words as the real one. */
function variantOf(phrase: MapPhrase) {
  const model = cards.find(({ id }) => id === phrase.id);
  return (variant: MapWord, index: number): WordCard => {
    const card = wordOf(variant, index);
    if (model === undefined || wordCards.some(({ id }) => id === variant.id)) return card;
    return { ...card, lines: withMeanings(linesOf(model.lines, variant.id)) };
  };
}

function wordOf({ id, meaning }: Pick<MapWord, "id" | "meaning">, index: number): WordCard {
  const own = wordCards.find((card) => card.id === id);
  if (own !== undefined) return { ...own, lines: linesOf(own.lines, id) };
  const model = cards[(id.length + index) % cards.length];
  if (model === undefined) throw new TypeError("the packs have no phrase");
  return { id, status: "generated", meaning, lines: withMeanings(linesOf(model.lines, id)) };
}

function cardOf(phrase: MapPhrase, index: number): PhraseCard {
  const model =
    cards.find(({ id }) => id === phrase.id) ??
    cards[(phrase.id.length * 7 + index) % cards.length];
  if (model === undefined) throw new TypeError("the packs have no phrase");
  return {
    ...(cueStandsInTopic(phrase) ? withoutCue(model) : model),
    id: phrase.id,
    meaning: phrase.meaning,
    lines: withMeanings(linesOf(model.lines, phrase.id)),
    replyVariants: model.replyVariants.map((reply, at) => ({
      ...reply,
      lines: linesOf(reply.lines, `${phrase.id}-reply-${at + 1}`),
    })),
  };
}

/** The Topic of the pack holds the Cue of a phrase with replies, and a phrase never has two. */
function cueStandsInTopic({ cue, replies }: MapPhrase): boolean {
  return cue !== undefined && replies.length > 0;
}

function withoutCue({ cue: _cue, ...card }: PhraseCard): PhraseCard {
  return card;
}

function linesOf<Line extends ClippedLine>(
  lines: Readonly<Record<Voice, Line>>,
  name: string,
): Record<Voice, Line> {
  return {
    male: lineOf(lines.male, `${name}-male`),
    female: lineOf(lines.female, `${name}-female`),
  };
}

function withMeanings(lines: Readonly<Record<Voice, PhraseLine>>): Record<Voice, PhraseLine> {
  return { male: explained(lines.male), female: explained(lines.female) };
}

function explained(line: PhraseLine): PhraseLine {
  if (line.wordMeanings !== undefined) return line;
  const words = lineWords(line).filter(({ isParticle }) => !isParticle);
  return { ...line, wordMeanings: words.map((_word, index) => usualMeanings[index % 4] ?? "") };
}

function lineOf<Line extends ClippedLine>(line: Line, name: string): Line {
  if (line.clip === undefined) return line;
  const url = `https://audio.streetthai.app/preview/library-size/${name}.mp3`;
  return { ...line, clip: { ...line.clip, url } };
}

type ClippedLine = Pick<PhraseLine, "clip">;

/** Lists the packs in packages/content/lib/packs.ts, each still behind its own import. */
async function fillRegistry(ids: readonly StudioPack["id"][]): Promise<void> {
  const file = join(root, "packages/content/lib/packs.ts");
  const source = await readFile(file, "utf8");
  const start = source.indexOf("const committedPackEntries");
  const end = source.indexOf("];", start) + 2;
  const entries = ids.map(
    (id) =>
      `{ id: "${id}", async load() { const module = await import("../../../src/content/packs/${id}.json"); return module.default; } },`,
  );
  const list = `const committedPackEntries: readonly PackEntry[] = [\n${entries.join("\n")}\n];`;
  await writeFile(file, source.slice(0, start) + list + source.slice(end));
}
