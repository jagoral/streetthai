import type { TopicSummary, WordSetSummary } from "@streetthai/content";
import { useHydrated } from "@tanstack/react-router";
import { useEffect } from "react";
import type { ListAccess } from "../../billing/last-access.ts";
import { hiddenForPlace } from "../../components/device-marks.tsx";
import { cn } from "../../lib/utils.ts";
import { ListStage } from "../../stage/list-stage.tsx";
import { StageFrame } from "../../stage/stage-frame.tsx";
import { pricesTopic } from "../price-drill/prices-words.ts";
import { TopicStage, type TopicStageProps } from "./topic-stage.tsx";
import { topicsList } from "./topic-words.ts";
import { TopicsPane, type TopicsPaneProps } from "./topics-pane.tsx";

export interface TopicsDesktopProps
  extends
    Omit<TopicStageProps, "topic" | "topics" | "sets" | "hasPrices">,
    Pick<TopicsPaneProps, "topics" | "savedCount" | "hasAnswers" | "source"> {
  /** All Word Sets. A Topic shows its own ones. */
  sets: readonly WordSetSummary[];
  /** Whether there are prices. The list leads to them, and so does the Topic about paying. */
  hasPrices: boolean;
  /** The open Topic, or `undefined` when there are none. */
  topic: TopicSummary | undefined;
  /** What the list shows while the current access is not known. The stage waits for the current one. */
  listAccess: ListAccess | undefined;
  /** Whether the open Topic depends on the Learner's place, as in Phrases, and not on the address. */
  opensLast?: boolean;
}

/** Topics on a desktop: the list, and the open Topic on the stage. */
export function TopicsDesktop({
  topics,
  topic,
  savedCount,
  sets,
  hasPrices,
  hasAnswers,
  listAccess,
  opensLast = false,
  source,
  memory,
  ...stage
}: TopicsDesktopProps) {
  const openId = topic?.id;
  const settled = useHydrated();
  useEffect(() => {
    if (openId !== undefined && !opensLast) memory.lastOpen.set(topicsList, openId);
  }, [memory, openId, opensLast]);

  return (
    <ListStage
      list={
        <TopicsPane
          topics={topics}
          openId={openId}
          voice={stage.voice}
          access={listAccess}
          places={stage.places}
          memory={memory}
          savedCount={savedCount}
          sets={sets}
          hasPrices={hasPrices}
          hasAnswers={hasAnswers}
          source={source}
          keepsText={opensLast}
        />
      }
    >
      <div
        data-settled={!opensLast || settled}
        className={cn("flex min-w-0 flex-1", hiddenForPlace)}
      >
        {topic === undefined ? (
          <StageFrame>{null}</StageFrame>
        ) : (
          <TopicStage
            key={topic.id}
            topic={topic}
            topics={topics}
            sets={sets.filter(({ topicId }) => topicId === topic.id)}
            hasPrices={hasPrices && topic.id === pricesTopic}
            memory={memory}
            {...stage}
          />
        )}
      </div>
    </ListStage>
  );
}
