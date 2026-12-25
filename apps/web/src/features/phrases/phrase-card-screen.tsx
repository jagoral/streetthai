import type { PhraseCard, PhraseLine, TopicSummary, WordSetSummary } from "@streetthai/content";
import { Link, linkOptions } from "@tanstack/react-router";
import { useLayoutEffect, useRef, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import {
  listSearch,
  originSearch,
  type PhraseListName,
  type SetBehind,
} from "../saved/list-search.ts";
import { SaveButton, SaveMessage } from "../saved/save-button.tsx";
import type { SavedHere } from "../saved/use-saved.tsx";
import { OnwardKey } from "./onward-key.tsx";
import { PhraseMoreSheet } from "./phrase-more-sheet.tsx";
import { PhrasePlayer } from "./phrase-player.tsx";
import { PhraseSwipe, type PhraseNeighbours, type PhraseSwipeHand } from "./phrase-swipe.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import type { PhraseVoices } from "./phrase-voices.tsx";

export interface PhraseCardScreenProps {
  card: PhraseCard;
  audio: AudioPlayer;
  /** Shared by every card, so Slower stays on when the learner opens another one. */
  slower: SlowerStore;
  voices: PhraseVoices;
  memory: StageMemory;
  motion?: RideMotion | undefined;
  /** The phrases that a swipe opens. */
  neighbours?: PhraseNeighbours;
  /** The id of the phrase that comes next, also while its card is not loaded. Without it the list ends here. */
  nextId?: string | undefined;
  /** Where the phrase stands in its list, which a screen reader hears when another one opens. */
  place?: PhrasePlace | undefined;
  onOpen?: (card: PhraseCard) => void;
  /** What Save shows and does, and the list to go back to. Without it there is no Save. */
  saved?: SavedHere | undefined;
  /** The Topic of the phrase, where Back leads unless the phrase was opened from Saved. */
  topic: Pick<TopicSummary, "id" | "title">;
  /** The Word Set that opened the phrase, where Back leads then. */
  set?: (SetBehind & Pick<WordSetSummary, "title">) | undefined;
  /** Hears a tap on the arrow back to the list. */
  onBack?: () => void;
  /** Hears a tap on Done, which leads to the list too. */
  onDone?: () => void;
}

export interface PhrasePlace {
  readonly at: number;
  readonly of: number;
}

/**
 * The core ch.07 §1C Phrase Card, a pushed screen at least one screen tall: the meaning, the
 * learner's line as tone syllables, and a player that stays at the bottom while the rest scrolls, with
 * no Thai script (ADR-0006). Play is the ball that rides the strokes with the voice. Slower slows both,
 * also mid-phrase, and stays on in every card until tapped again. A card with Reply Variants has a row
 * that opens the exchange. It fades out while the phrase plays, but keeps its place and the focus. In a
 * reaction, which has none, its Cue stands there.
 * The key right of Play goes on to the next phrase in silence, and is Done after the last one, which leads to
 * the list. A swipe across the phrase does the same, and also goes back. Another phrase takes the place of
 * this one while the player stays, so the focus stays on its key and a quick second tap counts. Save stands beside More, and does nothing
 * while a swipe takes this phrase away. Everything else is in the More sheet.
 */
export function PhraseCardScreen({
  card,
  audio,
  slower,
  voices,
  memory,
  motion,
  neighbours = noNeighbours,
  nextId,
  place,
  onOpen = () => {},
  saved,
  topic,
  set,
  onBack,
  onDone,
}: PhraseCardScreenProps) {
  const isSlower = useSlower(slower);
  const leavingId = useRef<string | undefined>(undefined);
  const swipe = useRef<PhraseSwipeHand>(null);
  useLayoutEffect(() => {
    leavingId.current = undefined;
  }, [card.id]);
  const [firstId] = useState(card.id);
  const [hasMoved, setHasMoved] = useState(false);
  if (!hasMoved && card.id !== firstId) setHasMoved(true);
  const list = saved?.list;
  const line = card.lines[voices.voice];
  const playback = useClipPlayback({
    audio,
    url: line.clip?.url,
    playbackRate: isSlower ? slowerRate : 1,
  });
  const ride = useBallRide({ playback, line, motion, carry: audio });
  const listLink =
    list === "saved"
      ? linkOptions({ to: "/saved" })
      : set === undefined
        ? linkOptions({ to: "/topics/$id", params: { id: topic.id } })
        : linkOptions({
            to: "/phrases/words/$id",
            params: { id: set.id },
            search: originSearch(set.from),
          });
  const isEnd = nextId === undefined;
  const onward = (
    <OnwardKey
      isEnd={isEnd}
      way={
        isEnd
          ? { ...listLink, resetScroll: false }
          : { to: "/phrases/$id", params: { id: nextId }, search: listSearch(list) }
      }
      onGo={neighbours.next === undefined ? undefined : () => swipe.current?.goOn()}
      onDone={isEnd ? onDone : undefined}
    />
  );
  const quiet = playback.status !== "playing" && !ride.ballIsOut;

  return (
    <ScreenFrame
      slot="phrase-card"
      headerClassName="px-3"
      header={
        <>
          <Link
            {...listLink}
            resetScroll={false}
            onClick={(event) => {
              if (isPlainClick(event)) onBack?.();
            }}
            aria-label={list === "saved" ? "Back to Saved" : `Back to ${(set ?? topic).title}`}
            className={iconButtonClassName}
          >
            <Chevron direction="back" className="size-5.5" />
          </Link>
          <div key={card.id} className="flex min-w-0 items-center">
            {saved !== undefined && (
              <>
                <SaveMessage save={saved.save} className="mr-0.5 min-w-0 text-right text-ui-sm" />
                <SaveButton
                  save={{
                    ...saved.save,
                    toggle: () => {
                      if (leavingId.current !== card.id) saved.save.toggle();
                    },
                  }}
                />
              </>
            )}
            <PhraseMoreSheet
              card={card}
              audio={audio}
              memory={memory}
              playback={playback}
              voice={voices.voice}
              onVoiceChange={voices.onVoiceChange}
            />
          </div>
        </>
      }
      footerClassName="bg-background pt-3.5 pb-[max(34px,env(safe-area-inset-bottom,0px))]"
      footer={
        line.clip === undefined ? (
          <div className="@container mx-auto flex max-w-[390px] justify-end px-6">{onward}</div>
        ) : (
          <PhrasePlayer
            playback={playback}
            label="Play your line"
            ride={ride}
            slower={slower}
            onward={onward}
          />
        )
      }
    >
      <PhraseSwipe
        id={card.id}
        hand={swipe}
        neighbours={neighbours}
        list={list}
        onOpen={onOpen}
        onLeave={() => {
          leavingId.current = card.id;
          playback.stop();
          ride.endNow();
        }}
        drawn={(other) => <PhraseBody card={other} line={other.lines[voices.voice]} list={list} />}
      >
        <PhraseBody
          card={card}
          line={line}
          ride={line.clip === undefined ? undefined : ride}
          quiet={quiet}
          list={list}
          set={set}
        />
      </PhraseSwipe>
      <p aria-live="polite" className="sr-only">
        {hasMoved &&
          place !== undefined &&
          `Phrase ${place.at} of ${place.of}: ${asTitle(card.meaning)}`}
      </p>
    </ScreenFrame>
  );
}

const noNeighbours: PhraseNeighbours = { previous: undefined, next: undefined };

interface PhraseBodyProps {
  card: PhraseCard;
  line: PhraseLine;
  ride?: BallRide | undefined;
  /** Whether the way to the replies shows. */
  quiet?: boolean;
  list: PhraseListName | undefined;
  set?: SetBehind | undefined;
}

function PhraseBody({ card, line, ride, quiet = true, list, set }: PhraseBodyProps) {
  const [reply] = card.replyVariants;
  return (
    <div className="flex flex-1 flex-col px-6">
      <div className="flex flex-col gap-2 pt-4">
        <h1 tabIndex={-1} className="text-ui-xl font-medium outline-none">
          {asTitle(card.meaning)}
        </h1>
        {line.clip?.source === "preview" && (
          <p className="text-ui-sm text-muted-foreground">Preview Audio</p>
        )}
      </div>
      <div className="flex flex-1 flex-col justify-center py-6">
        <ToneSyllables syllables={line.syllables} ride={ride} tune={`phrases/${card.id}`} />
      </div>
      {reply !== undefined && (
        <Link
          to="/phrases/$id/replies"
          params={{ id: card.id }}
          search={listSearch(list, set)}
          className={cn(
            "-mx-3 flex min-h-13 items-center gap-3 rounded-3xl px-3 py-2 transition-[opacity,background-color] duration-120 ease-settle touch-control active:bg-muted",
            !quiet && "pointer-events-none opacity-0 focus-visible:opacity-100",
          )}
        >
          <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
            <span className="text-ui-sm text-muted-foreground">They may say</span>{" "}
            <span className="min-w-0 text-ui-md">{asTitle(reply.meaning)}</span>
          </span>
          <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
        </Link>
      )}
      {card.cue !== undefined && (
        <p className="flex min-h-13 flex-wrap items-baseline gap-x-3 py-3.5">
          <span className="text-ui-sm text-muted-foreground">When</span>
          <span className="min-w-0 flex-1 basis-40 text-ui-md">{card.cue}</span>
        </p>
      )}
    </div>
  );
}
