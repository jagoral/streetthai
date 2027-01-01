import { dishOrders, type DishOrder } from "@streetthai/content/dish-orders";
import { newHobbyLines, newVerbLines } from "@streetthai/content/verb-lines";
import { buildUps } from "./data/library-map/build-ups.ts";
import { coreLines } from "./data/library-map/core-lines.ts";
import { newCoreWords } from "./data/library-map/core-words.ts";
import { introWords } from "./data/library-map/intro-words.ts";
import { people } from "./data/library-map/people.ts";
import { talkOnlyLines } from "./data/library-map/talk-only-lines.ts";
import { talkPeople } from "./data/library-map/talk-people.ts";
import { toneItems } from "./data/library-map/tone-items.ts";
import { topics } from "./data/library-map/topics.ts";
import type {
  CoreLine,
  ExistingPhraseVerdict,
  MapBuildUp,
  MapPhrase,
  MapScene,
  TalkOnlyLine,
  MapTopic,
  MapWord,
  NewCoreWord,
} from "./data/library-map/types.ts";
import { verdicts } from "./data/library-map/verdicts.ts";
import { wordSets } from "./data/library-map/word-sets.ts";
import { cuesOf } from "./cues.ts";
import { confirmedNotes } from "./culture-notes.ts";
import { fullerVersionsOf } from "./fuller-versions.ts";
import { goodToKnowOf } from "./good-to-know.ts";
import type { Manifest, ManifestItem, Topic, WordBrief } from "./parse/manifest.ts";

/** The Topic of the prices and dishes, which were recorded before the map. */
export const beforeTheMap = "thin-slice";

/**
 * The manifest of the approved library map, so nothing on the map can be left undecided. A phrase the
 * map replaced keeps its brief from `current` and stands right before its replacement, until the owner
 * cuts it. The prices and dishes stay in their own Topic, and the short orders of the dishes and the
 * new lines of the verbs join them.
 */
