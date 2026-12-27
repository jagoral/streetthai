import type { PhraseSummary, TopicSummary } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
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
  end: Pick<DayEnd, "isOne" | "next">;
  /** Hears that the Learner goes straight on. */
  onSkip: () => void;
}

/** The same line where Next leads to phrases from earlier days. What follows has a way of its own here. */
export function DayEndLine({ topic, card, end: { isOne, next }, onSkip }: DayEndLineProps) {
  const news = sceneNews(topic, card);
  if (news === undefined) return null;
  return (
    <>
      <EndLine next={isOne ? "a phrase from an earlier day" : "phrases from earlier days"}>
        {news.text}
      </EndLine>
      {next !== undefined && (
        <Link
          to="/phrases/$id"
          params={{ id: next.id }}
          replace
          data-practice=""
          draggable={false}
          onClick={onSkip}
          className="mx-auto flex min-h-11 w-fit touch-control items-center gap-0.5 rounded-full px-3 text-ui-md font-medium transition-colors duration-120 ease-settle active:bg-muted"
        >
          {`Go on to “${next.name}”`}
          <Chevron direction="forward" className="size-4 shrink-0" />
        </Link>
      )}
    </>
  );
}
