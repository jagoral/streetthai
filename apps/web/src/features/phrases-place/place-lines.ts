import type { PhraseAccess } from "@streetthai/content";
import type { PhrasePlace, PhrasePlaceId } from "@streetthai/content/phrase-places";
import type { LearnerLines } from "../lines/learner-lines.ts";

/** What the places need to know about the library. */
export interface PlacedLines {
  /** The home of a line, or `undefined` for one that the library does not have. */
  readonly placeOf: (id: string) => PhrasePlaceId | undefined;
  /** What a phrase needs, or `undefined` for a line that is none. Only free phrases stand in the groups of a place. */
  readonly accessOf: (id: string) => PhraseAccess | undefined;
}

/** The lines of a place, each of them once. */
export interface LinesOfPlace {
  /** What stands under "Your lines". */
  readonly yours: readonly string[];
  /** The free ones in their groups, without those under "Your lines". A group without any is left out. */
  readonly groups: readonly { readonly title: string; readonly phrases: readonly string[] }[];
}

/**
 * The lines of a place. Under "Your lines" stand the learned ones, and those that a talk has taught and that have no
 * row in a group, because they need the Thailand Pass or are no phrase. In an urgent place the groups stay whole.
 */
export function linesOfPlace(
  place: Pick<PhrasePlace, "id" | "groups" | "isUrgent">,
  { learned, taught }: Pick<LearnerLines, "learned" | "taught">,
  { placeOf, accessOf }: PlacedLines,
): LinesOfPlace {
  const isFree = (id: string) => accessOf(id) === "free";
  const inGroups = new Set(place.groups.flatMap(({ phrases }) => phrases).filter(isFree));
  const isHere = (id: string) => inGroups.has(id) || placeOf(id) === place.id;
  const isLearned = new Set(learned);
  const withoutRow = [...taught].filter((id) => !isLearned.has(id) && !isFree(id));
  const own = [...learned, ...withoutRow].filter(isHere);
  const yours = place.isUrgent === true ? own.filter((id) => !inGroups.has(id)) : own;
  const isYours = new Set(yours);
  const groups = place.groups.map(({ title, phrases }) => ({
    title,
    phrases: phrases.filter((id) => isFree(id) && !isYours.has(id)),
  }));
  return { yours, groups: groups.filter(({ phrases }) => phrases.length > 0) };
}

/** What stands at the end of the row of a place, before its arrow or its lock. */
export interface PlaceEnd {
  readonly text: string | undefined;
  readonly isLocked: boolean;
}

/**
 * A lock stands only on a place that has little for free and nothing of the Learner's own that opens. With such lines in
 * it the door is open, and the lock waits inside. `isPaidFor` is `undefined` while the app does not know it: then nothing has a lock.
 */
export function placeEnd(
  place: Pick<PhrasePlace, "id" | "groups" | "topics" | "isUrgent">,
  lines: Pick<LearnerLines, "byTalk" | "learned" | "taught">,
  library: PlacedLines,
  isPaidFor: boolean | undefined,
): PlaceEnd {
  const free = place.groups
    .flatMap(({ phrases }) => phrases)
    .filter((id) => library.accessOf(id) === "free").length;
  if (isPaidFor !== false || free >= enoughFreeLines || place.topics.length === 0) return open;
  const yours = linesOfPlace(place, lines, library).yours.filter(
    (id) => library.accessOf(id) !== "pass" || lines.byTalk.has(id),
  );
  if (yours.length > 0) return { text: `${yours.length} yours`, isLocked: false };
  if (free === 0) return { text: "Pass", isLocked: true };
  return { text: free === 1 ? "1 free line" : `${free} free lines`, isLocked: true };
}

/** The lines of one place, or those without a place under no title. */
export interface PartByPlace {
  readonly title: string | undefined;
  readonly ids: readonly string[];
}

/** All lines in the order of the places, each in its home. A line without one comes last. */
export function byPlace(
  ids: readonly string[],
  places: readonly Pick<PhrasePlace, "id" | "title">[],
  placeOf: PlacedLines["placeOf"],
): readonly PartByPlace[] {
  const homes = ids.map((id) => [id, placeOf(id)] as const);
  const inHome = (home: PhrasePlaceId | undefined) =>
    homes.filter(([, place]) => place === home).map(([id]) => id);
  const parts = [
    ...places.map(({ id, title }) => ({ title, ids: inHome(id) })),
    { title: undefined, ids: inHome(undefined) },
  ];
  return parts.filter((part) => part.ids.length > 0);
}

const enoughFreeLines = 3;
const open: PlaceEnd = { text: undefined, isLocked: false };
