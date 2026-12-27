import type { Voice } from "@streetthai/content";
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { TextRuler } from "../../components/text-ruler.tsx";
import { useStageWindow } from "../../stage/stage-window.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import { SavedMark } from "../saved/save-button.tsx";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import { GoodToKnowRow, type NotedPhrase } from "./good-to-know.tsx";
import {
  LineRowParts,
  lineRowClassName,
  lineRowInGridClassName,
  lineRowsClassName,
} from "./line-row.tsx";
import type { CardMeanings } from "./card-fit.ts";
import { useWordMeanings } from "./word-meanings.ts";
import { warningOf } from "./phrase-warnings.ts";
import type { PhraseVoices } from "./phrase-voices.tsx";
import { useCardFit } from "./use-card-fit.ts";
import { useLineChange } from "./use-line-change.ts";

export interface CardBodyProps {
  card: NotedPhrase;
  voices: Pick<PhraseVoices, "voice" | "replyVoice">;
  /** The place of the large Reply Variant, or `undefined` for the learner's own line. */
  reply?: number | undefined;
  isPlaying?: boolean;
  /** Whether the phrase is saved, which the row of the learner's own line shows. */
  isSaved?: boolean | undefined;
  /** The ball of the large line. Without it the strokes have no ring. */
  ride?: BallRide | undefined;
  /** Hears a tap on a line, and when it was. */
  onChoose?: (reply: number | undefined, at: number) => void;
  /** What stands under the title while the learner's own line is large, such as a fuller way to say it. */
  also?: ReactNode;
  /**
   * What stands under the replies, such as what ends with this phrase. A low screen leaves it out while a reply
   * is large, so that the reply needs no scrolling. On a short screen it stands above them,
   * so that the player never hides it. On a page of steps the last step has it, and is taller, so there it
   * stands above them on a low screen too.
   */
  foot?: ReactNode;
  /** What stands at the end of the line over the title. */
  aside?: ReactNode;
  /** What the Learner can say to the large reply, as a row under its strokes. The note of the phrase waits then. */
  answer?: ReactNode;
  /**
   * What a page of steps shows in the place of the title and the strokes of the learner's own line. It keeps
   * its size while a reply is large, but nobody sees it then.
   */
  steps?: StepsInCard | undefined;
  /** Whether the meaning of each word stands under the large line. */
  showsMeanings?: boolean;
}

export interface StepsInCard {
  readonly content: ReactNode;
  /** The step that the replies belong to, and whether it is open. */
  readonly last: number;
  readonly isLast: boolean;
}

/**
 * The large line of a Phrase Card and the way to the others. The learner's own line has its place at the top,
 * as the title or, while a reply is large, as a row that leads back to it. What they may say back stands at the bottom, always in
 * the same order. A tap on a row makes its line large and plays it, and the row stays where it is. In a
 * reaction, which has no replies, its Cue stands there. A few phrases have a note under the replies.
 */
