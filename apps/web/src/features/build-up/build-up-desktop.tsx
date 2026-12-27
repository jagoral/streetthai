import { phraseGate, type TopicSummary } from "@streetthai/content";
import { useState } from "react";
import type { ListAccess } from "../../billing/last-access.ts";
import { ListStage } from "../../stage/list-stage.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import type { StagePlayback } from "../phrases/phrase-stage.tsx";
import { WaitingStage } from "../phrases/phrases-desktop.tsx";
import { TopicPane, type TopicPaneProps } from "../topics/topic-pane.tsx";
import { buildUpKey } from "../topics/topic-words.ts";
import { BuildUpStage, type BuildUpStageProps } from "./build-up-stage.tsx";
import { asTitle } from "../../lib/as-title.ts";

export interface BuildUpDesktopProps extends Omit<BuildUpStageProps, "onPlayback"> {
  topic: TopicSummary;
  access: ListAccess | undefined;
  places: TopicPaneProps["places"];
  memory: StageMemory;
  focusReturn: TopicPaneProps["focusReturn"];
}

/** A Build-up on a desktop: on the stage, beside the phrases of its Topic. Key it by the Build-up. */
export function BuildUpDesktop({
  topic,
  access,
  places,
  memory,
  focusReturn,
  ...stage
}: BuildUpDesktopProps) {
  const { summary } = stage.buildUp;
  const [playback, setPlayback] = useState<StagePlayback | undefined>(undefined);
  const isOpen = phraseGate(summary, access) === "open";
  return (
    <ListStage
      list={
        <TopicPane
          topic={topic}
          openId={buildUpKey(summary)}
          access={access}
          places={places}
          memory={memory}
          focusReturn={focusReturn}
          playing={playback?.playing === true}
          onReplay={playback?.toggle}
        />
      }
    >
      {isOpen ? (
        <BuildUpStage onPlayback={setPlayback} {...stage} />
      ) : (
        <WaitingStage title={asTitle(summary.meaning)} />
      )}
    </ListStage>
  );
}
