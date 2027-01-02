import { Link, useRouteContext } from "@tanstack/react-router";
import { useEffect, useId } from "react";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { Chevron } from "../../components/chevron.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { useHere } from "../../lib/came-from.tsx";
import { openerIn, useOpener } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import type { PhraseSearch } from "../one-phrase/phrase-search.ts";
import { PhraseWarning } from "../phrases/phrase-warning.tsx";
import { nameInList } from "../phrases/phrase-warnings.ts";
import { useTellShelf } from "../shelf/shelf-play.tsx";
import { where } from "../three-places/where.ts";
import { useSaidSyllable } from "../words/use-said-syllable.ts";
import type { RowLine } from "./row-line.ts";
import { useShow } from "./show-line.tsx";
import { SoundsInRow } from "./sounds-in-row.tsx";
import { useLearnerLinesStore } from "./use-learner-lines.tsx";

export interface LineRowProps {
  line: RowLine;
  /** What the page is called, for the way back from the page of the line. */
  from: string;
  /** Whether the line has a page of its own that the Learner may open. */
  hasPage: boolean;
  /** The list in which a swipe on that page stays, when it is not that of the own place of the line. */
  search?: PhraseSearch | undefined;
  /** Whether its clip loads before somebody plays it. */
  preload?: boolean;
  /** Plays the line as a part of a longer playback, such as all lines of a page. */
  heardInTurn?: ClipPlayback | undefined;
  motion?: RideMotion | undefined;
}

/**
 * One line in any list of the three places: Play, the English with the sounds under it, which open its page, and on a
 * phone "Show". It keeps its height and the place of "Show" while it plays.
 */
