import { useVoiced } from "../../components/device-marks.tsx";
import type { PhraseCard, PhraseLine, SpokenLine, VendorLine, Voice } from "@streetthai/content";
import { fitLine, largestFitting, lineSize } from "@streetthai/ui";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { asTitle } from "../../lib/as-title.ts";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { largestWords, stageWidth } from "../../stage/stage-frame.tsx";
import { keepFocus } from "../../stage/stage-keys.ts";
import type { StageWindow } from "../../stage/stage-window.ts";
import { WordRow } from "../../stage/stage-words.tsx";
import { SavedMark } from "../saved/save-button.tsx";
import type { PhraseVoices } from "./phrase-voices.tsx";

/** One of the lines of a phrase on a stage: the learner's own or a reply. */
export interface StageLine {
  readonly who: "You say" | "They may say";
  readonly meaning: string;
  readonly line: PhraseLine | VendorLine;
  readonly voice: Voice;
  /** The index of the Reply Variant, or `undefined` for the learner's line. */
  readonly reply: number | undefined;
}

/** The line that stands large, and the others as cards. */
export interface StageLines {
  readonly large: StageLine;
  readonly cards: readonly StageLine[];
}

/** Puts the chosen reply in the large place, and the learner's line in its card. */
export function stageLines(
  card: PhraseCard,
  { voice, replyVoice }: PhraseVoices,
  chosen: number | undefined,
): StageLines {
  const yours: StageLine = {
    who: "You say",
    meaning: card.meaning,
    line: card.lines[voice],
    voice,
    reply: undefined,
  };
  const replies = card.replyVariants.slice(0, 2).map(({ meaning, lines }, reply): StageLine => ({
    who: "They may say",
    meaning,
    line: lines[replyVoice],
    voice: replyVoice,
    reply,
  }));
  return {
    large: replies.find(({ reply }) => reply === chosen) ?? yours,
    cards: replies.map((line) => (line.reply === chosen ? yours : line)),
  };
}

/**
 * The one word size of both cards, set by the longer line, or `undefined` when they show their meaning
 * only: beside a large line in two rows, in a low window, or when a line does not fit.
 */
export function cardWordSize(
  { large, cards }: StageLines,
  window: StageWindow,
  firstRow: number | undefined,
): number | undefined {
  const width = stageWidth(window);
  const { rows } = fitLine({
    syllables: large.line.syllables,
    width,
    room: Number.POSITIVE_INFINITY,
    ...largestWords(window),
    firstRow,
  });
  if (rows.length > 1 || window.height < 640) return undefined;
  const isWide = window.width >= 1200;
  const inside = (isWide ? (width - 16) / 2 : width) - 44;
  const largest = window.width >= 1800 ? 30 : isWide ? 24 : 20;
  const sizes = cards.map(({ line }) => largestFitting(line.syllables, inside, largest, 15));
  return sizes.reduce(
    (least, size) =>
      least === undefined || size === undefined ? undefined : Math.min(least, size),
    largest,
  );
}

/** What a screen reader hears when another line becomes the large one. */
export function saidLine({ who, meaning }: Pick<StageLine, "who" | "meaning">): string {
  return `${who}: ${asTitle(meaning)}`;
}

/** Says that a line has Preview Audio. */
export function previewNote({ clip }: SpokenLine): string | undefined {
  return clip?.source === "preview" ? "Preview Audio" : undefined;
}

export interface LineCardProps {
  line: StageLine;
  number: number;
  /** The word size in px, or `undefined` for a low card with the meaning only. */
  word: number | undefined;
  /** Whether the phrase is saved, which only the card of the learner's own line shows. */
  isSaved?: boolean | undefined;
  onChoose: () => void;
}

