import type { StreetChoice } from "./street-film.ts";
import type { TopicSamples } from "./street-content.ts";

/** What a visitor has chosen here, kept while they look at a Topic and come back. */
export interface RememberedStreet {
  choice: StreetChoice;
  samples: TopicSamples;
}

export function newlySeenStreet(): RememberedStreet {
  return { choice: { isOther: false, answer: "eaten", topicAt: 2 }, samples: new Map() };
}
