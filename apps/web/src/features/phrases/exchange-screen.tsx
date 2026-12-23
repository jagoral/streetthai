import type { PhraseCard, SpokenLine } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useId, useState, type ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError, PlayButton } from "../../components/play-button.tsx";
import { PlaySurface } from "../../components/play-surface.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { SlowerToggle, slowerRate } from "../../components/slower-toggle.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import { PhraseMoreSheet } from "./phrase-more-sheet.tsx";
import type { PhraseVoices } from "./phrase-voices.tsx";

export interface ExchangeScreenProps {
  /** A card with at least one Reply Variant. */
  card: PhraseCard;
  audio: AudioPlayer;
  slower: SlowerStore;
  voices: PhraseVoices;
  motion?: RideMotion | undefined;
}

/**
 * What they may say back (ch.07 §1C), a pushed screen over the Phrase Card: the learner's line and one
 * Reply Variant. A tap on a line chooses it, which makes it the large one, and plays it. Play at the
 * bottom repeats the chosen line. Next goes round the Reply Variants. No Thai script.
 */
export function ExchangeScreen({ card, audio, slower, voices, motion }: ExchangeScreenProps) {
  const [chosen, setChosen] = useState<Side>("theirs");
  const [replyIndex, setReplyIndex] = useState(0);
  const isSlower = useSlower(slower);
  const reply = card.replyVariants[replyIndex];
  const yourLine = card.lines[voices.voice];
  const theirLine = reply?.lines[voices.replyVoice] ?? noLine;
  const shared = { audio, playbackRate: isSlower ? slowerRate : 1, motion };
  const yours = useRiddenLine({ ...shared, line: yourLine });
  const theirs = useRiddenLine({ ...shared, line: theirLine });
  const { line, playback, ride } = chosen === "yours" ? yours : theirs;

  return (
    <ScreenFrame
      slot="exchange"
      headerClassName="px-3"
      header={
        <>
          <Link
            to="/phrases/$id"
            params={{ id: card.id }}
            aria-label="Back to the phrase"
            className="flex size-11 items-center justify-center rounded-full"
          >
            <Chevron direction="back" className="size-5.5" />
          </Link>
          <PhraseMoreSheet
            card={card}
            voice={voices.voice}
            onVoiceChange={voices.onVoiceChange}
            reply={{ voice: voices.replyVoice, onVoiceChange: voices.onReplyVoiceChange }}
          />
        </>
      }
      footerClassName="bg-background pt-3.5 pb-[max(34px,env(safe-area-inset-bottom,0px))]"
      footer={
        line.clip && (
          <section aria-label="Player" className="@container mx-auto max-w-[390px]">
            <div className="flex flex-col gap-3 px-2 @min-[320px]:px-6">
              <ClipError playback={playback} />
              <div className="grid grid-cols-[1fr_auto_1fr] items-center">
                <SlowerToggle slower={isSlower} onSlowerChange={slower.set} />
                <PlayButton
                  playback={playback}
                  label={chosen === "yours" ? "Play your line" : "Play their line"}
                  ride={ride}
                  size="fitted"
                />
              </div>
            </div>
          </section>
        )
      }
    >
      <h1 className="sr-only">What they may say back</h1>
      <div className="flex flex-1 flex-col px-3 pt-2">
        <ExchangeLine
          {...yours}
          who="You say"
          meaning={card.meaning}
          chosen={chosen === "yours"}
          onChoose={() => setChosen("yours")}
        />
        {reply !== undefined && (
          <div className="flex flex-1 flex-col justify-center py-4">
            <ExchangeLine
              {...theirs}
              who="They may say"
              meaning={reply.meaning}
              chosen={chosen === "theirs"}
              onChoose={() => setChosen("theirs")}
            >
              {card.replyVariants.length > 1 && (
                <button
                  type="button"
                  aria-label="Next reply"
                  onClick={() => {
                    playback.stop();
                    setReplyIndex((replyIndex + 1) % card.replyVariants.length);
                    setChosen("theirs");
                  }}
                  className="pointer-events-auto flex min-h-11 min-w-11 shrink-0 items-center justify-end text-ui-md font-medium underline underline-offset-4 transition-opacity duration-120 ease-settle select-none active:opacity-60"
                >
                  Next
                </button>
              )}
            </ExchangeLine>
          </div>
        )}
      </div>
    </ScreenFrame>
  );
}

type Side = "yours" | "theirs";

const noLine: SpokenLine = { syllables: [] };

interface RiddenLineOptions {
  audio: AudioPlayer;
  line: SpokenLine;
  playbackRate: number;
  motion: RideMotion | undefined;
}

interface RiddenLine {
  line: SpokenLine;
  playback: ClipPlayback;
  ride: BallRide;
}

function useRiddenLine({ audio, line, playbackRate, motion }: RiddenLineOptions): RiddenLine {
  const playback = useClipPlayback({ audio, url: line.clip?.url, playbackRate });
  const ride = useBallRide({ playback, line, motion });
  return { line, playback, ride };
}

interface ExchangeLineProps extends RiddenLine {
  who: string;
  meaning: string;
  chosen: boolean;
  onChoose: () => void;
  /** Stands at the end of the row that says who speaks. */
  children?: ReactNode;
}

function ExchangeLine({
  line,
  playback,
  ride,
  who,
  meaning,
  chosen,
  onChoose,
  children,
}: ExchangeLineProps) {
  const soundId = useId();
  const { clip, syllables } = line;

  return (
    <section aria-label={who} data-chosen={chosen} className="relative px-3 py-2">
      {clip !== undefined && (
        <PlaySurface
          playback={playback}
          meaning={meaning}
          describedBy={soundId}
          current={chosen}
          onPlay={() => {
            onChoose();
            playback.toggle();
          }}
        />
      )}
      <div className="pointer-events-none relative flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-ui-sm text-muted-foreground">{who}</p>
          {children}
        </div>
        <p
          aria-hidden={clip !== undefined}
          className={cn(chosen ? "text-ui-xl font-medium text-balance" : "text-ui-md")}
        >
          {meaning}
        </p>
        {chosen && clip?.source === "preview" && (
          <p className="text-ui-sm text-muted-foreground">Preview Audio</p>
        )}
        <div id={soundId} aria-hidden={clip !== undefined}>
          <ToneSyllables
            syllables={syllables}
            size={chosen ? "long" : "list"}
            ride={chosen && clip !== undefined ? ride : undefined}
          />
        </div>
      </div>
    </section>
  );
}
