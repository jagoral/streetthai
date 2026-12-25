import type { PhraseCard, PhraseLine, TopicSummary, WordSetSummary } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useRef } from "react";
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
import { PhraseMoreSheet } from "./phrase-more-sheet.tsx";
import { PhrasePlayer } from "./phrase-player.tsx";
import { PhraseSwipe, type PhraseNeighbours } from "./phrase-swipe.tsx";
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
  onOpen?: (card: PhraseCard) => void;
  /** What Save shows and does, and the list to go back to. Without it there is no Save. */
  saved?: SavedHere | undefined;
  /** The Topic of the phrase, where Back leads unless the phrase was opened from Saved. */
  topic: Pick<TopicSummary, "id" | "title">;
  /** The Word Set that opened the phrase, where Back leads then. */
  set?: (SetBehind & Pick<WordSetSummary, "title">) | undefined;
  /** Hears a tap on the arrow back to the list. */
  onBack?: () => void;
}

/**
 * The core ch.07 §1C Phrase Card, a pushed screen at least one screen tall: the meaning, the
 * learner's line as tone syllables, and a player that stays at the bottom while the rest scrolls, with
 * no Thai script (ADR-0006). Play is the ball that rides the strokes with the voice. Slower slows both,
 * also mid-phrase, and stays on in every card until tapped again. A card with Reply Variants has a row
 * that opens the exchange. It fades out while the phrase plays, but keeps its place and the focus. In a
 * reaction, which has none, its Cue stands there.
 * A swipe across the phrase opens the one beside it in its Topic, or in Saved. Save stands beside More, and does nothing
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
  onOpen = () => {},
  saved,
  topic,
  set,
  onBack,
}: PhraseCardScreenProps) {
  const isSlower = useSlower(slower);
  const isLeaving = useRef(false);
  const list = saved?.list;
  const line = card.lines[voices.voice];
  const playback = useClipPlayback({
    audio,
    url: line.clip?.url,
    playbackRate: isSlower ? slowerRate : 1,
  });
  const ride = useBallRide({ playback, line, motion, carry: audio });
  const quiet = playback.status !== "playing" && !ride.ballIsOut;

  return (
    <ScreenFrame
      slot="phrase-card"
      headerClassName="px-3"
      header={
        <>
          <Link
            {...(list === "saved"
              ? ({ to: "/saved" } as const)
              : set === undefined
                ? ({ to: "/topics/$id", params: { id: topic.id } } as const)
                : ({
                    to: "/phrases/words/$id",
                    params: { id: set.id },
                    search: originSearch(set.from),
                  } as const))}
            resetScroll={false}
            onClick={(event) => {
              if (isPlainClick(event)) onBack?.();
            }}
            aria-label={list === "saved" ? "Back to Saved" : `Back to ${(set ?? topic).title}`}
            className={iconButtonClassName}
          >
            <Chevron direction="back" className="size-5.5" />
          </Link>
          <div className="flex min-w-0 items-center">
            {saved !== undefined && (
              <>
                <SaveMessage save={saved.save} className="mr-0.5 min-w-0 text-right text-ui-sm" />
                <SaveButton
                  save={{
                    ...saved.save,
                    toggle: () => {
                      if (!isLeaving.current) saved.save.toggle();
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
        line.clip && (
          <PhrasePlayer playback={playback} label="Play your line" ride={ride} slower={slower} />
        )
      }
    >
      <PhraseSwipe
        neighbours={neighbours}
        list={list}
        onOpen={onOpen}
        onLeave={() => {
          isLeaving.current = true;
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
        <h1 className="text-ui-xl font-medium">{asTitle(card.meaning)}</h1>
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