export function CardBody({
  card,
  voices,
  reply,
  isPlaying = false,
  isSaved = false,
  ride,
  onChoose,
  also,
  aside,
  answer,
  foot,
  steps,
  showsMeanings = false,
}: CardBodyProps) {
  const body = useRef<HTMLDivElement>(null);
  const isBeingTapped = useRef(false);
  const wasTapped = useRef(false);
  const large = reply === undefined ? undefined : card.replyVariants[reply];
  const own = card.lines[voices.voice];
  const line = large?.lines[voices.replyVoice] ?? own;
  const texts = useWordMeanings(showsMeanings ? line : undefined);
  const [widths, setWidths] = useState<readonly number[]>([]);
  const { scale } = useStageWindow();
  const under = useMemo(
    () => texts && { ...widthsOf(texts, widths), gap: meaningGap, height: meaningHeight * scale },
    [scale, texts, widths],
  );
  const measured = useMemo(() => texts && [...texts, ...texts.flatMap(halvesOf)], [texts]);
  const hasAnswer = large !== undefined && answer !== undefined;
  const fit = useCardFit(body, line, under, hasAnswer ? answerSlack : 0);
  const leave = useLineChange(body, reply);
  const warning = warningOf(card);
  const isInSteps = steps !== undefined && large === undefined;

  useLayoutEffect(() => {
    if (isBeingTapped.current && reply === undefined) {
      body.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    }
    isBeingTapped.current = false;
  }, [reply]);

  useLayoutEffect(() => {
    if (!wasTapped.current || fit.fits || isInSteps || body.current === null) return;
    showLine(body.current);
  }, [fit, reply, isInSteps]);

  const choose = (next: number | undefined, at: number) => {
    if (next !== reply) {
      leave(next);
      isBeingTapped.current = true;
      wasTapped.current = true;
    }
    onChoose?.(next, at);
  };

  return (
    <div
      ref={body}
      data-heading={fit.title}
      className="group/card @container relative flex flex-1 flex-col px-6"
    >
      {large !== undefined && (
        <button
          type="button"
          data-slot="own-row"
          data-practice=""
          aria-label={[
            `Back to ${asSentence(card.meaning)}`,
            isSaved && "Saved.",
            own.clip && "Plays it.",
          ]
            .filter(Boolean)
            .join(" ")}
          onClick={({ timeStamp }) => choose(undefined, timeStamp)}
          className={cn(lineRowClassName, "mt-1")}
        >
          <LineRowParts
            lead={<Chevron direction="back" className="size-4.5 text-foreground" />}
            label="Back to"
            sentence={asTitle(card.meaning)}
            sign={isSaved ? <SavedMark /> : undefined}
          />
        </button>
      )}
      {steps !== undefined && (
        <div
          data-slot="card-own"
          inert={!isInSteps}
          className={cn(
            "flex flex-1 flex-col",
            !isInSteps && "invisible absolute inset-x-6 inset-y-0",
          )}
        >
          {steps.content}
        </div>
      )}
      {!isInSteps && (
        <>
          <div
            data-slot="card-head"
            className={cn(
              "relative flex flex-col gap-1 pt-3",
              large !== undefined && "group-data-[heading=small]/card:pt-1",
              hasAnswer && "[@media(max-height:659px)]:-mt-2",
            )}
          >
            <p className="flex flex-wrap items-baseline gap-x-3.5 text-ui-sm text-muted-foreground">
              <span className="text-ui-md font-medium text-foreground">
                {large === undefined ? "You say" : "They may say"}
              </span>{" "}
              {line.clip?.source === "preview" && <span>AI voice</span>}
            </p>
            <h1
              tabIndex={-1}
              className="text-ui-xl text-balance outline-none group-data-[heading=small]/card:text-ui-lg"
            >
              {asTitle((large ?? card).meaning)}
            </h1>
            {large === undefined && aside}
          </div>
          {large === undefined && also}
          {large === undefined && warning !== undefined && (
            <p className={cn("mt-1", lineRowClassName, "active:bg-transparent")}>
              <LineRowParts label="When" sentence={warning} />
            </p>
          )}
          <div
            data-slot="card-strokes"
            className={cn(
              "flex flex-col py-3.5 group-data-[heading=small]/card:py-2",
              hasAnswer ? "flex-auto justify-end" : "flex-1 justify-center",
            )}
          >
            {measured !== undefined && (
              <TextRuler texts={measured} className={meaningType} onWidths={setWidths} />
            )}
            <ToneSyllables
              key={reply ?? "own"}
              meanings={
                texts &&
                fit.meant &&
                fit.places && {
                  texts,
                  places: fit.places,
                  rows: fit.meant,
                  className: meaningType,
                }
              }
              syllables={line.syllables}
              fitted={fit}
              ride={line.clip === undefined ? undefined : ride}
              tune={large === undefined ? `phrases/${card.id}` : undefined}
            />
          </div>
          {hasAnswer && (
            <div data-slot="card-answer" className="flex flex-auto flex-col">
              {answer}
            </div>
          )}
        </>
      )}
      <ReplyRows
        card={card}
        voice={voices.replyVoice}
        reply={reply}
        isPlaying={isPlaying}
        onChoose={choose}
        steps={steps}
        hasAnswer={answer !== undefined}
        isAfterFoot={isInSteps && fit.isTall}
      />
      {card.cue !== undefined && (
        <div className={cn(lineRowsClassName, afterFootClassName)}>
          <p className={cn(lineRowInGridClassName, "active:bg-transparent")}>
            <LineRowParts label="When" sentence={card.cue} />
          </p>
        </div>
      )}
      {foot !== undefined && (
        <div
          data-slot="card-foot"
          data-arrives={steps?.last}
          className={cn(
            "pt-5 text-center group-data-[heading=small]/card:pt-1 empty:hidden short:pt-1 short:pb-3",
            large !== undefined && "compact:hidden",
            steps !== undefined && "brief:pt-1 brief:pb-3",
            steps !== undefined &&
              !steps.isLast &&
              "pointer-events-none invisible absolute inset-x-6 bottom-0",
          )}
        >
          {foot}
        </div>
      )}
      {(isInSteps ? fit.isTall : !fit.fits) && (
        <div
          aria-hidden="true"
          data-slot="scroll-fade"
          className={cn(
            "pointer-events-none sticky order-2 -mx-6 -mt-6 h-11 shrink-0 bg-linear-to-b from-transparent to-background",
            steps !== undefined && "brief:mt-0 brief:h-4",
          )}
          style={{ bottom: fit.playerHeight }}
        />
      )}
    </div>
  );
}

/** On a very short phone it leaves its room to the sentence about ká, which stands there once. */
const besideNoteClassName = "short:group-has-data-[slot=high-polite-note]/card:hidden";

interface ReplyRowsProps {
  card: NotedPhrase;
  /** Says the replies. */
  voice: Voice;
  /** The place of the large one, if any. */
  reply?: number | undefined;
  isPlaying: boolean;
  onChoose: (reply: number, at: number) => void;
  steps?: Pick<StepsInCard, "last" | "isLast"> | undefined;
  /** Whether the strokes have a row with what the Learner can say. */
  hasAnswer: boolean;
  /** Whether they stand under the foot, because the page of steps is taller than the screen. */
  isAfterFoot: boolean;
}

