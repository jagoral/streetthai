import type { PhraseSummary, TopicSummary } from "@streetthai/content";
import { EndLine } from "../steps/end-line.tsx";
import type { DayEnd } from "../old-lines/met-days.ts";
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

export interface DayEndLineProps extends SceneLineProps {
  end: Pick<DayEnd, "isOne">;
}

/** The same line where Next leads to phrases from earlier days. */
export function DayEndLine({ topic, card, end: { isOne } }: DayEndLineProps) {
  const news = sceneNews(topic, card);
  if (news === undefined) return null;
  return (
    <EndLine next={isOne ? "a phrase from an earlier day" : "phrases from earlier days"}>
      {news.text}
    </EndLine>
  );
}
