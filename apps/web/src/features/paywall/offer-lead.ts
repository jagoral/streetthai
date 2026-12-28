import type { PhraseCard, TopicSummary, WordSetSummary } from "@streetthai/content";
import { hasPicture } from "../topics/topic-picture.tsx";

/** What led a Learner to the offer, and stands on top of it. */
export interface OfferLead {
  readonly title: string;
  /** The Topic or the Word Set whose picture stands beside the title. */
  readonly picture: string | undefined;
}

/** The locked phrase, the locked Word Set or the locked Topic. A Word Set comes with its own title as `topic`. */
export function offerLead(
  phrase: PhraseCard | undefined,
  topic: TopicSummary | undefined,
  set: WordSetSummary | undefined,
): OfferLead | undefined {
  const title = phrase?.meaning ?? set?.title ?? topic?.title;
  if (title === undefined) return undefined;
  const picture = [phrase === undefined ? set?.id : undefined, topic?.id].find(
    (id) => id !== undefined && hasPicture(id),
  );
  return { title, picture };
}
