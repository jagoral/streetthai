import type { ContentCatalog, TopicSummary } from "@streetthai/content";
import { notFound } from "@tanstack/react-router";
import type { StoredLine } from "../lines/row-line.ts";
import { loadLines } from "../phrases-place/load-place.ts";
import { emergencyPhrases } from "../topics/emergency.ts";

/** What the page of a Topic brings with it. */
export interface LoadedTopic {
  readonly topic: TopicSummary;
  /** The lines that everybody may hear. */
  readonly brought: readonly StoredLine[];
}

export async function loadTopic(content: ContentCatalog, id: string): Promise<LoadedTopic> {
  const topic = content.topics.find((one) => one.id === id);
  if (topic === undefined) throw notFound();
  const free = [
    ...emergencyPhrases(topic, content.phrases),
    ...topic.scenes.flatMap(({ phrases }) => phrases),
  ].filter(({ access }) => access === "free");
  return { topic, brought: await loadLines(content, [...new Set(free.map((line) => line.id))]) };
}