export function LineRow({
  line: { id, meaning, heard },
  from,
  hasPage,
  search = inOwnPlace,
  preload = true,
  heardInTurn,
  motion,
}: LineRowProps) {
  const { audio, focusReturn } = useRouteContext({ from: "__root__" });
  const store = useLearnerLinesStore();
  const show = useShow();
  const tellShelf = useTellShelf();
  const own = useClipPlayback({
    audio,
    url: heard?.clip?.url,
    preload,
    onEnd: () => tellShelf({ type: "heard", line: id }),
    onBroken: () => tellShelf({ type: "stop", line: id }),
  });
  const playback = heardInTurn ?? own;
  const saidAt = useSaidSyllable({
    playback,
    line: heard ?? silence,
    isOn: heard !== undefined,
    motion,
  });
  const isInTurn = heardInTurn !== undefined;
  useEffect(() => {
    if (isInTurn) tellShelf({ type: "rest" });
  }, [isInTurn, tellShelf]);
  const ids = { english: useId(), sounds: useId() };
  const opener = useOpener(focusReturn, openerIn("lines", id));
  const here = useHere(from);
  const words = (
    <>
      <span id={ids.english} className="text-ui-md font-medium lg:text-ui-lead">
        {hasPage ? <WithArrow>{meaning}</WithArrow> : meaning}
        <PhraseWarning phrase={{ id }} />
      </span>
      {heard === undefined ? (
        <span aria-hidden="true" className="block h-6" />
      ) : (
        <SoundsInRow id={ids.sounds} syllables={heard.syllables} saidAt={saidAt} />
      )}
    </>
  );
  const wordsClassName = "flex min-h-11 min-w-0 flex-col justify-center gap-px py-0.5";
  return (
    <li data-slot="line-row" data-line={id}>
      <div
        role="group"
        aria-labelledby={ids.english}
        className="flex min-h-15.5 items-center gap-3.5 py-1.5 wrap-anywhere"
      >
        <PlayKey
          playback={playback}
          meaning={meaning}
          hasNoClip={heard?.clip === undefined}
          describedBy={ids.sounds}
          onPlay={() => {
            store.note(id);
            tellShelf({ type: playback.status === "playing" ? "stop" : "play", line: id });
            playback.toggle();
          }}
        />
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3.5">
          <div className="min-w-0 flex-[1_1_8em] text-ui-md lg:text-ui-lead">
            {hasPage ? (
              <Link
                to={where.phrase}
                params={{ id }}
                search={search}
                state={here}
                {...opener}
                aria-label={`${nameInList({ id, meaning }, false)} Open`}
                className={cn(
                  wordsClassName,
                  "touch-control rounded-xl transition-opacity duration-120 ease-settle active:opacity-60",
                )}
              >
                {words}
              </Link>
            ) : (
              <div className={wordsClassName}>{words}</div>
            )}
            <ClipError playback={playback} className="pb-1 text-left" />
          </div>
          {heard !== undefined && (
            <button
              type="button"
              data-practice=""
              aria-label={`Show in Thai: ${meaning}`}
              onClick={({ currentTarget }) => {
                playback.stop();
                tellShelf({ type: "stop", line: id });
                store.note(id);
                show({ id, meaning, heard }, currentTarget);
              }}
              className={cn(quietPillClassName, "lg:hidden")}
            >
              Show
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

export interface LockedLineRowProps {
  line: Pick<RowLine, "id" | "meaning">;
  /** What opens it, such as "Street food and drinks, with the Thailand Pass". */
  note: string;
  /** What the page is called, for the way back from the Paywall. */
  from: string;
  /** `false` while the app does not know whether the Learner has the Pass: then it has no lock. */
  isLocked?: boolean;
  /** The phrase that the Paywall names, when the line is not one itself, such as a reply. */
  phraseId?: string;
  /** The Word Set that a word needs the Pass for. */
  setId?: string | undefined;
}

/** A line that needs the Thailand Pass. It stands in the list in grey, without its sounds. */
export function LockedLineRow({
  line: { id, meaning },
  note,
  from,
  isLocked = true,
  phraseId = id,
  setId,
}: LockedLineRowProps) {
  const { focusReturn } = useRouteContext({ from: "__root__" });
  const opener = useOpener(focusReturn, openerIn("lines", id));
  return (
    <li data-slot="locked-line-row" data-line={id}>
      <Link
        to="/plans"
        search={setId === undefined ? { phrase: phraseId } : { set: setId }}
        state={useHere(from)}
        {...opener}
        aria-label={`${meaning} ${isLocked ? "Locked. " : ""}${note}`}
        className="flex min-h-15 items-center gap-3.5 rounded-xl py-1.5 text-muted-foreground touch-control transition-opacity duration-120 ease-settle wrap-anywhere active:opacity-60"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-ui-lead">{meaning}</span>
          <span className="text-ui-sm">{note}</span>
        </span>
        {isLocked && <LockIcon className="mr-0.5 size-4.5 shrink-0" />}
      </Link>
    </li>
  );
}

export interface ReplyRowProps {
  line: RowLine;
}

/** What somebody else may say. It plays here, and nobody needs to show it to them. */
export function ReplyRow({ line: { id, meaning, heard } }: ReplyRowProps) {
  const { audio } = useRouteContext({ from: "__root__" });
  const playback = useClipPlayback({ audio, url: heard?.clip?.url });
  const saidAt = useSaidSyllable({
    playback,
    line: heard ?? silence,
    isOn: heard !== undefined,
  });
  const ids = { english: useId(), sounds: useId() };
  return (
    <li data-slot="reply-row" data-line={id}>
      <div
        role="group"
        aria-labelledby={ids.english}
        className="flex min-h-15 items-center gap-3.5 py-1.5 wrap-anywhere"
      >
        <PlayKey
          playback={playback}
          meaning={meaning}
          hasNoClip={heard?.clip === undefined}
          describedBy={ids.sounds}
          onPlay={playback.toggle}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-px">
          <span id={ids.english} className="text-ui-lead">
            {meaning}
          </span>
          {heard !== undefined && (
            <SoundsInRow id={ids.sounds} syllables={heard.syllables} saidAt={saidAt} isQuiet />
          )}
          <ClipError playback={playback} className="pb-1 text-left" />
        </div>
      </div>
    </li>
  );
}

export interface MissingLineRowProps {
  isWaiting: boolean;
}

/** Holds the place of a line whose words are on their way, or says that they cannot come. */
export function MissingLineRow({ isWaiting }: MissingLineRowProps) {
  return (
    <li data-slot="missing-line-row" className="flex min-h-15.5 items-center gap-3.5 py-1.5">
      <span aria-hidden="true" className="size-11 shrink-0 rounded-full bg-card opacity-60" />
      <p className="text-ui-md text-muted-foreground">
        {isWaiting ? (
          <span className="sr-only">Loading a line</span>
        ) : (
          "This line can’t be shown right now."
        )}
      </p>
    </li>
  );
}

export const quietPillClassName =
  "flex min-h-11 min-w-16 shrink-0 items-center justify-center rounded-full bg-muted px-3.5 text-ui-note font-medium touch-control transition-[scale,background-color] duration-120 ease-settle active:scale-96 active:bg-secondary motion-reduce:active:scale-100 forced-colors:border";

interface WithArrowProps {
  children: string;
}

function WithArrow({ children }: WithArrowProps) {
  const lastWord = children.lastIndexOf(" ") + 1;
  return (
    <>
      {children.slice(0, lastWord)}
      <span className="inline-block max-w-full">
        {children.slice(lastWord)}
        <Chevron
          direction="forward"
          className="ml-1 inline-block size-4.5 align-[-0.2em] opacity-75"
        />
      </span>
    </>
  );
}

export interface PlayKeyProps {
  playback: Pick<ClipPlayback, "status">;
  meaning: string;
  hasNoClip: boolean;
  describedBy: string;
  playKey?: string | undefined;
  isOnCard?: boolean;
  /**
   * Whether the whole row around it hears the press. The row is then `relative`, and the key keeps its size, because one
   * that shrinks would hold the press in its own circle.
   */
  isWholeRow?: boolean;
  /** Whether its line is the large one of the page. */
  isLarge?: boolean;
  /** Hears a press, and when it was. */
  onPlay: (at: number) => void;
}

export function PlayKey({
  playback: { status },
  meaning,
  hasNoClip,
  describedBy,
  playKey,
  isOnCard = false,
  isWholeRow = false,
  isLarge = false,
  onPlay,
}: PlayKeyProps) {
  const isPlaying = status === "playing";
  return (
    <button
      type="button"
      data-practice=""
      aria-label={`Play: ${meaning}`}
      aria-pressed={isPlaying}
      aria-current={isLarge ? "true" : undefined}
      aria-describedby={describedBy}
      aria-keyshortcuts={playKey}
      disabled={hasNoClip}
      onClick={({ timeStamp }) => onPlay(timeStamp)}
      className={cn(
        isOnCard ? "bg-muted hover:bg-secondary" : "bg-card hover:bg-muted",
        isWholeRow
          ? "after:absolute after:inset-0"
          : "active:scale-96 motion-reduce:active:scale-100",
        "flex size-11 shrink-0 items-center justify-center rounded-full text-card-foreground touch-control transition-[scale,background-color] duration-120 ease-settle active:bg-tab-pill disabled:opacity-40 forced-colors:border",
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="currentColor">
        {isPlaying ? (
          <rect x="7" y="7" width="10" height="10" rx="2" />
        ) : (
          <path
            d="M8 5.5v13l10.5-6.5z"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </button>
  );
}

const silence = { syllables: [] };
const inOwnPlace: PhraseSearch = {};
