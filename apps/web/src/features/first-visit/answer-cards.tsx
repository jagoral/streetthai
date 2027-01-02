import type { LineWord, WordLine } from "@streetthai/content";
import type { ReactNode } from "react";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { cn } from "../../lib/utils.ts";
import { nameOf } from "../daily-talk/line-part.ts";
import { answerEdge } from "../daily-talk/talk-classes.ts";
import { TalkWords } from "../daily-talk/talk-words.tsx";
import { SoupPicture } from "./soup-picture.tsx";
import { soupWords } from "./visit-lines.ts";
import { otherSoup, type Soup } from "./visit-run.ts";

export interface AnswerCard {
  readonly id: string;
  readonly line: WordLine;
  /** What stands under the words. */
  readonly note?: string | undefined;
  /** What a screen reader says, where the card alone would say too little or too much. */
  readonly name?: string;
  /** It was tapped, and did not fit. */
  readonly isTapped?: boolean;
  /** Where it stands among the lines that were tapped one after another. */
  readonly place?: number | undefined;
}

export interface AnswerCardsProps {
  cards: readonly AnswerCard[];
  onChoose: (id: string) => void;
  /** Cards beside each other, or long lines one under the other. */
  stands?: "beside" | "below";
  largest?: number;
}

/** Answers by sound that can be tapped. 1 to 5 choose them on a keyboard. */
export function AnswerCards({
  cards,
  onChoose,
  stands = "beside",
  largest = 32,
}: AnswerCardsProps) {
  useStageKeys(
    Object.fromEntries(cards.map(({ id }, index) => [`${index + 1}`, () => onChoose(id)])),
  );
  const isMany = stands === "beside" && cards.length > 2;
  return (
    <ul
      data-slot="answer-cards"
      className={cn(
        isMany ? "gap-1.5" : "gap-2.5",
        stands === "below" ? "flex flex-col" : "flex flex-wrap *:min-w-min *:flex-1",
      )}
    >
      {cards.map(({ id, line, note, name, isTapped = false, place }) => (
        <li key={id} className="flex">
          <button
            type="button"
            aria-label={name ?? [lineName(line), note].filter(Boolean).join(", ")}
            aria-pressed={place === undefined ? undefined : true}
            onClick={() => onChoose(id)}
            className={cn(
              answerEdge,
              "flex min-h-14 flex-1 items-center gap-3 rounded-3xl px-4 pt-3 pb-3 text-card-foreground touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 forced-colors:border",
              isTapped || place !== undefined ? "bg-secondary" : "bg-card",
              stands === "beside"
                ? "flex-col justify-between compact:py-2"
                : "text-left compact:py-1.5",
              isMany && "gap-2 rounded-2xl px-2",
            )}
          >
            {place !== undefined && (
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-ui-note font-medium text-primary-foreground">
                {place}
              </span>
            )}
            <span aria-hidden="true" className="block">
              <TalkWords line={line} largest={largest} isAsWideAsItself />
            </span>
            {note !== undefined && (
              <span className="block text-center text-ui-note text-balance text-muted-foreground">
                {note}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

export interface PictureCardsProps {
  cards: readonly PictureCard[];
  onChoose: (id: string) => void;
}

export interface PictureCard {
  readonly id: string;
  readonly name: string;
  readonly picture: ReactNode;
  /** It was tapped, and did not fit. */
  readonly isTapped?: boolean;
}

/** Two pictures to tap, each with its words below. */
export function PictureCards({ cards, onChoose }: PictureCardsProps) {
  useStageKeys(
    Object.fromEntries(cards.map(({ id }, index) => [`${index + 1}`, () => onChoose(id)])),
  );
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2.5">
      {cards.map(({ id, name, picture, isTapped = false }) => (
        <li key={id}>
          <button
            type="button"
            onClick={() => onChoose(id)}
            className={cn(
              isTapped && answerEdge,
              "flex w-full flex-col overflow-hidden rounded-3xl bg-card text-card-foreground touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 forced-colors:border",
            )}
          >
            <span
              aria-hidden="true"
              className="relative block h-28 w-full overflow-hidden compact:h-20"
            >
              {picture}
            </span>
            <span className="px-2 py-3 text-center text-ui-lead font-medium">
              {name}
              {isTapped && (
                <span className="block text-ui-note font-normal text-muted-foreground">
                  your choice
                </span>
              )}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export interface SoupCardsProps {
  /** The soup that the Learner tapped and that did not fit. */
  tapped?: string | null;
  onChoose: (soup: string) => void;
}

/** The two bowls as answers, the spicy one always first. */
export function SoupCards({ tapped = null, onChoose }: SoupCardsProps) {
  const both: readonly Soup[] = ["spicy", otherSoup("spicy")];
  return (
    <PictureCards
      onChoose={onChoose}
      cards={both.map((soup) => ({
        id: soup,
        name: soupWords[soup],
        picture: <SoupPicture soup={soup} className="absolute inset-0" />,
        isTapped: tapped === soup,
      }))}
    />
  );
}

/** A line as a screen reader says it, by its sounds and without its English. */
export function lineName({ syllables }: Pick<WordLine, "syllables">): string {
  const word: LineWord = { from: 0, syllables, isParticle: false };
  return nameOf(word, undefined);
}
