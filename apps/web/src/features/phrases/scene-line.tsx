import type { PhraseSummary, TopicSummary } from "@streetthai/content";
import { EndLine } from "../steps/end-line.tsx";
import { sceneNews, type WayOn } from "./scene-place.ts";

export interface SceneLineProps {
  topic: Pick<TopicSummary, "title" | "scenes">;
  card: Pick<PhraseSummary, "id">;
  way?: WayOn | undefined;
}

/** Names the Scene under its first phrase, and says under the last one that it ends and what follows. */
export function SceneLine({ topic, card, way }: SceneLineProps) {
  const news = sceneNews(topic, card, way);
  return news === undefined ? null : <EndLine next={news.next}>{news.text}</EndLine>;
}

/** The same line where the day ends, so nothing follows. */
export function DayEndLine({ topic, card, way }: SceneLineProps) {
  const news = sceneNews(topic, card, way);
  return news === undefined ? null : <EndLine>{news.text}</EndLine>;
}
