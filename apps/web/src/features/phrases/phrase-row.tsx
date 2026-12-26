import type { PhraseCard, PhraseSummary, SpokenLine, Syllable, Voice } from "@streetthai/content";
import { phraseSizes } from "@streetthai/ui";
import { Link } from "@tanstack/react-router";
import { memo, useId, useLayoutEffect, useRef, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { PlaySurface } from "../../components/play-surface.tsx";
import { ToneSyllables, phraseGaps } from "../../components/tone-syllables.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { useBallRide } from "../../ride/use-ball-ride.ts";
import { openerIn, type FocusReturn, useOpener } from "../../lib/focus-return.ts";
import { listSearch, type PhraseListName } from "../saved/list-search.ts";
import { evenRowsWidth } from "./card-fit.ts";
import { OpenedTitle } from "./opened-title.tsx";
import { PhraseWarning } from "./phrase-warning.tsx";
import { nameInList } from "./phrase-warnings.ts";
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
export function PlainRow({ phrase: { id, meaning }, list, isOpened = false }: PlainRowProps) {
  return (
    <li data-slot="plain-row" className="relative flex gap-1 pt-2.5 pb-1.5 pl-3 wrap-anywhere">
      <Link
        to="/phrases/$id"
        params={{ id }}
        search={listSearch(list)}
        aria-label={`Open: ${nameInList({ id, meaning }, isOpened)}`}
        className="touch-control flex min-w-0 flex-1 flex-col gap-1.5 text-ui-lead"
      >
        <span>
          <OpenedTitle meaning={meaning} isOpened={isOpened} />
          <PhraseWarning phrase={{ id }} />
        </span>
        <span aria-hidden="true" style={{ height: phraseSizes.list.rowHeight }} />
      </Link>
      <span className="size-11 shrink-0" />
    </li>
  );
}

export interface PlainRowProps {
  phrase: Pick<PhraseSummary, "id" | "meaning">;
  /** Whether the row shows that the Learner has opened the phrase. */
  isOpened?: boolean;
  /** The list that the row stands in, unless it is the Topic of the phrase. */
  list?: PhraseListName;
}

/** The part of a Phrase Card that its row shows and plays. */
export interface RowCard extends Pick<PhraseCard, "id" | "meaning"> {
  readonly lines: Readonly<Record<Voice, SpokenLine>>;
}

export interface PhraseRowProps {
  card: RowCard;
  voice: Voice;
  audio: AudioPlayer;
  motion: RideMotion | undefined;
  /** Whether the row shows the ring and the arrow. */
  active: boolean;
  /** Whether the row shows that the Learner has opened the phrase. */
  isOpened?: boolean;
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
  isOpened = false,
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
  const { room, evenWidth } = useEvenRows(line.syllables);

  return (
    <li data-slot="phrase-row" className="phrase-row">
      {playable && (
        <PlaySurface
          playback={playback}
          meaning={nameInList(card, false)}
          describedBy={soundId}
          onPlay={() => {
            onPlay(card.id);
            playback.toggle();
          }}
        />
      )}
      <div className="phrase-row-line">
        <p aria-hidden="true" className="text-ui-lead">
          <OpenedTitle meaning={card.meaning} isOpened={isOpened} />
          <PhraseWarning phrase={card} />
        </p>
        <div ref={room} id={soundId} aria-hidden="true">
          <ToneSyllables
            syllables={line.syllables}
            size="list"
            fitted={{ width: evenWidth }}
            tune={`phrases/${card.id}`}
            ride={active && playable ? ride : undefined}
          />
        </div>
        {active && <ClipError playback={playback} className="pb-1 text-left" />}
      </div>
      <Link
        to="/phrases/$id"
        params={{ id: card.id }}
        search={listSearch(list)}
        ref={arrow.ref}
        onClick={(event) => {
          arrow.onClick(event);
          onPlay(card.id);
        }}
        aria-label={`Open: ${nameInList(card, isOpened)}`}
        className={cn(
          "phrase-row-arrow",
          playable ? "phrase-row-arrow-beside-play" : "after:absolute after:inset-0",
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

/** The width that breaks a line of the list into even rows, so that no row has the polite word alone. */
function useEvenRows(syllables: readonly Syllable[]) {
  const room = useRef<HTMLDivElement>(null);
  const [evenWidth, setEvenWidth] = useState<number | undefined>(undefined);
  useLayoutEffect(() => {
    const element = room.current;
    if (element === null) return;
    const words = [...element.querySelectorAll('[data-slot="tone-word"]')];
    const measure = () => {
      const full = widthOf(element);
      if (full === 0) return;
      const line = { words: words.map(widthOf), gap: phraseGaps.word * phraseSizes.list.word };
      setEvenWidth(evenRowsWidth(line, full + measuringSlack));
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const part of [element, ...words]) observer.observe(part);
    return () => observer.disconnect();
  }, [syllables]);
  return { room, evenWidth };
}

function widthOf(element: Element): number {
  return Number.parseFloat(getComputedStyle(element).width) || 0;
}

/** Browsers lay out in small fractions of a pixel, in px. */
const measuringSlack = 0.05;
