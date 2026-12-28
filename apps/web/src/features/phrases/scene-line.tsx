import type { PhraseSummary, TopicSummary } from "@streetthai/content";
import { EndLine } from "../steps/end-line.tsx";
import type { DayEnd } from "../old-lines/met-days.ts";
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

export interface DayEndLineProps extends SceneLineProps {
  end: Pick<DayEnd, "left">;
}

/** The same line where Next leads to phrases from earlier days, or where the day ends. */
export function DayEndLine({ topic, card, way, end: { left } }: DayEndLineProps) {
  const news = sceneNews(topic, card, way);
  if (news === undefined) return null;
  return (
    <EndLine
      next={
        left === 0 ? undefined : left === 1 ? onePhrase : `up to ${left} phrases from earlier days`
      }
    >
      {news.text}
    </EndLine>
  );
}

const onePhrase = "a phrase from an earlier day";
