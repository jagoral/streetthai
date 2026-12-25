import type { PhraseSummary, TopicSummary } from "@streetthai/content";
import { EndLine } from "../steps/end-line.tsx";
import { sceneNews } from "./scene-place.ts";

export interface SceneLineProps {
  topic: Pick<TopicSummary, "title" | "scenes">;
  card: Pick<PhraseSummary, "id">;
}

/** Names the Scene under its first phrase, and says under the last one that it ends and what follows. */
export function SceneLine({ topic, card }: SceneLineProps) {
  const news = sceneNews(topic, card);
  return news === undefined ? null : <EndLine next={news.next}>{news.text}</EndLine>;
}
