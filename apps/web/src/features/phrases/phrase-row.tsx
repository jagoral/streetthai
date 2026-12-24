import type { PhraseCard, PhraseSummary, Voice } from "@streetthai/content";
import { phraseSizes } from "@streetthai/ui";
import { Link } from "@tanstack/react-router";
import { memo, useId } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { PlaySurface } from "../../components/play-surface.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { fadeChange } from "../../lib/screen-change.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { openerIn, type FocusReturn } from "../../lib/focus-return.ts";
import { useOpener } from "../../lib/use-opener.ts";
import { listSearch, type PhraseListName } from "../saved/list-search.ts";
import { passHeading } from "./pass-heading.ts";

export interface LockedPhraseLinkProps {
  phrase: Pick<PhraseSummary, "id" | "meaning">;
  focusReturn: FocusReturn;
  /** The list that the row stands in, and that closing the Paywall returns to. */
  list: PhraseListName;
}

/** A locked phrase among open ones: it says itself what opens it, and leads to the Paywall. */
export function LockedPhraseLink({ phrase, focusReturn, list }: LockedPhraseLinkProps) {
  const { id, meaning } = phrase;
  const opener = openerIn(list, id);
  return (
    <Link
      to="/plans"
      search={{ phrase: id, ...listSearch(list) }}
      ref={(element) => focusReturn.returnFocus(opener, element)}
      onClick={() => focusReturn.opened(opener)}
      aria-label={lockedLabel(meaning)}
      className="flex min-h-16 items-center gap-1 rounded-3xl py-2 pl-3 text-muted-foreground transition-colors duration-120 ease-settle wrap-anywhere touch-control active:bg-tab-pill"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-ui-lead">{asTitle(meaning)}</span>
        <span className="text-ui-sm">{passHeading}</span>
      </span>
      <span className="flex size-11 shrink-0 items-center justify-center">
        <LockIcon className="size-4.5" />
      </span>
    </Link>
  );
}

/** A phrase whose card did not load. It is as tall as a card with one row of strokes, so
 * little moves when the card comes. */
export function PlainRow({ phrase: { id, meaning }, list }: PlainRowProps) {
  return (
    <li data-slot="plain-row" className="relative flex gap-1 pt-2.5 pb-1.5 pl-3 wrap-anywhere">
      <Link
        to="/phrases/$id"
        params={{ id }}
        search={listSearch(list)}
        viewTransition={fadeChange}
        aria-label={`Open: ${meaning}`}
        className="touch-control flex min-w-0 flex-1 flex-col gap-1.5 text-ui-lead"
      >
        {asTitle(meaning)}
        <span aria-hidden="true" style={{ height: phraseSizes.list.rowHeight }} />
      </Link>
      <span className="size-11 shrink-0" />
    </li>
  );
}

export interface PlainRowProps {
  phrase: Pick<PhraseSummary, "id" | "meaning">;
  /** The list that the row stands in, unless it is the Topic of the phrase. */
  list?: PhraseListName;
}

/** The part of a Phrase Card that its row shows and plays. */
export type RowCard = Pick<PhraseCard, "id" | "meaning" | "lines">;

export interface PhraseRowProps {
  card: RowCard;
  voice: Voice;
  audio: AudioPlayer;
  motion: RideMotion | undefined;
  /** Whether the row shows the ring and the arrow. */
  active: boolean;
  /** Hears that the row plays, or that its arrow opens the card: it is then the active one. */
  onPlay: (id: string) => void;
  /** The list that the row stands in, unless it is the Topic of the phrase. */
  list?: PhraseListName;
  /** The name under which its arrow takes the focus back. */
  opener: string;
  focusReturn: FocusReturn;
}

/** One open phrase of a phone list. A tap plays it, and the arrow opens its card. */
export const PhraseRow = memo(function PhraseRow({
  card,
  voice,
  audio,
  motion,
  active,
  onPlay,
  list,
  opener,
  focusReturn,
}: PhraseRowProps) {
  const soundId = useId();
  const line = card.lines[voice];
  const playback = useClipPlayback({ audio, url: line.clip?.url });
  const ride = useBallRide({ playback, line, motion });
  const playable = line.clip !== undefined;
  const arrow = useOpener(focusReturn, opener);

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
        <p aria-hidden="true" className="text-ui-lead">
          {asTitle(card.meaning)}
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
        search={listSearch(list)}
        viewTransition={fadeChange}
        ref={arrow.ref}
        onClick={() => {
          arrow.onClick();
          onPlay(card.id);
        }}
        aria-label={`Open: ${card.meaning}`}
        className={cn(
          "touch-control flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground",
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

/** What a screen reader says for a locked row, which leads to the Thailand Pass. */
export function lockedLabel(meaning: string): string {
  return `${/[.!?]$/.test(meaning) ? meaning : `${meaning}.`} Locked. Opens the Thailand Pass.`;
}