/**
 * What they may say back, one row for each Reply Variant, and the note of the phrase. The row of the large
 * one is filled. A page of steps has no note.
 */
function ReplyRows({
  card,
  voice,
  reply,
  isPlaying,
  onChoose,
  steps,
  hasAnswer,
  isAfterFoot,
}: ReplyRowsProps) {
  const note = steps === undefined && !hasAnswer ? card.goodToKnow : undefined;
  if (card.replyVariants.length === 0 && note === undefined) return null;
  const isAway = steps !== undefined && !steps.isLast;
  return (
    <div
      data-slot="card-replies"
      data-arrives={steps?.last}
      inert={isAway}
      className={cn(
        lineRowsClassName,
        afterFootClassName,
        isAfterFoot && "order-1",
        isAway && "pointer-events-none invisible absolute inset-x-6 bottom-0",
      )}
    >
      {card.replyVariants.length > 0 && (
        <div
          role="group"
          aria-label="What they may say back"
          className="col-span-full grid grid-cols-subgrid gap-y-1"
        >
          {card.replyVariants.map(({ meaning, lines }, index) => {
            const isLarge = index === reply;
            const label = index === 0 ? "They may say" : "or";
            const act = isLarge && isPlaying ? "Stop" : "Play";
            const hasClip = lines[voice].clip !== undefined;
            return (
              <button
                key={index}
                type="button"
                data-practice=""
                aria-label={spoken(label, meaning, hasClip && act)}
                aria-current={isLarge ? "true" : undefined}
                onClick={({ timeStamp }) => onChoose(index, timeStamp)}
                className={cn(lineRowInGridClassName, isLarge && "bg-tab-pill")}
              >
                <LineRowParts
                  label={label}
                  sentence={asTitle(meaning)}
                  isLarge={isLarge}
                  sign={hasClip && !isLarge && <PlayGlyph sounds={false} className="size-5" />}
                />
              </button>
            );
          })}
        </div>
      )}
      {note !== undefined && (
        <GoodToKnowRow
          note={note}
          className={reply === undefined ? besideNoteClassName : "compact:hidden"}
        />
      )}
    </div>
  );
}

/** What a screen reader says for a row: who says it, what it means, and what a tap does. */
function spoken(who: string, meaning: string, act: string | false | undefined): string {
  return `${who}: ${asSentence(meaning)}${act ? ` ${act}` : ""}`;
}

function asSentence(meaning: string): string {
  return /[.!?]$/.test(meaning) ? meaning : `${meaning}.`;
}

/** Scrolls a card that is taller than the screen towards the filled row, but never past the title of the line. */
function showLine(body: HTMLElement): void {
  const main = body.closest("main");
  if (main === null) return;
  const title = body.querySelector('[data-slot="card-head"]')?.getBoundingClientRect();
  const player = main.querySelector('[data-slot="screen-footer"]')?.getBoundingClientRect();
  if (title === undefined || player === undefined) return;
  const row = body.querySelector('[aria-current="true"]')?.getBoundingClientRect();
  const toRow = row === undefined ? Number.NEGATIVE_INFINITY : row.bottom + rowSpace - player.top;
  const statusBar = Number.parseFloat(getComputedStyle(main).paddingTop);
  const by = Math.min(title.top - statusBar, toRow);
  window.scrollTo({ top: Math.max(0, window.scrollY + by), behavior: "instant" });
}

/** How wide each meaning is on one row and in two, from the widths of the texts and then of their halves. */
function widthsOf(
  texts: readonly string[],
  measured: readonly number[],
): Pick<CardMeanings, "widths" | "broken"> {
  let next = texts.length;
  return {
    widths: measured.slice(0, texts.length),
    broken: texts.map((text) => {
      const halves = halvesOf(text).length;
      next += halves;
      return halves === 0
        ? undefined
        : Math.ceil(Math.max(...measured.slice(next - halves, next))) + 1;
    }),
  };
}

/** A meaning of several words in two parts that are as even as they can be, or none for a single word. */
function halvesOf(text: string): readonly string[] {
  const words = text.split(" ");
  const cuts = words
    .slice(1)
    .map((_word, index) => [words.slice(0, index + 1).join(" "), words.slice(index + 1).join(" ")]);
  return cuts.toSorted((one, other) => longest(one) - longest(other))[0] ?? [];
}

function longest(parts: readonly string[]): number {
  return Math.max(...parts.map(({ length }) => length));
}

/** Rows that stand under the foot of the card on a short screen. */
const afterFootClassName = "short:order-1";

const meaningType = "text-[0.9375rem] leading-5 short:text-ui-sm";
/** In px. */
const meaningGap = 14;
/** In px, at the usual text size. */
const meaningHeight = 20;

/** In px. On a low screen the page scrolls so much rather than bring the answer close to the replies. */
const answerSlack = 32;

/** In px, so that the fade over the player leaves the row alone. */
const rowSpace = 44;
