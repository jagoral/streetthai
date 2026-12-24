import type { TopicSummary } from "@streetthai/content";
import type { ListAccess } from "../../billing/last-access.ts";
import { passHeading } from "../phrases/pass-heading.ts";

export interface TopicSection {
  /** Nothing when the list has only one part. */
  readonly heading: string | undefined;
  /** Whether its Topics need the Thailand Pass and the Learner does not have it, as far as is known. */
  readonly isPaid: boolean;
  readonly topics: readonly TopicSummary[];
}

/**
 * The list of Topics in its parts. With paid access it is one list in the order of the library map;
 * otherwise the free Topics stand first. An empty part is left out.
 */
export function topicSections(
  topics: readonly TopicSummary[],
  access: ListAccess | undefined,
): readonly TopicSection[] {
  const parts: readonly TopicSection[] =
    access?.hasPaidAccess === true
      ? [{ heading: undefined, isPaid: false, topics }]
      : [
          { heading: "Free", isPaid: false, topics: topics.filter(isFree) },
          {
            heading: passHeading,
            isPaid: true,
            topics: topics.filter((topic) => !isFree(topic)),
          },
        ];
  return parts.filter((part) => part.topics.length > 0);
}

function isFree({ access }: TopicSummary): boolean {
  return access === "free";
}
