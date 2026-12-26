import type { TopicSummary, WordSetSummary } from "@streetthai/content";
import type { ListAccess } from "../../billing/last-access.ts";
import { ListStage } from "../../stage/list-stage.tsx";
import type { FoundWordsSource } from "./found-words.tsx";
import type { PhraseBehind } from "./phrase-words.ts";
import { WordSetStage, type WordSetStageProps } from "./word-set-stage.tsx";
import { WordsPane } from "./words-pane.tsx";

export interface WordsDesktopProps extends WordSetStageProps {
  sets: readonly WordSetSummary[];
  source: FoundWordsSource;
  /** The Topic of the open set, where Back leads when the set was opened there. */
  topic: Pick<TopicSummary, "id" | "title"> | undefined;
  /** The phrase that the open set was opened on, where Back then leads. */
  phrase: PhraseBehind | undefined;
  /** What the list shows while the current access is not known. */
  listAccess: ListAccess | undefined;
}

/** Word Sets on a desktop: the list of them, and the open one on the stage. */
export function WordsDesktop({
  sets,
  source,
  topic,
  phrase,
  listAccess,
  memory,
  ...stage
}: WordsDesktopProps) {
  return (
    <ListStage
      list={
        <WordsPane
          sets={sets}
          source={source}
          openId={stage.set.id}
          access={listAccess}
          memory={memory}
          phraseBehind={phrase}
          topicBehind={stage.from === "topic" ? topic : undefined}
        />
      }
    >
      <WordSetStage key={stage.set.id} memory={memory} {...stage} />
    </ListStage>
  );
}
