import type { PhraseCard } from "@streetthai/content";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import type { BallRide } from "../../ride/use-ball-ride.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import {
  LineRowParts,
  lineRowClassName,
  lineRowInGridClassName,
  lineRowsClassName,
} from "./line-row.tsx";
import type { PhraseVoices } from "./phrase-voices.tsx";
import { useCardFit } from "./use-card-fit.ts";
import { useLineChange } from "./use-line-change.ts";

export interface CardBodyProps {
  card: PhraseCard;
  voices: Pick<PhraseVoices, "voice" | "replyVoice">;
  /** The place of the large Reply Variant, or `undefined` for the learner's own line. */
  reply?: number | undefined;
  isPlaying?: boolean;
  /** The ball of the large line. Without it the strokes have no ring. */
  ride?: BallRide | undefined;
  /** Hears a tap on a line, and when it was. */
  onChoose?: (reply: number | undefined, at: number) => void;
  /** What stands under the title while the learner's own line is large, such as a fuller way to say it. */
  also?: ReactNode;
}

/**
 * The large line of a Phrase Card and the way to the others. The learner's own line has its place at the top,
 * as the title or, while a reply is large, as a row. What they may say back stands at the bottom, always in
 * the same order. A tap on a row makes its line large and plays it, and the row stays where it is. In a
 * reaction, which has no replies, its Cue stands there.
 */
export function CardBody({
  card,
  voices,
  reply,
  isPlaying = false,
  ride,
  onChoose,
  also,
}: CardBodyProps) {
  const body = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const wasTapped = useRef(false);
  const { replyVariants } = card;
  const large = reply === undefined ? undefined : replyVariants[reply];
  const own = card.lines[voices.voice];
  const line = large?.lines[voices.replyVoice] ?? own;
  const fit = useCardFit(body, line.syllables);
  const leave = useLineChange(body, reply);
  const isSounding = (at: number | undefined) => at === reply && isPlaying;

  useLayoutEffect(() => {
    if (wasTapped.current && reply === undefined) title.current?.focus({ preventScroll: true });
  }, [reply]);

  useLayoutEffect(() => {
    if (wasTapped.current && !fit.fits && body.current !== null) showLine(body.current);
  }, [fit, reply]);

  const choose = (next: number | undefined, at: number) => {
    if (next !== reply) {
      leave(next);
      wasTapped.current = true;
    }
    onChoose?.(next, at);
  };

  return (
    <div
      ref={body}
      data-title={fit.title}
      className="group/card @container relative flex flex-1 flex-col px-6"
    >
      {large !== undefined && (
        <button
          type="button"
          data-slot="own-row"
          data-practice=""
          aria-label={spoken("You say", card.meaning, own.clip && "Play")}
          onClick={({ timeStamp }) => choose(undefined, timeStamp)}
          className={cn(lineRowClassName, "mt-1")}
        >
          <LineRowParts
            label="You say"
            sentence={asTitle(card.meaning)}
            sign={own.clip && <PlayGlyph sounds={false} className="size-5" />}
          />
        </button>
      )}
      <div
        data-slot="card-head"
        className={cn(
          "flex flex-col gap-1 pt-3",
          large !== undefined && "group-data-[title=small]/card:pt-1",
        )}
      >
        <p className="flex flex-wrap items-baseline gap-x-3.5 text-ui-sm text-muted-foreground">
          <span className="text-ui-md font-medium text-foreground">
            {large === undefined ? "You say" : "They may say"}
          </span>{" "}
          {line.clip?.source === "preview" && <span>Preview Audio</span>}
        </p>
        <h1
          ref={title}
          tabIndex={-1}
          className="text-ui-xl text-balance outline-none group-data-[title=small]/card:text-ui-lg"
        >
          {asTitle((large ?? card).meaning)}
        </h1>
      </div>
      {large === undefined && also}
      <div
        data-slot="card-strokes"
        className="flex flex-1 flex-col justify-center py-3.5 group-data-[title=small]/card:py-2"
      >
        <ToneSyllables
          key={reply ?? "own"}
          syllables={line.syllables}
          fitted={fit}
          ride={line.clip === undefined ? undefined : ride}
          tune={large === undefined ? `phrases/${card.id}` : undefined}
        />
      </div>
      {replyVariants.length > 0 && (
        <div role="group" aria-label="What they may say back" className={lineRowsClassName}>
          {replyVariants.map(({ meaning, lines }, index) => {
            const isLarge = index === reply;
            const label = index === 0 ? "They may say" : "or";
            const act = isSounding(index) ? "Stop" : "Play";
            const hasClip = lines[voices.replyVoice].clip !== undefined;
            return (
              <button
                key={index}
                type="button"
                data-practice=""
                aria-label={spoken(label, meaning, hasClip && act)}
                aria-current={isLarge ? "true" : undefined}
                onClick={({ timeStamp }) => choose(index, timeStamp)}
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
      {card.cue !== undefined && (
        <div className={lineRowsClassName}>
          <p className={cn(lineRowInGridClassName, "active:bg-transparent")}>
            <LineRowParts label="When" sentence={card.cue} />
          </p>
        </div>
      )}
      {!fit.fits && (
        <div
          aria-hidden="true"
          className="pointer-events-none sticky -mx-6 -mt-6 h-11 shrink-0 bg-linear-to-b from-transparent to-background"
          style={{ bottom: fit.playerHeight }}
        />
      )}
    </div>
  );
}

/** What a screen reader says for a row: who says it, what it means, and what a tap does. */
function spoken(who: string, meaning: string, act: string | false | undefined): string {
  const sentence = /[.!?]$/.test(meaning) ? meaning : `${meaning}.`;
  return `${who}: ${sentence}${act ? ` ${act}` : ""}`;
}

/** Scrolls a card that is taller than the screen, so that the strokes and the filled row are in sight. */
function showLine(body: HTMLElement): void {
  const main = body.closest("main");
  if (main === null) return;
  const strokes = body.querySelector('[data-slot="tone-syllables"]')?.getBoundingClientRect();
  const player = main.querySelector('[data-slot="screen-footer"]')?.getBoundingClientRect();
  if (strokes === undefined || player === undefined) return;
  const row = body.querySelector('[aria-current="true"]')?.getBoundingClientRect();
  const toRow = row === undefined ? Number.NEGATIVE_INFINITY : row.bottom + rowSpace - player.top;
  const statusBar = Number.parseFloat(getComputedStyle(main).paddingTop);
  const by = Math.min(strokes.top - statusBar - strokesSpace, toRow);
  window.scrollTo({ top: Math.max(0, window.scrollY + by), behavior: "instant" });
}

/** In px, so that the fade over the player leaves the row alone. */
const rowSpace = 44;
const strokesSpace = 28;
