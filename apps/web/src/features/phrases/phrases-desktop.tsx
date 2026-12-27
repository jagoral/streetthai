import type { PhraseWords } from "../words/phrase-words.ts";
import { phraseGate, type TopicPhrase, type TopicSummary } from "@streetthai/content";
import { useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { SlowerStore } from "../../audio/slower-store.ts";
import { ListStage } from "../../stage/list-stage.tsx";
import { StageFrame, StageHeading, headingTop } from "../../stage/stage-frame.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useReturnToRow, type FullerLink } from "./also-say.tsx";
import { PhraseStage, type PhraseStageProps, type StagePlayback } from "./phrase-stage.tsx";
import type { PhraseVoices } from "./phrase-voices.tsx";
import type { ListAccess } from "../../billing/last-access.ts";
import { foundInList } from "../saved/list-search.ts";
import { SavedPane } from "../saved/saved-pane.tsx";
import type { PhraseSave, SavedHere } from "../saved/use-saved.tsx";
import { TopicPane, type TopicPaneProps } from "../topics/topic-pane.tsx";
import { asTitle } from "../../lib/as-title.ts";

export interface PhrasesDesktopProps {
  /** The open phrase, and its Topic. */
  card: TopicPhrase;
  topic: TopicSummary;
  access: ListAccess | undefined;
  places: TopicPaneProps["places"];
  audio: AudioPlayer;
  slower: SlowerStore;
  voices: PhraseVoices;
  memory: StageMemory;
  /** Whether the meaning of each word stands under it. */
  meanings: PhraseStageProps["meanings"];
  focusReturn: TopicPaneProps["focusReturn"];
  startWithReply?: number | undefined;
  motion?: RideMotion | undefined;
  /** Hears that the learner has met the phrase: they heard their own line, or went on with Enter, unless its clip failed. */
  onMeet?: (() => void) | undefined;
  /** What Save shows and does, and the list beside the phrase. Without it there is no Save. */
  saved?: SavedHere | undefined;
  /** The Word Set that opened the phrase, where Back leads. */
  set?: TopicPaneProps["set"];
  /** The simple phrase that opened its Fuller Version, where Back leads. */
  simple?: TopicPaneProps["simple"];
  /** The Fuller Version that this phrase leads to. */
  fuller?: FullerLink | undefined;
  /** The Word Set that this phrase leads to. */
  words?: PhraseWords | undefined;
  /** A sentence under the title that tells the Learner what to say in place of the example. */
  hint?: string | undefined;
  /** What the Learner can say to a reply that asks something back, by what the reply means. */
  answerTo?: PhraseStageProps["answerTo"];
}

/**
 * A phrase on a desktop: on the stage, beside the other phrases of its Topic, or beside Saved when it was
 * opened from there.
 */
export function PhrasesDesktop({
  card,
  topic,
  access,
  places,
  memory,
  focusReturn,
  saved,
  set,
  simple,
  ...stage
}: PhrasesDesktopProps) {
  const [playback, setPlayback] = useState<StagePlayback | undefined>(undefined);
  useReturnToRow(simple, memory);
  const isOpen = phraseGate(card, access) === "open";
  const list = {
    openId: card.id,
    access,
    memory,
    playing: isOpen && playback?.playing === true,
    onReplay: isOpen ? playback?.toggle : undefined,
  };

  return (
    <ListStage
      list={
        saved?.list === "saved" ? (
          <SavedPane saved={saved} {...list} />
        ) : (
          <TopicPane
            topic={topic}
            places={places}
            focusReturn={focusReturn}
            set={set}
            simple={simple}
            onGoOn={playback?.hasFailed === true ? undefined : stage.onMeet}
            foundIn={foundInList(saved?.list)}
            {...list}
          />
        )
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
        <WaitingStage title={asTitle(card.meaning)} />
      )}
    </ListStage>
  );
}

export interface WaitingStageProps {
  title: string;
}

/** The title alone, until the app knows whether the phrase or the Build-up is open to the Learner. */
export function WaitingStage({ title }: WaitingStageProps) {
  const window = useStageWindow();
  return (
    <StageFrame>
      <div style={{ height: `${(headingTop(window) + 24) / 16}rem` }} className="shrink-0" />
      <StageHeading label={null} title={title} />
    </StageFrame>
  );
}

interface OpenPhraseProps extends Omit<
  PhrasesDesktopProps,
  "places" | "topic" | "access" | "focusReturn" | "saved" | "set" | "simple"
> {
  onPlayback: (playback: StagePlayback) => void;
  save: PhraseSave | undefined;
}

function OpenPhrase({ memory, ...stage }: OpenPhraseProps) {
  const [playAtOnce] = useState(() => memory.takePlay(stage.card.id));
  return <PhraseStage playAtOnce={playAtOnce} memory={memory} {...stage} />;
}
