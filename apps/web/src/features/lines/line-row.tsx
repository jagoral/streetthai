import { Link, useRouteContext } from "@tanstack/react-router";
import { useId } from "react";
import { useClipPlayback, type ClipPlayback } from "../../audio/use-clip-playback.ts";
import { Chevron } from "../../components/chevron.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { useHere } from "../../lib/came-from.tsx";
import { openerIn, useOpener } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { listSearch, type PhraseListName } from "../saved/list-search.ts";
import { PhraseWarning } from "../phrases/phrase-warning.tsx";
import { nameInList } from "../phrases/phrase-warnings.ts";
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
  /** The list in which a swipe on that page stays, when it is not the Topic of the line. */
  list?: PhraseListName | undefined;
  /** Whether its clip loads only when somebody plays it, in a long list. */
  isFarDown?: boolean;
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
  list,
  isFarDown = false,
  heardInTurn,
  motion,
}: LineRowProps) {
  const { audio, focusReturn } = useRouteContext({ from: "__root__" });
  const store = useLearnerLinesStore();
  const show = useShow();
  const own = useClipPlayback({ audio, url: heard?.clip?.url, preload: !isFarDown });
  const playback = heardInTurn ?? own;
  const saidAt = useSaidSyllable({
    playback,
    line: heard ?? silence,
    isOn: heard !== undefined,
    motion,
  });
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
          isSilent={heard?.clip === undefined}
          describedBy={ids.sounds}
          onPlay={() => {
            store.note(id);
            playback.toggle();
          }}
        />
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3.5">
          <div className="min-w-0 flex-[1_1_8em] text-ui-md lg:text-ui-lead">
            {hasPage ? (
              <Link
                to="/phrases/$id"
                params={{ id }}
                search={listSearch(list)}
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
              aria-label={`Show in Thai: ${meaning}`}
              onClick={({ currentTarget }) => {
                playback.stop();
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
  /** Whether the app knows that it is locked. Without that it has no lock. */
  isLocked?: boolean;
  /** The Word Set that a word needs the Pass for. */
  setId?: string | undefined;
}

/** A line that needs the Thailand Pass. It stands in the list in grey, without its sounds. */
export function LockedLineRow({
  line: { id, meaning },
  note,
  from,
  isLocked = true,
  setId,
}: LockedLineRowProps) {
  const { focusReturn } = useRouteContext({ from: "__root__" });
  const opener = useOpener(focusReturn, openerIn("lines", id));
  return (
    <li data-slot="locked-line-row" data-line={id}>
      <Link
        to="/plans"
        search={setId === undefined ? { phrase: id } : { set: setId }}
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

export interface AnswerRowProps {
  line: RowLine;
}

/** What somebody else may say. It plays here, and nobody needs to show it to them. */
export function AnswerRow({ line: { id, meaning, heard } }: AnswerRowProps) {
  const { audio } = useRouteContext({ from: "__root__" });
  const playback = useClipPlayback({ audio, url: heard?.clip?.url });
  const saidAt = useSaidSyllable({
    playback,
    line: heard ?? silence,
    isOn: heard !== undefined,
  });
  const ids = { english: useId(), sounds: useId() };
  return (
    <li data-slot="answer-row" data-line={id}>
      <div
        role="group"
        aria-labelledby={ids.english}
        className="flex min-h-15 items-center gap-3.5 py-1.5 wrap-anywhere"
      >
        <PlayKey
          playback={playback}
          meaning={meaning}
          isSilent={heard?.clip === undefined}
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
  /** Whether it may still come. */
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

/** A quiet button beside a line, such as "Show". */
export const quietPillClassName =
  "flex min-h-11 min-w-16 shrink-0 items-center justify-center rounded-full bg-muted px-3.5 text-ui-note font-medium touch-control transition-[scale,background-color] duration-120 ease-settle active:scale-96 active:bg-secondary motion-reduce:active:scale-100 forced-colors:border";

interface WithArrowProps {
  children: string;
}

/** A sentence and the small arrow behind it, which never stands alone on a row. */
function WithArrow({ children }: WithArrowProps) {
  const lastWord = children.lastIndexOf(" ") + 1;
  return (
    <>
      {children.slice(0, lastWord)}
      <span className="whitespace-nowrap">
        {children.slice(lastWord)}
        <Chevron
          direction="forward"
          className="ml-1 inline-block size-4.5 align-[-0.2em] opacity-75"
        />
      </span>
    </>
  );
}

interface PlayKeyProps {
  playback: Pick<ClipPlayback, "status">;
  meaning: string;
  /** Whether there is no recording here. */
  isSilent: boolean;
  describedBy: string;
  onPlay: () => void;
}

function PlayKey({ playback: { status }, meaning, isSilent, describedBy, onPlay }: PlayKeyProps) {
  const isPlaying = status === "playing";
  return (
    <button
      type="button"
      data-practice=""
      aria-label={`Play: ${meaning}`}
      aria-pressed={isPlaying}
      aria-describedby={describedBy}
      disabled={isSilent}
      onClick={onPlay}
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-card-foreground touch-control transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-96 active:bg-tab-pill disabled:opacity-40 motion-reduce:active:scale-100 forced-colors:border"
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
