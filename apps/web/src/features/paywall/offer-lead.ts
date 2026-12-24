import type { PhraseCard, Stroke, TopicSummary, Voice } from "@streetthai/content";

/** What led a Learner to the offer, and stands on top of it. */
export interface OfferLead {
  readonly title: string;
  /** Its tones, which stand as grey strokes. */
  readonly strokes: readonly Pick<Stroke, "tone">[];
}

/** The locked phrase, or else the locked Topic with the line it is best known by. */
export function offerLead(
  phrase: PhraseCard | undefined,
  topic: TopicSummary | undefined,
  voice: Voice,
): OfferLead | undefined {
  if (phrase !== undefined) {
    return { title: phrase.meaning, strokes: phrase.lines[voice].syllables };
  }
  return topic === undefined
    ? undefined
    : { title: topic.title, strokes: topic.bestKnown.strokes[voice] };
}
