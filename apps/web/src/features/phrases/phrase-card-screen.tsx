import type { PhraseCard, PhraseLine } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { carryChange, fadeChange } from "../../lib/screen-change.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import { PhraseMoreSheet } from "./phrase-more-sheet.tsx";
import { PhrasePlayer } from "./phrase-player.tsx";
import { PhraseSwipe, type PhraseNeighbours } from "./phrase-swipe.tsx";
import type { PhraseVoices } from "./phrase-voices.tsx";

export interface PhraseCardScreenProps {
  card: PhraseCard;
  audio: AudioPlayer;
  /** Shared by every card, so Slower stays on when the learner opens another one. */
  slower: SlowerStore;
  voices: PhraseVoices;
  motion?: RideMotion | undefined;
  /** The phrases that a swipe opens. */
  neighbours?: PhraseNeighbours;
  onOpen?: (card: PhraseCard) => void;
}

/**
 * The core ch.07 §1C Phrase Card, a pushed screen at least one screen tall: the meaning, the
 * learner's line as tone syllables, and a player that stays at the bottom while the rest scrolls, with
 * no Thai script (ADR-0006). Play is the ball that rides the strokes with the voice. Slower slows both,
 * also mid-phrase, and stays on in every card until tapped again. A card with Reply Variants has a row
 * that opens the exchange. It fades out while the phrase plays, but keeps its place and the focus.
 * A swipe across the phrase opens the one beside it in the list. Everything else is in the More sheet.
 */
export function PhraseCardScreen({
  card,
  audio,
  slower,
  voices,
  motion,
  neighbours = noNeighbours,
  onOpen = () => {},
}: PhraseCardScreenProps) {
  const isSlower = useSlower(slower);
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
            to="/phrases"
            viewTransition={fadeChange}
            aria-label="Back to Phrases"
            className={iconButtonClassName}
          >
            <Chevron direction="back" className="size-5.5" />
          </Link>
          <PhraseMoreSheet
            card={card}
            playback={playback}
            voice={voices.voice}
            onVoiceChange={voices.onVoiceChange}
          />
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
        onOpen={onOpen}
        drawn={(other) => <PhraseBody card={other} line={other.lines[voices.voice]} />}
      >
        <PhraseBody
          card={card}
          line={line}
          ride={line.clip === undefined ? undefined : ride}
          quiet={quiet}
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
}

function PhraseBody({ card, line, ride, quiet = true }: PhraseBodyProps) {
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
        <ToneSyllables syllables={line.syllables} ride={ride} />
      </div>
      {reply !== undefined && (
        <Link
          to="/phrases/$id/replies"
          params={{ id: card.id }}
          viewTransition={carryChange}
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
    </div>
  );
}
