import type { Syllable } from "@streetthai/content";
import { lineJoinGap, soundWidth, toneStrokePath } from "@streetthai/ui";
import type { ReactNode } from "react";
import { toneText } from "../../components/tone-syllables.tsx";
import { cn } from "../../lib/utils.ts";
import type { FittedConversationLine, PlacedWord } from "./line-fit.ts";

export interface ConversationLineProps {
  line: FittedConversationLine;
  /** The name under which each word glides to the next line, or into the small one. */
  names: readonly string[];
  /** Marks the line for the ball. */
  name: string;
  /** Whether the strokes wait to be filled, while the line is said. */
  isFilling: boolean;
  /** How many words show, when the Learner has to remember the rest. */
  shown?: number | undefined;
  hasMeanings?: boolean;
  meaningClassName?: string;
  /** Marks the line that the words and strokes of the landing page fly to. */
  tune?: string | undefined;
}

/**
 * A large line: the words over their strokes, with a meaning under each. The ball passes between the strokes
 * and the letters, so each of them stands in its own layer of the page. Every part is placed in px, because
 * the ball has to know where a stroke is while the words still glide.
 */
export function ConversationLine({
  line,
  names,
  name,
  isFilling,
  shown = line.words.length,
  hasMeanings = true,
  meaningClassName,
  tune,
}: ConversationLineProps) {
  const { size, words, strokes, meaningTop, height, width } = line;
  return (
    <div
      aria-hidden="true"
      data-slot="conversation-line"
      data-line={name}
      data-tune={tune}
      className="relative text-left font-sound font-semibold"
      style={{ height, width, fontSize: size.word, lineHeight: `${size.wordLineHeight}px` }}
    >
      {words.map((placed, at) => {
        const glide = names[at] ?? `${name}-${at}`;
        const isHidden = at >= shown;
        return (
          <div
            key={glide}
            data-word={at}
            data-hidden={isHidden}
            className="absolute"
            style={{ left: placed.x, top: placed.y, width: placed.width }}
          >
            <Part
              name={`${glide}-letters`}
              isHidden={isHidden}
              top={size.wordsTop - (placed.letterRows - 1) * size.wordLineHeight}
              isOver
            >
              <Letters placed={placed} />
            </Part>
            <Part name={`${glide}-strokes`} top={size.strokesTop}>
              <span className="block" style={{ height: size.high }}>
                {strokes.map((stroke, index) =>
                  stroke.word === at ? (
                    <svg
                      key={index}
                      data-slot="tone-stroke"
                      data-stroke={index}
                      viewBox="0 0 1 1"
                      preserveAspectRatio="none"
                      className={cn(
                        "absolute top-0 overflow-visible",
                        stroke.tone === undefined ? "text-stroke-locked" : toneText[stroke.tone],
                      )}
                      style={{ left: stroke.x - placed.x, width: stroke.width, height: size.high }}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={size.stroke}
                      strokeLinecap="round"
                    >
                      <path
                        d={toneStrokePath(stroke.tone ?? "mid")}
                        vectorEffect="non-scaling-stroke"
                        className={cn(
                          "transition-opacity duration-160 motion-reduce:transition-none",
                          isFilling && "opacity-30",
                        )}
                      />
                      <path data-slot="tone-fill" vectorEffect="non-scaling-stroke" />
                    </svg>
                  ) : null,
                )}
              </span>
            </Part>
            {hasMeanings && (
              <Part name={`${glide}-meaning`} isHidden={isHidden} top={meaningTop} isOver>
                <span
                  className={cn(
                    "block font-interface whitespace-nowrap",
                    isGapWord(placed)
                      ? "font-medium text-foreground"
                      : "font-normal text-muted-foreground",
                    meaningClassName,
                  )}
                >
                  {placed.meaning}
                </span>
              </Part>
            )}
          </div>
        );
      })}
    </div>
  );
}

interface PartProps {
  name: string;
  top: number;
  isHidden?: boolean;
  /** Whether it stands over the ball. */
  isOver?: boolean;
  children: ReactNode;
}

function Part({ name, top, isHidden = false, isOver = false, children }: PartProps) {
  return (
    <span
      data-glide={name}
      data-over={isOver || undefined}
      className={cn(
        "absolute left-0 block w-full",
        isOver ? "z-2" : "z-0",
        isHidden && "invisible",
      )}
      style={{ top }}
    >
      {children}
    </span>
  );
}

interface LettersProps {
  placed: PlacedWord;
}

function Letters({ placed }: LettersProps) {
  if (isGapWord(placed))
    return (
      placed.own !== undefined && (
        <span
          dir="auto"
          className={cn(
            "word-edge block text-foreground",
            placed.letterRows > 1 ? "break-all" : "whitespace-nowrap",
          )}
        >
          {placed.own}
        </span>
      )
    );
  return (
    <span className="word-edge flex whitespace-nowrap">
      {placed.word.syllables.map((syllable, index) => (
        <span
          key={index}
          data-slot="tone-syllable-text"
          data-tone={syllable.tone}
          className={cn("relative block", toneText[syllable.tone])}
          style={wide(syllable)}
        >
          {syllable.soundSpelling}
          {syllable.joinsNext && <Join />}
        </span>
      ))}
    </span>
  );
}

function Join() {
  return (
    <span
      className="absolute bottom-[0.23em] left-full h-[0.085em] w-[0.194em] -translate-x-1/2 rounded-full bg-muted-foreground"
      style={{ marginLeft: `${lineJoinGap / 2}em` }}
    />
  );
}

function wide({ soundSpelling, joinsNext }: Syllable) {
  return {
    width: `${soundWidth(soundSpelling)}em`,
    ...(joinsNext && { marginRight: `${lineJoinGap}em` }),
  };
}

/** Whether the Learner's own word stands here. */
function isGapWord({ word, meaning }: PlacedWord): boolean {
  return word.isGap && meaning !== word.meaning;
}
