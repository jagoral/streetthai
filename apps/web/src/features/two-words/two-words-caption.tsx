import { toneStrokePath, toneStrokePoint } from "@streetthai/ui";
import { useEffect, useRef } from "react";
import { saidWords } from "./two-words-copy.ts";
import type { CaptionWord } from "./two-words-story.ts";

export interface CaptionProps {
  readonly words: readonly CaptionWord[];
  /** The time of the street now. */
  readonly now: () => number;
  readonly onFrame: (listener: () => void) => () => void;
}

/** The words in the sky: Sound Spelling, its tone strokes with the ball that rides them, and the meaning. */
export function Caption({ words, now, onFrame }: CaptionProps) {
  const ball = useRef<HTMLSpanElement>(null);
  const strokes = useRef<HTMLSpanElement>(null);

  useEffect(
    () =>
      onFrame(() => {
        if (ball.current && strokes.current) moveBall(ball.current, strokes.current, words, now());
      }),
    [words, now, onFrame],
  );

  return (
    <p className="two-caption" aria-live="polite">
      <span ref={strokes} className="two-caption-words">
        {words.map(({ spoken, isKnown, saidBy }) => (
          <span
            key={spoken.id}
            className="two-caption-word"
            data-long={spoken.syllables.length > 3}
            lang="en"
          >
            <span className="two-spelling">
              {spoken.syllables.map(({ spelling, tone, joinsNext }, index) => (
                <span
                  key={`${spelling}-${index}`}
                  className="two-syllable"
                  data-tone={tone}
                  data-joins={joinsNext}
                >
                  {joinsNext ? `${spelling}-` : spelling}
                  <svg viewBox="0 0 1 1.1" preserveAspectRatio="none" aria-hidden="true">
                    <path d={toneStrokePath(tone)} vectorEffect="non-scaling-stroke" />
                  </svg>
                </span>
              ))}
            </span>
            <span className="two-meaning" data-known={isKnown}>
              {isKnown ? meaningOf(spoken.meaning, saidBy) : "\u00A0"}
            </span>
          </span>
        ))}
        <span ref={ball} className="two-rider" aria-hidden="true" />
      </span>
    </p>
  );
}

function meaningOf(meaning: string, saidBy: CaptionWord["saidBy"]): string {
  return saidBy === undefined ? meaning : saidWords(saidBy, meaning);
}

function moveBall(
  ball: HTMLElement,
  strokes: HTMLElement,
  words: readonly CaptionWord[],
  now: number,
): void {
  const syllables = words.flatMap(({ spoken, saidAt }) =>
    spoken.syllables.map(({ tone, from, to }) => ({ tone, from: saidAt + from, to: saidAt + to })),
  );
  const index = syllables.findLastIndex(({ from }) => from <= now);
  const said = syllables[index];
  const drawing = strokes.querySelectorAll("svg")[index];
  const isOver = said !== undefined && now > said.to + 0.35 && index === syllables.length - 1;
  if (said === undefined || drawing === undefined || isOver) {
    ball.style.opacity = "0";
    return;
  }
  const progress = Math.min(1, (now - said.from) / (said.to - said.from));
  const point = toneStrokePoint(said.tone, progress);
  const [frame, place] = [strokes.getBoundingClientRect(), drawing.getBoundingClientRect()];
  const x = place.left - frame.left + point.x * place.width;
  const y = place.top - frame.top + (point.y / 1.1) * place.height;
  ball.style.opacity = "1";
  ball.style.transform = `translate(${x}px, ${y}px)`;
}
