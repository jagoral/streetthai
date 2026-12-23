import type { PhraseCard, Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { memo, useId, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { AppShell, BodyText } from "../../components/app-shell.tsx";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { PlaySurface } from "../../components/play-surface.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { DEFAULT_LEARNER_VOICE } from "../learner/use-learner-voice.ts";

export interface PhraseListProps {
  phrases: readonly PhraseCard[];
  audio: AudioPlayer;
  voice?: Voice;
  motion?: RideMotion | undefined;
}

/**
 * The Phrases tab: one row per loaded Phrase Card with its meaning and tone strokes in the learner's
 * voice. A tap on a row plays it, and the ball rides its strokes. The active row, the last one played
 * or else the first, shows the ring and the arrow that opens the card. Clips play at normal speed,
 * because Slower has no button here. No Thai script on the list (ch.07 §1C).
 */
export function PhraseList({
  phrases,
  audio,
  voice = DEFAULT_LEARNER_VOICE,
  motion,
}: PhraseListProps) {
  const [lastPlayed, setLastPlayed] = useState<string | undefined>(undefined);
  const activeId = lastPlayed ?? phrases[0]?.id;

  return (
    <AppShell title="Phrases" gutter="close">
      {phrases.some((card) => card.lines[voice].clip?.source === "preview") && (
        <p className="mb-4 text-ui-sm text-muted-foreground">Preview Audio</p>
      )}
      {phrases.length === 0 ? (
        <BodyText>No phrases yet.</BodyText>
      ) : (
        <ul className="-mx-3 flex flex-col gap-1">
          {phrases.map((card) => (
            <PhraseRow
              key={card.id}
              card={card}
              voice={voice}
              audio={audio}
              motion={motion}
              active={card.id === activeId}
              onPlay={setLastPlayed}
            />
          ))}
        </ul>
      )}
    </AppShell>
  );
}

interface PhraseRowProps {
  card: PhraseCard;
  voice: Voice;
  audio: AudioPlayer;
  motion: RideMotion | undefined;
  active: boolean;
  onPlay: (id: string) => void;
}

const PhraseRow = memo(function PhraseRow({
  card,
  voice,
  audio,
  motion,
  active,
  onPlay,
}: PhraseRowProps) {
  const soundId = useId();
  const line = card.lines[voice];
  const playback = useClipPlayback({ audio, url: line.clip?.url });
  const ride = useBallRide({ playback, line, motion });
  const playable = line.clip !== undefined;

  return (
    <li
      data-slot="phrase-row"
      className="relative flex items-center gap-1 pt-2.5 pb-1.5 pl-3 wrap-anywhere"
    >
      {playable && (
        <PlaySurface
          playback={playback}
          meaning={card.meaning}
          describedBy={soundId}
          onPlay={() => {
            onPlay(card.id);
            playback.toggle();
          }}
        />
      )}
      <div className="pointer-events-none relative flex min-w-0 flex-1 flex-col gap-1.5">
        <p aria-hidden="true" className="text-ui-md">
          {card.meaning}
        </p>
        <div id={soundId} aria-hidden="true">
          <ToneSyllables
            syllables={line.syllables}
            size="list"
            ride={active && playable ? ride : undefined}
          />
        </div>
        {active && <ClipError playback={playback} className="pb-1 text-left" />}
      </div>
      <Link
        to="/phrases/$id"
        params={{ id: card.id }}
        aria-label={`Open: ${card.meaning}`}
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground",
          playable
            ? "relative transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100"
            : "after:absolute after:inset-0",
          playable && !active && "pointer-events-none opacity-0 focus-visible:opacity-100",
        )}
      >
        <Chevron direction="forward" className="size-5.5" />
      </Link>
    </li>
  );
});
