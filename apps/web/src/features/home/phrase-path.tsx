import type { PhraseCard, Voice } from "@streetthai/content";
import { toneStrokePath, toneStrokePoint, type Tone } from "@streetthai/ui";
import { Fragment } from "react";

export interface PhrasePathProps {
  phrases: readonly PhraseCard[];
  voice: Voice;
}

/**
 * The phrases as one path: a grey stroke for each, in the tone of its first syllable, three in a row
 * and joined by thin links. The ball waits at the first one.
 */
export function PhrasePath({ phrases, voice }: PhrasePathProps) {
  const tones = phrases.map(({ lines }) => lines[voice].syllables[0]?.tone ?? "mid");
  const rows = Array.from({ length: Math.ceil(tones.length / perRow) }, (_, row) =>
    tones.slice(row * perRow, (row + 1) * perRow),
  );
  const [first = "mid"] = tones;

  return (
    <div
      aria-hidden="true"
      data-slot="phrase-path"
      className="flex max-h-75 min-h-50 flex-1 flex-col px-1"
    >
      {rows.map((row, rowIndex) => (
        <Fragment key={rowIndex}>
          {rowIndex > 0 && <span className="flex-38" />}
          <div className="relative flex flex-62">
            {Array.from({ length: perRow }, (_, index) => {
              const tone = row[index];
              const next = row[index + 1];
              return (
                <Fragment key={index}>
                  <span className="relative min-w-0 flex-1">
                    {tone !== undefined && <PathStroke tone={tone} />}
                  </span>
                  {index < perRow - 1 && (
                    <span className="relative w-5 shrink-0">
                      {tone !== undefined && next !== undefined && (
                        <PathLink from={tone} to={next} />
                      )}
                    </span>
                  )}
                </Fragment>
              );
            })}
            {rowIndex === 0 && (
              <span
                data-slot="path-ball"
                className="absolute left-0 size-8.5 -translate-1/2 rounded-full bg-primary ring-4 ring-background"
                style={{ top: `${toneStrokePoint(first, 0).y * 100}%` }}
              />
            )}
          </div>
        </Fragment>
      ))}
    </div>
  );
}

interface PathStrokeProps {
  tone: Tone;
}

function PathStroke({ tone }: PathStrokeProps) {
  return (
    <svg
      data-slot="path-stroke"
      viewBox="0 0 1 1"
      preserveAspectRatio="none"
      className="absolute inset-0 size-full overflow-visible"
      fill="none"
      strokeWidth={13}
      strokeLinecap="round"
    >
      <path
        d={toneStrokePath(tone)}
        vectorEffect="non-scaling-stroke"
        className="stroke-stroke-locked"
      />
    </svg>
  );
}

interface PathLinkProps {
  from: Tone;
  to: Tone;
}

function PathLink({ from, to }: PathLinkProps) {
  const start = toneStrokePoint(from, 1).y;
  const end = toneStrokePoint(to, 0).y;
  return (
    <svg
      viewBox="0 0 1 1"
      preserveAspectRatio="none"
      className="absolute inset-0 size-full overflow-visible"
      fill="none"
      strokeWidth={3}
      strokeLinecap="round"
    >
      <path
        d={`M0 ${start}C0.7 ${start} 0.3 ${end} 1 ${end}`}
        vectorEffect="non-scaling-stroke"
        className="stroke-stroke-link"
      />
    </svg>
  );
}

const perRow = 3;