export function manifestOfMap(
  current: Manifest,
  phraseVerdicts: readonly ExistingPhraseVerdict[] = verdicts,
): Manifest {
  const briefs = new Map(
    current.topics.flatMap(({ items }) => items.map((item) => [item.id, item] as const)),
  );
  const replacedIn = ({ phrases }: MapScene) =>
    new Map(
      phrases.flatMap(({ id }) => {
        const old = phraseVerdicts.flatMap((verdict) => {
          if (verdict.verdict !== "replace" || verdict.replacedBy !== id) return [];
          const brief = briefs.get(verdict.id);
          if (brief?.kind !== "phrase") return [];
          const { replacedBy: _replacedBy, ...phrase } = brief;
          return [verdict.leavesAtOnce ? phrase : { ...phrase, replacedBy: id }];
        });
        return old.length === 0 ? [] : [[id, old] as const];
      }),
    );
  const mapped = [
    ...topics.map((topic) => phraseTopic(topic, replacedIn)),
    ...wordSets.map(({ id, title, note, words, endsOnPhraseId, freeBy }) => ({
      ...wordTopic(
        { id, title },
        words.map((word) =>
          wordItem(word, `The Word Set "${title}"`, note === undefined ? [] : [note]),
        ),
      ),
      wordSet: {
        ...(note === undefined ? {} : { note }),
        endsOn: endsOnPhraseId,
        ...(freeBy === undefined ? {} : { access: "free" as const }),
      },
    })),
    wordTopic({ id: "core-words", title: "Core words" }, [
      ...newCoreWords.map(coreWordItem),
      ...coreLines.map(shortLineItem),
    ]),
    {
      ...wordTopic(
        { id: "talk-only-lines", title: "Lines of the talks" },
        talkOnlyLines.map(talkOnlyItem),
      ),
      recordsInOrder: true as const,
    },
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
  const joining = [
    ...Object.values(dishOrders).flatMap(({ orders }) => orders.map(orderItem)),
    ...[...newVerbLines, ...newHobbyLines].map(({ line, ...rest }) =>
      shortLineItem({ id: line, ...rest }),
    ),
  ];
  const onTheMap = new Set(
    [...mapped.flatMap(({ items }) => items), ...joining].map(({ id }) => id),
  );
  const older = current.topics.filter(({ id }) => id === beforeTheMap);
  return {
    topics: [
      ...mapped,
      ...older.map((topic) => ({
        ...topic,
        items: [...topic.items.filter(({ id }) => !onTheMap.has(id)), ...joining],
      })),
    ],
  };
}

interface WordItem extends WordBrief {
  kind: "word";
}

/** The older phrases of a Scene, by the id of the phrase that replaces them. */
type ReplacedIn = (scene: MapScene) => ReadonlyMap<string, readonly ManifestItem[]>;

function phraseTopic(topic: MapTopic, replacedIn: ReplacedIn): Topic {
  const scenes = topic.scenes.map((scene) => {
    const replaced = replacedIn(scene);
    const items = scene.phrases.flatMap((phrase) => [
      ...(replaced.get(phrase.id) ?? []),
      phraseItem(phrase, scene, topic),
    ]);
    return { id: scene.id, title: scene.title, items };
  });
  const ids = new Set(topic.scenes.flatMap(({ phrases }) => phrases.map(({ id }) => id)));
  const own = buildUps.filter(({ steps }) =>
    steps.some((step) => "phraseId" in step && ids.has(step.phraseId)),
  );
  return {
    id: topic.id,
    title: topic.title,
    about: {
      access: topic.access,
      story: topic.story,
      ...(topic.canSay === undefined ? {} : { canSay: topic.canSay }),
      cultureNotes: confirmedNotes(topic.cultureNotes),
      scenes: scenes.map(({ items, ...scene }) => ({
        ...scene,
        phrases: items.map(({ id }) => id),
      })),
      bestKnown: topic.bestKnown,
      ...fullerVersionsOf(topic),
      ...goodToKnowOf(topic),
      ...cuesOf(topic),
    },
    nativeReads: "sample",
    isTestOnly: false,
    items: [
      ...scenes.flatMap(({ items }) => items),
      ...topic.scenes.flatMap(({ phrases }) => phrases.flatMap(variantItems)),
      ...topic.scenes.flatMap(({ phrases }) => phrases.flatMap(moreLineItems)),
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

function phraseItem(phrase: MapPhrase, scene: MapScene, { title }: MapTopic): ManifestItem {
  const { id, meaning, fullerVersionOf, intent, hint, sentence, to, warnings, replies, cue } =
    phrase;
  const { localUse, swapIn } = phrase;
  const { who, address } = people[to];
  const fuller =
    fullerVersionOf === undefined
      ? ""
      : `. The longer or more polite version of: ${meaningOf(fullerVersionOf)}`;
  return {
    kind: "phrase",
    id,
    situation: `${title}, ${scene.title}${fuller}`,
    intent,
    sentence,
    replies: replies.length,
    ...(cue === undefined || replies.length > 0 ? {} : { cue }),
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

/** The meaning of a phrase of the map. A test finds a link to a phrase that is not there. */
function meaningOf(phraseId: string): string {
  const phrases = topics.flatMap(({ scenes }) => scenes.flatMap((scene) => scene.phrases));
  return phrases.find(({ id }) => id === phraseId)?.meaning ?? phraseId;
}

function wordItem({ id, meaning }: MapWord, situation: string, notes: string[]): WordItem {
  return {
    kind: "word",
    id,
    situation,
    intent: `Say "${meaning}" on its own.`,
    sentence: "statement",
    ...(notes.length === 0 ? {} : { notes }),
  };
}

function variantItems({ meaning, variants = [], to }: MapPhrase): readonly ManifestItem[] {
  return variants.map((variant) =>
    wordItem(variant, `The phrase "${meaning}" with another word in it`, [
      `It is a whole sentence, said to: ${people[to].who}. End the line with *.`,
      "Everything but that one word is the same as in the phrase.",
    ]),
  );
}

function moreLineItems({ moreLines, to }: MapPhrase): readonly ManifestItem[] {
  if (moreLines === undefined) return [];
  const { situation, onlyTaste, lines } = moreLines;
  return lines.map(({ intent, ...line }) => ({
    ...wordItem(line, situation, [
      `It is a whole sentence, said to: ${people[to].who}. End the line with *.`,
      `The line means: ${line.meaning}`,
      ...(onlyTaste ? ["It is a wish about taste. It says nothing about an allergy."] : []),
    ]),
    intent,
  }));
}

function orderItem({ id, meaning }: DishOrder): ManifestItem {
  return {
    ...wordItem({ id, meaning }, "Ordering food at an ordinary stall", [
      `It is a whole sentence, said to: ${people.vendor.who}. End the line with *.`,
      `The line means: ${meaning}`,
      "Only the dish, what the learner chooses for it, and the polite word: no number, no plate and no 'over rice'.",
      "It is a wish. It says nothing about what else is in the dish.",
    ]),
    intent: `Order in the shortest way that people really use at a stall: ${meaning}.`,
  };
}

function coreWordItem({ soundSpelling, note, ...word }: NewCoreWord): ManifestItem {
  return wordItem(word, "The core words, one word at a time", [
    note,
    ...(soundSpelling === undefined ? [] : [`Its Sound Spelling is ${soundSpelling}.`]),
  ]);
}

function shortLineItem(line: CoreLine): ManifestItem {
  const { meaning, sentence, situation, intent, isPiece } = line;
  return {
    ...wordItem(line, situation, [
      isPiece
        ? "It is a few words that go together and no whole sentence. Leave out the *."
        : "It is a whole sentence. End the line with *.",
      `The line means: ${meaning}`,
      "Use only these words. It is the shortest line that people really say here.",
    ]),
    intent,
    sentence,
  };
}

function talkOnlyItem(line: TalkOnlyLine): ManifestItem {
  const { meaning, sentence, situation, intent, saidBy, hint, likedSoundSpelling } = line;
  const speakers = (saidBy ?? []).map((id) => talkPeople[id]);
  const [first] = speakers;
  const isOneVoice = speakers.every(({ voice }) => voice === first?.voice);
  return {
    ...wordItem(line, situation, [
      line.leavesOutPoliteWord
        ? "It is a whole sentence. The speaker knows the listener well and says no polite word here, so leave out the *."
        : "It is a whole sentence. End the line with *.",
      `The line means: ${meaning}`,
      "It is the shortest line that people really say here.",
      ...(hint === undefined ? [] : [hint]),
      `Readers of everyday Thai liked this wording best, here in Sound Spelling: ${likedSoundSpelling}. Write another one only if you know a better one.`,
    ]),
    intent,
    sentence,
    ...(first === undefined
      ? {}
      : { speaker: isOneVoice ? first.speaker : "Somebody who knows the learner well" }),
    ...(first !== undefined && isOneVoice ? { voice: first.voice } : {}),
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
