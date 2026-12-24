import { parseStudioPack, type PackTopic, type StudioPack } from "@streetthai/content";
import { cardsOf } from "./library-item.ts";
import type { Library } from "./library.ts";
import type { LibraryCard } from "./map-lines.ts";
import type { Topic } from "./parse/manifest.ts";
import { spotCheckOf } from "./spot-check.ts";
import { textHash } from "./text-hash.ts";

/** Thrown when a published card has no item in the manifest, so nobody knows its Topic. */
export class LostCardError extends Error {
  constructor(id: string) {
    super(`${id} is published and has no item in the manifest. Ids are permanent: mark it cut.`);
    this.name = "LostCardError";
  }
}

/**
 * The published packs as the manifest and the owner's decisions have them now. It moves each card to its
 * Topic with its clips and leaves held ones as Learners have them. A cut card goes, but one with a
 * replacement stays until Learners have the replacement. It writes no text and records nothing, so a new
 * label, story or place needs no audio. A Topic without a published card has no pack.
 */
export function refreshedPacks(library: Library): readonly StudioPack[] {
  const cards = new Map(library.published.flatMap(cardsOf));
  const items = library.manifest.topics.flatMap((topic) => topic.items);
  const inManifest = new Set(items.map(({ id }) => id));
  for (const id of cards.keys()) if (!inManifest.has(id)) throw new LostCardError(id);
  for (const item of items) {
    const waitsFor = item.kind === "phrase" ? item.replacedBy : undefined;
    const isWaiting = waitsFor !== undefined && !cards.has(waitsFor);
    if (library.decisions[item.id]?.decision === "cut" && !isWaiting) cards.delete(item.id);
  }
  return library.manifest.topics.flatMap((topic) => {
    const pack = refreshedPack(topic, { library, cards });
    return pack === undefined ? [] : [pack];
  });
}

/** What a Topic says about itself in a pack that holds only the phrases in `held`. */
export function packTopic(
  { title, about }: Topic,
  held: ReadonlySet<string>,
): PackTopic | undefined {
  if (about === undefined) return undefined;
  const scenes = about.scenes
    .map((scene) => ({ ...scene, phrases: scene.phrases.filter((id) => held.has(id)) }))
    .filter(({ phrases }) => phrases.length > 0);
  const [first] = scenes.flatMap(({ phrases }) => phrases);
  if (first === undefined) return undefined;
  const bestKnown = held.has(about.bestKnown) ? about.bestKnown : first;
  return { title, ...about, scenes, bestKnown };
}

/** One line for each phrase that becomes free or needs the Thailand Pass, for whoever runs the command. */
export function accessChanges(
  before: readonly StudioPack[],
  after: readonly StudioPack[],
): readonly string[] {
  const was = accessIn(before);
  return [...accessIn(after)]
    .filter(([id, access]) => was.has(id) && was.get(id) !== access)
    .map(([id, access]) => `${id} was ${was.get(id)} and is ${access} now.`);
}

function accessIn(packs: readonly StudioPack[]): ReadonlyMap<string, string> {
  return new Map(
    packs.flatMap(({ topic, phrases }) =>
      topic === undefined ? [] : phrases.map(({ id }) => [id, topic.access] as const),
    ),
  );
}

interface Published {
  readonly library: Library;
  /** Every published card that nobody cut. */
  readonly cards: ReadonlyMap<string, LibraryCard>;
}

function refreshedPack(topic: Topic, { library, cards }: Published): StudioPack | undefined {
  const { decisions, published, spotChecks } = library;
  const own = topic.items.flatMap(({ id, kind }) => {
    const card = cards.get(id);
    return card === undefined ? [] : [{ id, kind, card }];
  });
  if (own.length === 0) return undefined;
  const ofKind = (wanted: string) =>
    own.filter(({ kind }) => kind === wanted).map(({ card }) => card);
  const held = new Set(own.map(({ id }) => id));
  const sources = published.filter((pack) => cardsOf(pack).some(([id]) => held.has(id)));
  const buildUps = published.flatMap((pack) => pack.buildUps);
  const isWhole = topic.items.every(({ id }) => {
    const { decision, textHash: approved } = decisions[id] ?? {};
    if (decision === "hold" || decision === "cut") return true;
    const card = cards.get(id);
    return card !== undefined && (decision !== "approve" || textHash(card) === approved);
  });
  const pack = parseStudioPack({
    id: topic.id,
    automatedChecksPassed: sources.every(({ automatedChecksPassed }) => automatedChecksPassed),
    spotCheck: null,
    isWhole: isWhole || published.some(({ id, isWhole: was }) => id === topic.id && was),
    topic: packTopic(topic, held),
    phrases: ofKind("phrase"),
    prices: ofKind("price"),
    dishes: ofKind("dish"),
    words: ofKind("word"),
    buildUps: topic.buildUps.filter(
      ({ id, steps }) =>
        buildUps.some((buildUp) => buildUp.id === id) &&
        steps.every((step) => cards.has("word" in step ? step.word : step.phrase)),
    ),
  });
  return { ...pack, spotCheck: spotCheckOf(pack, spotChecks) };
}
