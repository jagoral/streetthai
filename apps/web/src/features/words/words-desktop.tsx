import type { TopicSummary, WordSetSummary } from "@streetthai/content";
import type { ListAccess } from "../../billing/last-access.ts";
import { ListStage } from "../../stage/list-stage.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { WordSetStage, type WordSetStageProps } from "./word-set-stage.tsx";
import { WordsPane } from "./words-pane.tsx";

export interface WordsDesktopProps extends WordSetStageProps {
  sets: readonly WordSetSummary[];
  /** The Topic of the open set, where Back leads when the set was opened there. */
  topic: Pick<TopicSummary, "id" | "title"> | undefined;
  /** What the list shows while the current access is not known. */
  listAccess: ListAccess | undefined;
  memory: StageMemory;
}

/** Word Sets on a desktop: the list of them, and the open one on the stage. */
export function WordsDesktop({ sets, topic, listAccess, memory, ...stage }: WordsDesktopProps) {
  return (
    <ListStage
      list={
        <WordsPane
          sets={sets}
          openId={stage.set.id}
          access={listAccess}
          memory={memory}
          topicBehind={stage.from === "topic" ? topic : undefined}
        />
      }
    >
      <WordSetStage key={stage.set.id} {...stage} />
    </ListStage>
  );
}
