import { phraseGate, type PhraseSummary, type TopicPhrase, type Voice } from "@streetthai/content";
import { phraseSizes } from "@streetthai/ui";
import { Link } from "@tanstack/react-router";
import { memo, useId, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { formatCalendarDate, type EntitlementView } from "../../billing/use-entitlement.ts";
import { AppShell, BodyText } from "../../components/app-shell.tsx";
import { textPressClassName } from "../../components/action-class.ts";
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
import { DEFAULT_LEARNER_VOICE } from "../learner/use-learner-voice.ts";
import { listSearch, type PhraseListName } from "../saved/list-search.ts";
import { SavedLink } from "../saved/saved-link.tsx";
import { passHeading } from "./pass-heading.ts";

export interface PhraseListProps {
  /** A phrase whose card is not loaded shows its meaning, and an open one leads to its page. */
  phrases: readonly (TopicPhrase | PhraseSummary)[];
  audio: AudioPlayer;
  voice?: Voice;
  motion?: RideMotion | undefined;
  /** The Learner's access, or `undefined` while the app does not know it. */
  access: ListAccess | undefined;
  focusReturn: FocusReturn;
  /** How many phrases are saved. The row that opens Saved shows from the first one on. */
  savedCount?: number | undefined;
}

/** The part of the Learner's access that the list shows. */
export type ListAccess = Pick<EntitlementView, "hasPaidAccess" | "passEndedAt">;

/**
 * The Phrases tab: one row per loaded Phrase Card with its meaning and tone strokes in the learner's
 * voice. A tap on a row plays it, and the ball rides its strokes. The active row, the last one played
 * or else the first, shows the ring and the arrow that opens the card. Clips play at normal speed,
 * because Slower has no button here. No Thai script on the list (ch.07 §1C).
 *
 * Phrases that need the Thailand Pass stand after the free ones with their meaning and a lock, and each
 * opens the Paywall. After a Pass ended, a line under the title says when. While the app does not know
 * the Learner's access, only the free phrases show (ADR-0012). Once a phrase is saved, the row that opens
 * Saved stands first.
 */
export function PhraseList({
  phrases,
  audio,
  voice = DEFAULT_LEARNER_VOICE,
  motion,
  access,
  focusReturn,
  savedCount = 0,
}: PhraseListProps) {
  const lockedId = useId();
  const [lastPlayed, setLastPlayed] = useState<string | undefined>(undefined);
  const open = phrases.filter((card) => phraseGate(card, access) === "open");
  const locked = phrases.filter((card) => phraseGate(card, access) === "locked");
  const cards = open.filter(isCard);
  const activeId = lastPlayed ?? cards[0]?.id;
  const endedAt = access?.passEndedAt ?? null;
  const isPreview = cards.some((card) => card.lines[voice].clip?.source === "preview");

  return (
    <AppShell title="Phrases" gutter="close" note={isPreview ? "Preview Audio" : undefined}>
      {endedAt !== null && (
        <div className="flex min-h-11 items-center gap-3 pb-3 text-ui-sm">
          <p className="min-w-0 flex-1">
            Your Thailand Pass ended on {formatCalendarDate(endedAt)}
          </p>
          <Link
            to="/plans"
            ref={(element) => focusReturn.returnFocus("extend", element)}
            onClick={() => focusReturn.opened("extend")}
            className={cn(
              textPressClassName,
              "touch-control flex min-h-11 min-w-11 items-center justify-end font-medium underline underline-offset-4",
            )}
          >
            Extend
          </Link>
        </div>
      )}
      {savedCount > 0 && (
        <div className="-mx-3">
          <SavedLink count={savedCount} />
        </div>
      )}
      {phrases.length === 0 ? (
        <BodyText>No phrases yet.</BodyText>
      ) : (
        <ul className="-mx-3 flex flex-col gap-1 pt-2">
          {open.map((phrase) =>
            isCard(phrase) ? (
              <PhraseRow
                key={phrase.id}
                card={phrase}
                voice={voice}
                audio={audio}
                motion={motion}
                active={phrase.id === activeId}
                onPlay={setLastPlayed}
              />
            ) : (
              <PlainRow key={phrase.id} phrase={phrase} />
            ),
          )}
        </ul>
      )}
      {locked.length > 0 && (
        <section aria-labelledby={lockedId} className="-mx-3 pt-6">
          <h2 id={lockedId} className="px-3 pb-1 text-ui-sm font-medium text-muted-foreground">
            {passHeading}
          </h2>
          <ul className="flex flex-col">
            {locked.map(({ id, meaning }) => (
              <li key={id} data-slot="locked-row">
                <Link
                  to="/plans"
                  search={{ phrase: id }}
                  ref={(element) => focusReturn.returnFocus(id, element)}
                  onClick={() => focusReturn.opened(id)}
                  aria-label={`${asSentence(meaning)} Locked. Opens the Thailand Pass.`}
                  className="flex min-h-12 items-center gap-3.5 rounded-3xl px-3 py-3 text-ui-lead text-muted-foreground transition-colors duration-120 ease-settle wrap-anywhere touch-control active:bg-muted"
                >
                  <span className="min-w-0 flex-1">{asTitle(meaning)}</span>
                  <LockIcon className="size-4.5 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </AppShell>
  );
}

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
      aria-label={`${asSentence(meaning)} Locked. Opens the Thailand Pass.`}
      className="flex min-h-16 items-center gap-1 rounded-3xl py-2 pl-3 text-muted-foreground transition-colors duration-120 ease-settle wrap-anywhere touch-control active:bg-muted"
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

function isCard(phrase: TopicPhrase | PhraseSummary): phrase is TopicPhrase {
  return "lines" in phrase;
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
  /** The list that the row stands in, unless it is Phrases. */
  list?: PhraseListName;
}

export interface PhraseRowProps {
  card: TopicPhrase;
  voice: Voice;
  audio: AudioPlayer;
  motion: RideMotion | undefined;
  /** Whether the row shows the ring and the arrow. */
  active: boolean;
  onPlay: (id: string) => void;
  /** The list that the row stands in, unless it is Phrases. */
  list?: PhraseListName;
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

function asSentence(meaning: string): string {
  return /[.!?]$/.test(meaning) ? meaning : `${meaning}.`;
}
