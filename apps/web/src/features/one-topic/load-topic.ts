import type { ContentCatalog, TopicSummary } from "@streetthai/content";
import { notFound } from "@tanstack/react-router";
import type { StoredLine } from "../lines/row-line.ts";
import { loadLines } from "../phrases-place/load-place.ts";
import { emergencyPhrases } from "../topics/emergency.ts";

/** What the page of a Topic brings with it. */
export interface LoadedTopic {
  readonly topic: TopicSummary;
  /** The lines of a free Topic. One with the Pass brings none, so that its page tells no Sound Spelling; the app loads the free lines for help. */
  readonly brought: readonly StoredLine[];
}

export async function loadTopic(content: ContentCatalog, id: string): Promise<LoadedTopic> {
  const topic = content.topics.find((one) => one.id === id);
  if (topic === undefined) throw notFound();
  if (topic.access !== "free") return { topic, brought: [] };
  const free = [
    ...emergencyPhrases(topic, content.phrases),
    ...topic.scenes.flatMap(({ phrases }) => phrases),
  ].filter(({ access }) => access === "free");
  return { topic, brought: await loadLines(content, [...new Set(free.map((line) => line.id))]) };
}
