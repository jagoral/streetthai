import type { TopicSummary, WordSetSummary } from "@streetthai/content";
import type { ListAccess } from "../../billing/last-access.ts";
import { accessSections } from "../topics/access-sections.ts";

export interface WordSection {
  readonly key: string;
  readonly heading: string | undefined;
  readonly sets: readonly WordSetSummary[];
}

/** From this many sets the list has the names of the Topics over them, and a field to find a word. */
export const manySets = 20;

/**
 * The list of Word Sets in its parts: by access while there are few, and by Topic from `manySets`. The free
 * Topics stand first then, for a Learner with the Thailand Pass too, so that a set keeps its place.
 */
export function wordSections(
  sets: readonly WordSetSummary[],
  topics: readonly Pick<TopicSummary, "id" | "title">[],
  access: ListAccess | undefined,
): readonly WordSection[] {
  if (sets.length < manySets) {
    return accessSections(sets, access).map(({ heading, items }) => ({
      key: heading ?? "all",
      heading,
      sets: items,
    }));
  }
  const sections = [...new Set(sets.map(({ topicId }) => topicId))].map((key) => ({
    key,
    heading: topics.find(({ id }) => id === key)?.title,
    sets: sets.filter(({ topicId }) => topicId === key),
  }));
  const isFree = ({ sets: [first] }: WordSection) => first?.access === "free";
  return [...sections.filter(isFree), ...sections.filter((section) => !isFree(section))];
}

/** Whether a set needs the Thailand Pass and the Learner does not have it, as far as is known. */
export function isPaidSet(
  { access: label }: Pick<WordSetSummary, "access">,
  access: ListAccess | undefined,
): boolean {
  return label === "pass" && access?.hasPaidAccess !== true;
}
