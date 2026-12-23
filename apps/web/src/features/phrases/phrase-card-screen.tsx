import type { PhraseCard, Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useSlower, type SlowerStore } from "../../audio/slower-store.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError, PlayButton } from "../../components/play-button.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { SlowerToggle, slowerRate } from "../../components/slower-toggle.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { DEFAULT_LEARNER_VOICE } from "../learner/use-learner-voice.ts";
import { PhraseMoreSheet } from "./phrase-more-sheet.tsx";

export interface PhraseCardScreenProps {
  card: PhraseCard;
  audio: AudioPlayer;
  /** Shared by every card, so Slower stays on when the learner opens another one. */
  slower: SlowerStore;
  initialVoice?: Voice;
  motion?: RideMotion | undefined;
}

/**
 * The core ch.07 §1C Phrase Card, a pushed screen at least one screen tall: the meaning, the
 * learner's line as tone syllables, and a player that stays at the bottom while the rest scrolls, with
 * no Thai script (ADR-0006). Play is the ball that rides the strokes with the voice. Slower slows both,
 * also mid-phrase, and stays on in every card until tapped again. Everything else is in the More sheet.
 */
export function PhraseCardScreen({
  card,
  audio,
  slower,
  initialVoice = DEFAULT_LEARNER_VOICE,
  motion,
}: PhraseCardScreenProps) {
  const [overrideVoice, setOverrideVoice] = useState<Voice | undefined>(undefined);
  const isSlower = useSlower(slower);
  const voice = overrideVoice ?? initialVoice;
  const line = card.lines[voice];
  const playback = useClipPlayback({
    audio,
    url: line.clip?.url,
    playbackRate: isSlower ? slowerRate : 1,
  });
  const ride = useBallRide({ playback, line, motion });

  return (
    <ScreenFrame
      slot="phrase-card"
      headerClassName="px-3"
      header={
        <>
          <Link
            to="/phrases"
            aria-label="Back to Phrases"
            className="flex size-11 items-center justify-center rounded-full"
          >
            <Chevron direction="back" className="size-5.5" />
          </Link>
          <PhraseMoreSheet card={card} voice={voice} onVoiceChange={setOverrideVoice} />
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
                <PlayButton playback={playback} label="Play your line" ride={ride} size="fitted" />
              </div>
            </div>
          </section>
        )
      }
    >
      <div className="flex flex-1 flex-col px-6">
        <div className="flex flex-col gap-2 pt-4">
          <h1 className="text-ui-xl font-medium">{card.meaning}</h1>
          {line.clip?.source === "preview" && (
            <p className="text-ui-sm text-muted-foreground">Preview Audio</p>
          )}
        </div>
        <div className="flex flex-1 flex-col justify-center py-6">
          <ToneSyllables
            syllables={line.syllables}
            ride={line.clip === undefined ? undefined : ride}
          />
        </div>
      </div>
    </ScreenFrame>
  );
}
