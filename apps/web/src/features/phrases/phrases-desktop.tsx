import { phraseGate, type TopicPhrase } from "@streetthai/content";
import { useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { SlowerStore } from "../../audio/slower-store.ts";
import { ListStage } from "../../stage/list-stage.tsx";
import { StageFrame, StageHeading, headingTop } from "../../stage/stage-frame.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import type { ListAccess } from "./phrase-list.tsx";
import type { PhraseListItem } from "./phrase-rows.ts";
import { PhraseStage, type StagePlayback } from "./phrase-stage.tsx";
import type { PhraseVoices } from "./phrase-voices.tsx";
import { PhraseListPane } from "../saved/saved-pane.tsx";
import type { PhraseSave, SavedHere } from "../saved/use-saved.tsx";

export interface PhrasesDesktopProps {
  items: readonly PhraseListItem[];
  /** The open phrase, or `undefined` when there are none. */
  card: TopicPhrase | undefined;
  access: ListAccess | undefined;
  audio: AudioPlayer;
  slower: SlowerStore;
  voices: PhraseVoices;
  memory: StageMemory;
  startWithReply?: number | undefined;
  motion?: RideMotion | undefined;
  /** What Save shows and does, and the list beside the phrase. Without it there is no Save. */
  saved?: SavedHere | undefined;
}

/** Phrases on a desktop: the list, and the open phrase on the stage. */
export function PhrasesDesktop({
  items,
  card,
  access,
  memory,
  saved,
  ...stage
}: PhrasesDesktopProps) {
  const [playback, setPlayback] = useState<StagePlayback | undefined>(undefined);
  const isOpen = card !== undefined && phraseGate(card, access) === "open";

  return (
    <ListStage
      list={
        <PhraseListPane
          saved={saved}
          items={items}
          openId={card?.id}
          access={access}
          memory={memory}
          playing={isOpen && playback?.playing === true}
          onReplay={isOpen ? playback?.toggle : undefined}
        />
      }
    >
      {isOpen ? (
        <OpenPhrase
          key={card.id}
          card={card}
          memory={memory}
          onPlayback={setPlayback}
          save={saved?.save}
          {...stage}
        />
      ) : (
        <WaitingStage title={card?.meaning ?? "No phrases yet."} />
      )}
    </ListStage>
  );
}

interface OpenPhraseProps extends Omit<PhrasesDesktopProps, "items" | "access" | "card" | "saved"> {
  card: TopicPhrase;
  onPlayback: (playback: StagePlayback) => void;
  save: PhraseSave | undefined;
}

function OpenPhrase({ memory, ...stage }: OpenPhraseProps) {
  const [playAtOnce] = useState(() => memory.takePlay(stage.card.id));
  return <PhraseStage playAtOnce={playAtOnce} {...stage} />;
}

interface WaitingStageProps {
  title: string;
}

/** The title alone, until the app knows whether the phrase is open to the Learner. */
function WaitingStage({ title }: WaitingStageProps) {
  const window = useStageWindow();
  return (
    <StageFrame>
      <div style={{ height: `${(headingTop(window) + 24) / 16}rem` }} className="shrink-0" />
      <StageHeading label={null} title={title} />
    </StageFrame>
  );
}
