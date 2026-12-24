import { buildUps } from "./data/library-map/build-ups.ts";
import { introWords } from "./data/library-map/intro-words.ts";
import { people } from "./data/library-map/people.ts";
import { toneItems } from "./data/library-map/tone-items.ts";
import { topics } from "./data/library-map/topics.ts";
import type {
  MapBuildUp,
  MapPhrase,
  MapScene,
  MapTopic,
  MapWord,
} from "./data/library-map/types.ts";
import { wordSets } from "./data/library-map/word-sets.ts";
import type { Manifest, ManifestItem, Topic } from "./parse/manifest.ts";

/** The Topic of everything recorded before the map: prices, dishes and the phrases the map replaced. */
export const beforeTheMap = "thin-slice";

/**
 * The manifest of the approved library map, so nothing on the map can be left undecided. The items of
 * `current` that the map does not have stay in their old Topic.
 */
export function manifestOfMap(current: Manifest): Manifest {
  const mapped = [
    ...topics.map(phraseTopic),
    ...wordSets.map(({ id, title, note, words }) =>
      wordTopic(
        { id, title },
        words.map((word) =>
          wordItem(word, `The Word Set "${title}"`, note === undefined ? [] : [note]),
        ),
      ),
    ),
    wordTopic(
      { id: "sound-spelling-intro", title: "Sound Spelling intro" },
      introWords.map((word) =>
        wordItem(word, `The Sound Spelling intro, on the screen "${word.screen}"`, [
          `Its Sound Spelling is ${word.soundSpelling}.`,
        ]),
      ),
    ),
    {
      ...wordTopic(
        { id: "tone-test", title: "Tone test" },
        toneItems.map((word) =>
          wordItem(word, "A blind test of the voice, one word at a time", [
            `Its tone is ${word.tone}.`,
            ...(word.soundSpelling === undefined
              ? []
              : [`Its Sound Spelling is ${word.soundSpelling}.`]),
          ]),
        ),
      ),
      isTestOnly: true,
    },
  ];
  const onTheMap = new Set(mapped.flatMap(({ items }) => items.map(({ id }) => id)));
  const older = current.topics.filter(({ id }) => id === beforeTheMap);
  return {
    topics: [
      ...mapped,
      ...older.map((topic) => ({
        ...topic,
        items: topic.items.filter(({ id }) => !onTheMap.has(id)),
      })),
    ],
  };
}

function phraseTopic(topic: MapTopic): Topic {
  const ids = new Set(topic.scenes.flatMap(({ phrases }) => phrases.map(({ id }) => id)));
  const own = buildUps.filter(({ steps }) =>
    steps.some((step) => "phraseId" in step && ids.has(step.phraseId)),
  );
  return {
    id: topic.id,
    title: topic.title,
    nativeReads: "sample",
    isTestOnly: false,
    items: [
      ...topic.scenes.flatMap((scene) =>
        scene.phrases.map((phrase) => phraseItem(phrase, scene, topic)),
      ),
      ...own.flatMap(({ verb, steps }) =>
        steps.flatMap((step) =>
          "id" in step ? [wordItem(step, `A step of the Build-up for "${verb}"`, [])] : [],
        ),
      ),
    ],
    buildUps: own.map(buildUp),
  };
}

function wordTopic(topic: Pick<Topic, "id" | "title">, items: ManifestItem[]): Topic {
  return { ...topic, nativeReads: "sample", isTestOnly: false, items, buildUps: [] };
}

function phraseItem(phrase: MapPhrase, scene: MapScene, { title, access }: MapTopic): ManifestItem {
  const { id, meaning, intent, hint, sentence, to, warnings, replies, cue, localUse, swapIn } =
    phrase;
  const { who, address } = people[to];
  return {
    kind: "phrase",
    id,
    situation: `${title}, ${scene.title}`,
    intent,
    sentence,
    access,
    replies: replies.length,
    ...(cue === undefined ? {} : { cue }),
    notes: [
      `The line means: ${meaning}`,
      `Said to: ${who}. Address: ${address}`,
      ...replies.map((reply) => `They may reply: ${reply}`),
      ...warnings.map((warning) => warningNotes[warning]),
      ...(localUse === undefined ? [] : [`How locals use it: ${localUse}`]),
      ...(swapIn === undefined ? [] : [`What a Learner swaps in: ${swapIn}`]),
      ...(hint === undefined ? [] : [`From an earlier review: ${hint}`]),
    ],
  };
}

function wordItem({ id, meaning }: MapWord, situation: string, notes: string[]): ManifestItem {
  return {
    kind: "word",
    id,
    situation,
    intent: `Say "${meaning}" on its own.`,
    sentence: "statement",
    ...(notes.length === 0 ? {} : { notes }),
  };
}

function buildUp({ verb, steps }: MapBuildUp): Topic["buildUps"][number] {
  return {
    id: `build-up-${verb.replaceAll(/[^a-z0-9]+/g, "-")}`,
    steps: steps.map((step) => ("id" in step ? { word: step.id } : { phrase: step.phraseId })),
  };
}

const warningNotes: Readonly<Record<MapPhrase["warnings"][number], string>> = {
  "word-for-word": "A word-for-word translation goes wrong here.",
  register: "The wrong register can offend or mislead here.",
};
