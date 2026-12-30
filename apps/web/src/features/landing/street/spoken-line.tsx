import type { Syllable } from "@streetthai/content";
import { toneStrokePath, toneStrokePoint } from "@streetthai/ui";
import { memo, type ReactNode } from "react";
import { wordsOfLine } from "../../../components/tone-syllables.tsx";
import type { SaidLine, SpokenId } from "./street-content.ts";
import { forWhom, streetWords } from "./street-words.ts";

export interface SpokenLineProps {
  id: SpokenId;
  said: SaidLine;
  hasMeanings?: boolean;
  breakAfterWordNumber?: number;
  overPolite?: ReactNode;
}

/** A tap on a light draws the page again, but the lines of the list stay as they are. */
export const SpokenLine = memo(function SpokenLine({
  id,
  said: { voice, syllables, wordMeanings },
  hasMeanings = true,
  breakAfterWordNumber,
  overPolite,
}: SpokenLineProps) {
  const words = numbered(syllables);
  return (
    <span className="tone-line" data-line={id} data-voice={voice}>
      {words.map((word, index) => {
        const meaning = wordMeanings[index];
        const isPoliteWord = meaning === undefined;
        return (
          <span key={index} className="contents">
            <span className="word-cell">
              <ToneWord syllables={word} />
              {hasMeanings && (
                <span className="word-meaning">
                  {meaning ?? streetWords.politeWord}
                  {isPoliteWord && <i className="for-whom">{forWhom[voice]}</i>}
                </span>
              )}
              {isPoliteWord && overPolite}
            </span>
            {breakAfterWordNumber === index + 1 && <i className="row-break" />}
          </span>
        );
      })}
      <i className="voice-ball" />
    </span>
  );
});

interface NumberedSyllable extends Syllable {
  readonly at: number;
}

interface ToneWordProps {
  syllables: readonly NumberedSyllable[];
}

function ToneWord({ syllables }: ToneWordProps) {
  return (
    <span className="tone-word">
      {syllables.map(({ at, soundSpelling, tone, joinsNext }) => (
        <span key={at} className="contents">
          <span className="tone-sound" data-at={at} data-tone={tone}>
            {soundSpelling}
            {at === 0 && (
              <i
                className="start-ring"
                style={{ top: `calc(1.5em + ${toneStrokePoint(tone, 0).y} * var(--stroke-high))` }}
              />
            )}
            <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
              <path className="stroke-base" d={toneStrokePath(tone)} />
              <path
                className="stroke-fill"
                d={toneStrokePath(tone)}
                pathLength={1}
                strokeDasharray="0 2"
              />
            </svg>
          </span>
          {joinsNext && <i className="joint" />}
        </span>
      ))}
    </span>
  );
}

function numbered(syllables: readonly Syllable[]): readonly (readonly NumberedSyllable[])[] {
  let at = 0;
  return wordsOfLine(syllables).map((word) => word.map((syllable) => ({ ...syllable, at: at++ })));
}