/** A line of the phrase as a card, which trades places with the large one. */
export function LineCard({
  line: { who, meaning, line, reply },
  number,
  word,
  isSaved = false,
  onChoose,
}: LineCardProps) {
  const showsSaved = isSaved && reply === undefined;
  const voiced = useVoiced();
  const isStrip = word === undefined;
  return (
    <button
      type="button"
      data-trade="card"
      data-option=""
      data-practice=""
      aria-label={`${who}: ${meaning}${showsSaved ? " Saved." : ""}`}
      aria-keyshortcuts={String(number)}
      onMouseDown={keepFocus}
      onClick={onChoose}
      className={
        isStrip
          ? "flex min-h-15 flex-1 origin-top-left items-center gap-3 rounded-3xl bg-card px-5.5 py-2.5 text-left text-card-foreground transition-colors duration-120 ease-settle hover:bg-muted/70 snug:min-h-19 snug:basis-0"
          : "flex h-26.25 origin-top-left flex-col rounded-3xl bg-card px-5.5 pt-2.5 pb-1 text-left text-card-foreground transition-colors duration-120 ease-settle hover:bg-muted/70 snug:h-40.75 snug:flex-1 snug:basis-0 snug:rounded-[1.625rem] snug:pt-4 snug:pb-3.5 grand:h-45.5"
      }
    >
      <span
        className={
          isStrip
            ? "flex flex-1 items-baseline gap-3 snug:flex-col snug:gap-px"
            : "flex min-h-6.5 w-full items-center gap-3 snug:min-h-6 snug:justify-between"
        }
      >
        <span className="flex shrink-0 items-center gap-2 text-ui-sm whitespace-nowrap text-muted-foreground grand:text-ui-md">
          {who}
          {showsSaved && (
            <span className="flex items-center gap-1 text-foreground">
              <SavedMark />
              Saved
            </span>
          )}
        </span>
        <span
          className={
            isStrip
              ? "text-ui-lead font-medium grand:text-[1.25rem]"
              : "flex-1 text-ui-md font-medium snug:hidden"
          }
        >
          {meaning}
        </span>
        {!isStrip && <KeyHint>{String(number)}</KeyHint>}
      </span>
      {isStrip ? (
        <KeyHint>{String(number)}</KeyHint>
      ) : (
        <>
          <span className="mt-0.5 mb-1.5 hidden min-h-6 text-ui-lead font-medium snug:block grand:text-[1.25rem]">
            {meaning}
          </span>
          <span
            {...(reply === undefined ? voiced : { "data-speaker": "local" })}
            aria-hidden="true"
            className="block"
          >
            <WordRow syllables={line.syllables} size={lineSize(word)} />
          </span>
        </>
      )}
    </button>
  );
}

/** Lets a card and the large line trade places: each flies in from where the other stood. */
export function useTrade(stage: RefObject<HTMLElement | null>): (index: number) => void {
  const from = useRef<TradeStart | undefined>(undefined);

  useLayoutEffect(() => {
    const start = from.current;
    from.current = undefined;
    if (start === undefined) return;
    const { large, card } = tradingParts(stage.current, start.index);
    flyFrom(large, start.card, start.shown);
    flyFrom(card, start.large, start.shown);
  });

  return (index) => {
    const { large, card } = tradingParts(stage.current, index);
    if (large === undefined || card === undefined || prefersReducedMotion()) return;
    from.current = {
      index,
      large: large.getBoundingClientRect(),
      card: card.getBoundingClientRect(),
      shown: isMoving(large) ? Number(getComputedStyle(large).opacity) : 0.4,
    };
  };
}

interface TradeStart {
  readonly index: number;
  readonly large: DOMRect;
  readonly card: DOMRect;
  /** How visible both are when they set off. A second trade goes on from the first. */
  readonly shown: number;
}

interface TradingParts {
  readonly large: Element | undefined;
  readonly card: Element | undefined;
}

function tradingParts(stage: HTMLElement | null, index: number): TradingParts {
  return {
    large: stage?.querySelector('[data-trade="large"]') ?? undefined,
    card: stage?.querySelectorAll('[data-trade="card"]')[index],
  };
}

function isMoving(element: Element): boolean {
  return element.getAnimations().length > 0;
}

function flyFrom(element: Element | undefined, start: DOMRect, shown: number): void {
  if (element === undefined) return;
  for (const flight of element.getAnimations()) flight.cancel();
  const { left, top, width } = element.getBoundingClientRect();
  const scale = Math.min(1.5, start.width / width);
  element.animate(
    {
      transform: [
        `translate(${start.left - left}px, ${start.top - top}px) scale(${scale})`,
        "none",
      ],
      opacity: [shown, 1],
    },
    { duration: 250, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
  );
}
