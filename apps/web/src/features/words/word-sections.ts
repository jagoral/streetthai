import { wordGroups, type WordSetSummary } from "@streetthai/content";
import type { ListAccess } from "../../billing/last-access.ts";
import { accessSections } from "../topics/access-sections.ts";

export interface WordSection {
  readonly key: string;
  readonly heading: string | undefined;
  readonly sets: readonly WordSetSummary[];
}

/** From this many sets the list has the names of the groups over them, and a field to find a word. */
export const manySets = 20;

/**
 * The list of Word Sets in its parts: by access while there are few, and by group from `manySets`. The groups
 * are the same with and without the Thailand Pass, so that a set keeps its place.
 */
export function wordSections(
  sets: readonly WordSetSummary[],
  access: ListAccess | undefined,
): readonly WordSection[] {
  if (sets.length < manySets) {
    return accessSections(sets, access).map(({ heading, items }) => ({
      key: heading ?? "all",
      heading,
      sets: items,
    }));
  }
  const listed = new Set(wordGroups.flatMap(({ setIds }) => setIds));
  const rest = sets.flatMap(({ id }) => (listed.has(id) ? [] : [id]));
  return [...wordGroups, { title: "More words", setIds: rest }]
    .map(({ title, setIds }) => ({
      key: title,
      heading: title,
      sets: setIds.flatMap((id) => sets.find((set) => set.id === id) ?? []),
    }))
    .filter((section) => section.sets.length > 0);
}

/** Whether a set needs the Thailand Pass and the Learner does not have it, as far as is known. */
export function isPaidSet(
  { access: label }: Pick<WordSetSummary, "access">,
  access: ListAccess | undefined,
): boolean {
  return label === "pass" && access?.hasPaidAccess !== true;
}
