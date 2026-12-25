import type { PhraseCard, SpokenLine } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useId, useState, type ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { PlaySurface } from "../../components/play-surface.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { slowerRate } from "../../components/slower-toggle.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide, type BallRide } from "../../ride/use-ball-ride.ts";
import { listSearch, type PhraseListName, type SetBehind } from "../saved/list-search.ts";
import { PhraseMoreSheet, type ExplainedLine } from "./phrase-more-sheet.tsx";
import { PhrasePlayer } from "./phrase-player.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import type { PhraseVoices } from "./phrase-voices.tsx";

export interface ExchangeScreenProps {
  /** A card with at least one Reply Variant. */
  card: PhraseCard;
  audio: AudioPlayer;
  slower: SlowerStore;
  voices: PhraseVoices;
  memory?: StageMemory | undefined;
  motion?: RideMotion | undefined;
  /** The list that the phrase was opened from, unless it is Phrases. */
  list?: PhraseListName | undefined;
  /** The Word Set that opened the phrase, for the way back. */
  set?: SetBehind | undefined;
  /** The arrow back, when the exchange was not opened from the phrase itself. */
  back?: ReactNode;
}

/**
 * What they may say back (ch.07 §1C), a pushed screen over the Phrase Card: the learner's line and one
 * Reply Variant. A tap on a line chooses it, which makes it the large one, and plays it. Play at the
 * bottom repeats the chosen line. Next goes round the Reply Variants. More explains the chosen line word
 * by word. No Thai script.
 */
export function ExchangeScreen({
  card,
  audio,
  slower,
  voices,
  memory,
  motion,
  list,
  set,
  back,
}: ExchangeScreenProps) {
  const [chosen, setChosen] = useState<Side>("theirs");
  const [replyIndex, setReplyIndex] = useState(0);
  const isSlower = useSlower(slower);
  const reply = card.replyVariants[replyIndex];
  const yourLine = card.lines[voices.voice];
  const theirLine = reply?.lines[voices.replyVoice];
  const shared = { audio, playbackRate: isSlower ? slowerRate : 1, motion };
  const yours = useRiddenLine({ ...shared, line: yourLine });
  const theirs = useRiddenLine({ ...shared, line: theirLine ?? noLine });
  const { line, playback, ride } = chosen === "yours" ? yours : theirs;

  const explained: ExplainedLine =
    chosen === "theirs" && reply !== undefined && theirLine !== undefined
      ? { line: theirLine, who: theySay, meaning: asTitle(reply.meaning) }
      : { line: yourLine, who: youSay, meaning: asTitle(card.meaning) };

  return (
    <ScreenFrame
      slot="exchange"
      headerClassName="px-3"
      header={
        <>
          {back ?? (
            <Link
              to="/phrases/$id"
              params={{ id: card.id }}
              search={listSearch(list, set)}
              aria-label="Back to the phrase"
              className={iconButtonClassName}
            >
              <Chevron direction="back" className="size-5.5" />
            </Link>
          )}
          <PhraseMoreSheet
            card={card}
            audio={audio}
            memory={memory}
            playback={yours.playback}
            voice={voices.voice}
            onVoiceChange={voices.onVoiceChange}
            reply={{ voice: voices.replyVoice, onVoiceChange: voices.onReplyVoiceChange }}
            explained={explained}
          />
        </>
      }
      footerClassName="bg-background pt-3.5 pb-[max(34px,env(safe-area-inset-bottom,0px))]"
      footer={
        line.clip && (
          <PhrasePlayer
            playback={playback}
            label={chosen === "yours" ? "Play your line" : "Play their line"}
            ride={ride}
            slower={slower}
          />
        )
      }
    >
      <h1 className="sr-only">What they may say back</h1>
      <div className="flex flex-1 flex-col px-3 pt-2">
        <ExchangeLine
          {...yours}
          who={youSay}
          tune={`phrases/${card.id}`}
          meaning={card.meaning}
          chosen={chosen === "yours"}
          onChoose={() => setChosen("yours")}
        />
        {reply !== undefined && (
          <div className="flex flex-1 flex-col justify-center py-4">
            <ExchangeLine
              {...theirs}
              who={theySay}
              meaning={reply.meaning}
              chosen={chosen === "theirs"}
              onChoose={() => setChosen("theirs")}
              besideWho={
                card.replyVariants.length > 1 && (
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
                )
              }
            />
          </div>
        )}
      </div>
    </ScreenFrame>
  );
}

type Side = "yours" | "theirs";

const youSay = "You say";
const theySay = "They may say";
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
  /** What the line belongs to, by which it travels between screens. */
  tune?: string;
  who: string;
  meaning: string;
  chosen: boolean;
  onChoose: () => void;
  besideWho?: ReactNode;
}

function ExchangeLine({
  line,
  playback,
  ride,
  who,
  meaning,
  chosen,
  onChoose,
  besideWho,
  tune,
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
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
            <p className={cn("text-ui-sm text-muted-foreground", chosen && "w-full py-3")}>{who}</p>
            <p
              aria-hidden={clip !== undefined}
              className={cn(
                "min-w-0",
                chosen ? "text-ui-xl font-medium text-balance" : "text-ui-md",
              )}
            >
              {asTitle(meaning)}
            </p>
          </div>
          {besideWho}
        </div>
        {chosen && clip?.source === "preview" && (
          <p className="text-ui-sm text-muted-foreground">Preview Audio</p>
        )}
        <div id={soundId} aria-hidden={clip !== undefined}>
          <ToneSyllables
            tune={tune}
            syllables={syllables}
            size={chosen ? "long" : "list"}
            ride={chosen && clip !== undefined ? ride : undefined}
          />
        </div>
      </div>
    </section>
  );
}
