import * as z from "zod/mini";
import { topicSamples } from "./data/topic-samples.ts";
import {
  reviewStatuses,
  voices,
  wordLineSchema,
  type StudioPack,
  type Voice,
  type WordLine,
} from "./schema.ts";

const spokenLinesSchema = z.record(
  z.enum(voices),
  wordLineSchema.check(
    z.refine(({ clip, wordMeanings }) => clip !== undefined && wordMeanings !== undefined),
  ),
);

const filled = z.string().check(z.minLength(1));

const topicLineSchema = z.strictObject({
  topicId: filled,
  id: filled,
  status: z.enum(reviewStatuses),
  meaning: filled,
  lines: spokenLinesSchema,
});

type StoredTopicLine = z.infer<typeof topicLineSchema>;

/** The phrase that everybody hears of a Topic before they open it. */
export interface TopicLine {
  readonly topicId: string;
  readonly meaning: string;
  readonly lines: Readonly<Record<Voice, WordLine>>;
}

/** The phrases among the stored ones that `isOpen` lets through. */
export function openTopicLines(
  input: unknown,
  isOpen: (line: StoredTopicLine) => boolean,
): readonly TopicLine[] {
  return z
    .array(topicLineSchema)
    .parse(input)
    .filter(isOpen)
    .map(({ topicId, meaning, lines }) => ({ topicId, meaning, lines }));
}

/**
 * Takes the phrases of `topicSamples` out of `packs`, or the best-known one of a Topic that is not in it,
 * each only with a clip and the Word Meanings in both voices. They have a file of their own,
 * `src/content/topic-lines.json`, so that the landing page never loads the other cards of a paid Topic.
 */
export function topicLinesOf(packs: readonly StudioPack[]): readonly StoredTopicLine[] {
  return packs.flatMap(({ id: topicId, topic, phrases }) => {
    if (topic === undefined) return [];
    const cards = [topicSamples[topicId], topic.bestKnown].flatMap((id) => {
      const card = phrases.find((phrase) => phrase.id === id);
      const lines = spokenLinesSchema.safeParse(card?.lines);
      return card === undefined || !lines.success ? [] : [{ card, lines: lines.data }];
    });
    return cards.slice(0, 1).map(({ card: { id, status, meaning }, lines }) => ({
      topicId,
      id,
      status,
      meaning,
      lines,
    }));
  });
}
