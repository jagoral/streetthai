import type { Voice, WholeWordSet } from "@streetthai/content";
import { getRouteApi, Link, useLocation } from "@tanstack/react-router";
import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { Chevron } from "../../components/chevron.tsx";
import { toneText } from "../../components/tone-syllables.tsx";
import { openerIn, useOpener, type FocusReturn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import type { RowCard } from "../phrases/phrase-row.tsx";
import { listSearch, originSearch, type SetOrigin } from "../saved/list-search.ts";
import { SoundsLink, soundsTitle } from "../sounds/sounds-link.tsx";
import { GLIDE_MS } from "./glide-scroll.ts";
import { showOpenRow, useSteadyRows } from "./moving/steady-rows.ts";
import type { SetPictures } from "./moving/moving-pictures.ts";
import { useSetPictures } from "./moving/use-set-pictures.ts";
import { WordStage } from "./moving/word-stage.tsx";
import { leadsInCircle } from "./phrase-words.ts";
import {
  closingTitle,
  hasLanes,
  explainsStrokes,
  glossesLines,
  groupsOf,
  startsOpen,
  hasVerbUses,
  isToneTwin,
  keepWordWhole,
  isInsideThai,
  letterParts,
  noteParts,
  rowsInTwoColumns,
  wordsOf,
  type WordGroup,
} from "./set-words.ts";
import { FADE_MS, type PlayAllHere } from "./use-play-all.ts";
import type { SetWords } from "./use-set-words.ts";
import { useVerbUses } from "./verb-uses.tsx";
import { WordRow } from "./word-row.tsx";

export interface SetProps {
  set: WholeWordSet;
}

/** The way to the Sound Spelling intro. It names the letters of this set that a beginner cannot guess. */
export function LettersLink({ set }: SetProps) {
  const letters = letterParts(set.specialLetters);
  return (
    <SoundsLink
      name={openerIn(wordsOf(set.id), "sounds")}
      toVowels={letters.length > 0}
      label={
        letters.length === 0
          ? soundsTitle
          : `How to read ${letters.map(({ before, letter }) => before + letter).join("")}, how to read the sounds`
      }
      className="-mt-1.5 -ml-3 flex min-h-11 items-center gap-1 rounded-full py-3 pr-2 pl-3 text-[15px] leading-5 font-medium touch-control lg:text-[0.9375rem] active:bg-muted grand:text-ui-lead"
    >
      {letters.length === 0 ? (
        <>
          <span>{soundsTitle}</span>
          <Chevron direction="forward" className="size-4 shrink-0 text-muted-foreground" />
        </>
      ) : (
        <span>
          How to read{" "}
          <span className="whitespace-nowrap">
            {letters.map(({ letter, before }) => (
              <span key={letter}>
                {before}
                <span className="font-sound font-semibold">{letter}</span>
              </span>
            ))}
            <Chevron
              direction="forward"
              className="ml-1 inline size-4 align-[-0.1875rem] text-muted-foreground"
            />
          </span>
        </span>
      )}
    </SoundsLink>
  );
}

export interface HintProps extends SetProps {
  /** Takes the focus from "Try again", which goes when it is pressed. */
  line: RefObject<HTMLParagraphElement | null>;
  state: SetWords["state"];
  hasSound: boolean;
  className?: string;
}

/** What to do with the words. */
export function Hint({ set, line, state, hasSound, className }: HintProps) {
  return (
    <p
      ref={line}
      role="status"
      tabIndex={-1}
      className={cn("text-ui-lead text-balance", className)}
    >
      {state === "loading" ? (
        "Loading the Thai words."
      ) : state === "failed" ? (
        <>
          The Thai words did not load. <br />
          Check your connection and try again.
        </>
      ) : hasSound ? (
        <>
          <span className="pointer-fine:hidden">Tap</span>
          <span className="hidden pointer-fine:inline">Click</span> a word to hear it
          {hasVerbUses(set.id) && " and to see how it is used"}.
        </>
      ) : (
        "The sound for these words is not ready yet. You can read them now."
      )}
    </p>
  );
}

/** What the lines and colours of the words mean, or the note of the set. */
export function SetNote({ set }: SetProps) {
  const note =
    set.note === undefined
      ? strokesNote
      : explainsStrokes(set.id)
        ? `${strokesNote} ${set.note}`
        : set.note;
  return (
    <p className="text-[14px] leading-5.5 text-pretty text-muted-foreground lg:text-[0.875rem] grand:text-ui-md">
      {noteParts(note).map(({ text, tone }, index, parts) =>
        tone === undefined ? (
          isInsideThai(parts, index) ? (
            "\u00a0"
          ) : (
            keepWordWhole(text)
          )
        ) : (
          <span key={index} className={cn("font-sound font-semibold", toneText[tone])}>
            {text}
          </span>
        ),
      )}
    </p>
  );
}

export interface SaidLineProps {
  playAll: Pick<PlayAllHere, "said">;
}

/** The English word that a screen reader says before its Thai. It is there before the word comes. */
export function SaidLine({ playAll: { said } }: SaidLineProps) {
  return (
    <span aria-live="polite" data-slot="said" className="sr-only">
      {said}
    </span>
  );
}

export interface WordRowsProps extends SetProps {
  cards: readonly RowCard[];
  pictures: SetPictures | undefined;
  playAll: PlayAllHere;
  isLate: boolean;
  audio: AudioPlayer;
  voice: Voice;
  motion: RideMotion | undefined;
  /** Hears what Play all hears, on a screen that does more then. */
  onHeard?: () => void;
  /** Whether the fill goes to its row at once, as after a key. */
  isStill?: boolean;
  /** Whether the words stand in two columns that read down and then across. */
  hasTwoColumns?: boolean;
  className: string;
  style?: CSSProperties;
}

/** The words of a set, which play one at a time. */
export function WordRows({
  set,
  cards,
  pictures,
  playAll,
  onHeard = playAll.onHeard,
  isStill = false,
  hasTwoColumns = false,
  className,
  style,
  ...row
}: WordRowsProps) {
  const { content, movingPictures, openWords } = root.useRouteContext();
  const entry = useLocation({ select: ({ state }) => state.key });
  const uses = useVerbUses(content, set);
  const [last, setLast] = useState<string | undefined>(() =>
    startsOpen(set.id) ? (openWords.of(entry) ?? { word: set.words[0]?.id }).word : undefined,
  );
  useEffect(() => openWords.leave(entry, { word: last }), [entry, last, openWords]);
  const [isTapped, setIsTapped] = useState(!startsOpen(set.id));
  const { state, tapRow, onBroken } = playAll;
  const { turn, failed } = state;
  const at = state.isOnStage ? undefined : state.at;
  if (state.at !== undefined && last !== undefined) setLast(undefined);
  const isWhole = pictures !== undefined || !movingPictures.has(set.id);
  const usesOf = (id: string) => (isWhole ? uses?.get(id) : undefined);
  const opensUp = (id: string) =>
    pictures?.drawings[id] !== undefined || (usesOf(id)?.length ?? 0) > 0;
  const open = last !== undefined && at === undefined && opensUp(last) ? last : undefined;
  const waitsForLines = startsOpen(set.id) && uses === undefined;
  const list = useRef<HTMLDivElement>(null);
  const headings = useId();
  useSteadyRows(list, open, last, isTapped);
  const isBack = !isTapped && open !== undefined && open !== set.words[0]?.id;
  useLayoutEffect(() => {
    const opened = list.current?.querySelector('[data-slot="word-row"]:has([data-open])');
    if (!isBack || !opened) return;
    showOpenRow(opened);
    const frame = requestAnimationFrame(() => showOpenRow(opened));
    return () => cancelAnimationFrame(frame);
  }, [isBack]);
  const close = useCallback(() => {
    setIsTapped(true);
    setLast(undefined);
    list.current?.querySelector<HTMLElement>("[data-open]")?.focus({ preventScroll: true });
  }, []);
  useCloseKey(open !== undefined && isTapped, close);
  const tap = useCallback(
    (index: number, id: string, isPointer: boolean) => {
      const isDealtWith = tapRow(index, isPointer);
      setIsTapped(true);
      if (!isDealtWith) setLast(id);
      return isDealtWith;
    },
    [tapRow],
  );
  const lanes = hasLanes(cards);
  const twins = useMemo(() => cards.filter(({ id }) => isToneTwin(id)), [cards]);
  const placed = cards.map((card, index) => ({ card, index }));
  const isSplit = hasTwoColumns && (movingPictures.has(set.id) || hasVerbUses(set.id));
  const columns = columnsOf(groupsOf(set), isSplit ? rowsInTwoColumns(set) : placed.length);
  return (
    <>
      {pictures !== undefined && (
        <>
          <style href={`moving-${set.id}`} precedence="moving">
            {pictures.styles}
          </style>
          <WordStage
            title={set.title}
            cards={cards}
            pictures={pictures}
            playAll={playAll}
            voice={row.voice}
            audio={row.audio}
            motion={row.motion}
          />
        </>
      )}
      <div
        ref={list}
        data-ride-still={at === undefined ? undefined : ""}
        data-slides={at?.slides === true ? "" : undefined}
        data-still={isStill ? "" : undefined}
        className={cn(
          "word-rows",
          className,
          isSplit && "grid-flow-row items-start",
          waitsForLines && "invisible",
        )}
        style={{ ...fillTimes, ...(isSplit ? {} : style) }}
      >
        {columns.map((column) => (
          <div key={column[0]?.from} className={isSplit ? "min-w-0" : "contents"}>
            {column.map(({ title, from, to }) => (
              <Fragment key={from}>
                {title !== undefined && (
                  <h2 id={`${headings}-${from}`} data-slot="word-group" className={groupTitle}>
                    {title}
                  </h2>
                )}
                <ul
                  aria-label={title === undefined ? set.title : undefined}
                  aria-labelledby={title === undefined ? undefined : `${headings}-${from}`}
                  className={isSplit ? undefined : "contents"}
                >
                  {placed.slice(from, to).map(({ card, index }) => (
                    <WordRow
                      key={card.id}
                      card={card}
                      index={index}
                      isLast={at === undefined ? card.id === last : index === at.index}
                      onTap={tap}
                      step={index === at?.index ? at.step : undefined}
                      turn={index === at?.index ? turn : 0}
                      isPassedOver={failed.includes(card.id)}
                      onHeard={onHeard}
                      onBroken={onBroken}
                      lanes={lanes}
                      drawing={pictures?.drawings[card.id]}
                      uses={usesOf(card.id)}
                      hasMeanings={glossesLines(set.id)}
                      twins={twins.some(({ id }) => id === card.id) ? twins : undefined}
                      openingMotion={pictures?.motion}
                      onClose={close}
                      {...row}
                    />
                  ))}
                </ul>
              </Fragment>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

/** The groups of two columns, or of one. A group that goes over the end of the first column is parted there. */
function columnsOf(groups: readonly WordGroup[], end: number): readonly (readonly WordGroup[])[] {
  const first = groups.filter(({ from }) => from < end);
  const second = groups.filter(({ to }) => to > end);
  return [
    first.map((group) => ({ ...group, to: Math.min(group.to, end) })),
    second.map((group) => ({ ...group, from: Math.max(group.from, end) })),
  ].filter((column) => column.length > 0);
}

const groupTitle = "px-4 pt-5 pb-1 text-ui-sm font-medium text-muted-foreground first:pt-1";

/** The pictures of a set, once they are here. */
export function useWordPictures({ set }: SetProps): SetPictures | undefined {
  return useSetPictures(root.useRouteContext().movingPictures, set.id);
}

/** Escape closes the open word first. Only the next one leaves the page. */
function useCloseKey(isOpen: boolean, close: () => void): void {
  useEffect(() => {
    if (!isOpen) return;
    const press = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.querySelector(blocksKeys) !== null) return;
      event.preventDefault();
      event.stopPropagation();
      close();
    };
    window.addEventListener("keydown", press, { capture: true });
    return () => window.removeEventListener("keydown", press, { capture: true });
  }, [close, isOpen]);
}

/** Where Escape belongs to something else. */
const blocksKeys = '[role="dialog"], input:focus, textarea:focus';

const strokesNote = "Each line and colour shows how your voice moves.";

const root = getRouteApi("__root__");

const fillTimes: FillTimes = { "--fill-slide": `${GLIDE_MS}ms`, "--fill-fade": `${FADE_MS}ms` };

type FillTimes = CSSProperties & Readonly<Record<`--fill-${string}`, string>>;

export interface ClosingRowProps extends SetProps {
  from: SetOrigin | undefined;
  focusReturn: FocusReturn;
  className: string;
}

/**
 * The phrase that uses a word of the set. It is not there for a Learner who came from that phrase,
 * and not where each word shows its own lines.
 */
export function ClosingRow({ set, from, focusReturn, className }: ClosingRowProps) {
  const opener = useOpener(focusReturn, openerIn(wordsOf(set.id), "phrase"));
  if (hasVerbUses(set.id) || leadsInCircle(set, from)) return null;
  return (
    <Link
      to="/phrases/$id"
      params={{ id: set.phrase.id }}
      search={listSearch(undefined, { id: set.id, ...originSearch(from) })}
      {...opener}
      data-slot="closing-row"
      className={cn(
        "flex min-h-18.5 items-center gap-3 rounded-3xl bg-card py-3.5 pr-2 pl-4 text-card-foreground transition-colors duration-120 ease-settle wrap-anywhere touch-control active:bg-muted",
        className,
      )}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-ui-lead font-medium text-balance">{closingTitle(set)}</span>{" "}
        <span className="text-ui-sm text-muted-foreground">“{set.phrase.meaning}”</span>
      </span>
      <span className="flex w-9 shrink-0 items-center justify-center text-muted-foreground">
        <Chevron direction="forward" className="size-5.5" />
      </span>
    </Link>
  );
}
