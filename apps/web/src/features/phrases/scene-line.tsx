import type { PhraseSummary, TopicSummary } from "@streetthai/content";
import { EndLine } from "../steps/end-line.tsx";
import { scenePlaceOf } from "./scene-place.ts";

export interface SceneLineProps {
  topic: Pick<TopicSummary, "title" | "scenes">;
  card: Pick<PhraseSummary, "id">;
}

/** Names the Scene under its first phrase, and says under the last one that it ends and what follows. */
export function SceneLine({ topic, card }: SceneLineProps) {
  const place = scenePlaceOf(topic, card);
  if (place === undefined) return null;
  const { scene, at, after } = place;
  if (at === scene.phrases.length - 1) {
    return after === undefined ? (
      <EndLine>{`“${topic.title}” ends here.`}</EndLine>
    ) : (
      <EndLine next={`“${after.title}”`}>{`“${scene.title}” ends here.`}</EndLine>
    );
  }
  return at === 0 ? <EndLine>{`“${scene.title}” begins here.`}</EndLine> : null;
}
