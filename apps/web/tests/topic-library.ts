import {
  createContentCatalog,
  libraryFrom,
  parseStudioPack,
  type CultureNote,
  type GoodToKnow,
  type PhraseAccess,
  type PhraseCard,
  type StudioPack,
} from "@streetthai/content";
import { frozenPack } from "./frozen-pack.ts";

/**
 * A library small enough to name everything in a test: two free Topics and one that needs the Thailand
 * Pass. The first has two Scenes and a reaction with a Cue and no replies, and is best known by a phrase
 * that is not its first. A free Topic and the paid one have a confirmed culture note.
 */
export const topicLibrary: readonly StudioPack[] = [
  topicOf({
    id: "greetings",
    access: "free",
    scenes: { meet: ["how-much", "takeaway"], react: ["delicious"] },
    bestKnown: "takeaway",
    note: { title: "Sounding polite", text: "Every line ends with a polite word." },
  }),
  topicOf({ id: "first-days", access: "free", scenes: { pay: ["pay-cash"] } }),
  topicOf({
    id: "shopping",
    access: "pass",
    scenes: { stall: ["pay-by-card", "split-bill"] },
    note: { title: "At a stall", text: "The price is often on a sign." },
  }),
];

export const topicCatalog = createContentCatalog("internal", libraryFrom(topicLibrary));

export interface TopicPlan {
  readonly id: string;
  readonly access: PhraseAccess;
  /** The ids of the frozen cards in each Scene. */
  readonly scenes: Readonly<Record<string, readonly string[]>>;
  /** The first phrase, unless given. */
  readonly bestKnown?: string;
  readonly note?: CultureNote;
  readonly title?: string;
  /** The ids of fuller versions in this Topic, each with its simple phrase. */
  readonly fullerVersions?: Readonly<Record<string, string>>;
  /** The notes "Good to know", each with the id of its phrase. */
  readonly goodToKnow?: Readonly<Record<string, GoodToKnow>>;
}

/** A Topic of frozen cards, for a test that needs another one, such as one with a long title. */
export function topicOf({
  id,
  access,
  scenes,
  note,
  title = `The Topic ${id}`,
  bestKnown = Object.values(scenes).flat()[0] ?? "",
  fullerVersions = {},
  goodToKnow = {},
}: TopicPlan): StudioPack {
  const ids = Object.values(scenes).flat();
  return parseStudioPack({
    id,
    automatedChecksPassed: true,
    spotCheck: null,
    isWhole: true,
    topic: {
      title,
      access,
      story: `A day with ${id}.`,
      cultureNotes: note === undefined ? [] : [note],
      scenes: Object.entries(scenes).map(([scene, phrases]) => ({
        id: scene,
        title: `The Scene ${scene}`,
        phrases,
      })),
      bestKnown,
      fullerVersions,
      goodToKnow,
    },
    phrases: ids.map(cardOf),
    prices: [],
    dishes: [],
  });
}

function cardOf(id: string): PhraseCard {
  const card = frozenPack.phrases.find((phrase) => phrase.id === id);
  if (card === undefined) throw new Error(`the frozen library has no ${id}`);
  const { topicId: _topicId, access: _access, ...plain } = card;
  return id === "delicious" ? { ...plain, replyVariants: [], cue: "You like the food" } : plain;
}
