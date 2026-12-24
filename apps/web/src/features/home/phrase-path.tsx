import type { PhraseCard, Voice } from "@streetthai/content";
import { toneStrokePath, toneStrokePoint, type Tone } from "@streetthai/ui";
import { Fragment, useLayoutEffect, useRef, type PointerEvent } from "react";
import { cn } from "../../lib/utils.ts";

export interface PhrasePathProps {
  phrases: readonly PhraseCard[];
  voice: Voice;
  picked: number;
  onPick: (index: number) => void;
}

/**
 * The phrases as one path: a grey stroke for each, in the tone of its first syllable, three in a row
 * and joined by thin links. The ball waits at the first one.
 */
export function PhrasePath({ phrases, voice, picked, onPick }: PhrasePathProps) {
  const path = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLSpanElement>(null);
  const held = useRef(false);

  function strokeUnder(x: number, y: number) {
    const boxes = [...(path.current?.querySelectorAll('[data-slot="path-stroke"]') ?? [])].map(
      (stroke, index) => ({ index, box: stroke.getBoundingClientRect() }),
    );
    const away = (box: DOMRect) => Math.abs(y - (box.top + box.bottom) / 2);
    const row = Math.min(...boxes.map(({ box }) => away(box)));
    const [near] = boxes
      .filter(({ box }) => away(box) < row + 1)
      .toSorted((one, other) => besides(one.box, x) - besides(other.box, x));
    return near;
  }

  function place(index: number, progress: number, size: number) {
    const area = path.current?.getBoundingClientRect();
    const box = path.current
      ?.querySelectorAll('[data-slot="path-stroke"]')
      [index]?.getBoundingClientRect();
    if (area === undefined || box === undefined || ball.current === null) return;
    const y = toneStrokePoint(tones[index] ?? "mid", progress).y;
    ball.current.style.transform = `translate(${box.left - area.left + progress * box.width - 17}px, ${box.top - area.top + y * box.height - 17}px) scale(${size})`;
  }

  function follow(event: PointerEvent<HTMLDivElement>) {
    const near = strokeUnder(event.clientX, event.clientY);
    if (near === undefined) return;
    const { index, box } = near;
    place(index, Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)), 1.15);
    if (index !== picked) onPick(index);
  }

  useLayoutEffect(() => {
    if (!held.current) place(picked, 0, 1);
  });

  const tones = phrases.map(({ lines }) => lines[voice].syllables[0]?.tone ?? "mid");
  const rows = Array.from({ length: Math.ceil(tones.length / perRow) }, (_, row) =>
    tones.slice(row * perRow, (row + 1) * perRow),
  );

  return (
    <div
      ref={path}
      aria-hidden="true"
      data-slot="phrase-path"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        held.current = true;
        if (ball.current !== null) ball.current.style.transitionDuration = "90ms";
        follow(event);
      }}
      onPointerMove={(event) => {
        if (!held.current) return;
        if (ball.current !== null) ball.current.style.transitionDuration = "0ms";
        follow(event);
      }}
      onPointerUp={() => {
        held.current = false;
        if (ball.current !== null) ball.current.style.transitionDuration = "";
        place(picked, 0, 1);
      }}
      className="relative touch-none select-none flex max-h-75 min-h-50 flex-1 flex-col px-1"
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
                    {tone !== undefined && (
                      <PathStroke tone={tone} isPicked={rowIndex * perRow + index === picked} />
                    )}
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
          </div>
        </Fragment>
      ))}
      <span
        ref={ball}
        data-slot="path-ball"
        className="absolute top-0 left-0 size-8.5 rounded-full bg-primary ring-4 ring-background transition-transform duration-250 ease-settle motion-reduce:transition-none"
      />
    </div>
  );
}

function besides(box: DOMRect, x: number): number {
  return Math.max(box.left - x, x - box.right, 0);
}

interface PathStrokeProps {
  tone: Tone;
  isPicked: boolean;
}

function PathStroke({ tone, isPicked }: PathStrokeProps) {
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
        className={cn(
          "transition-[stroke] duration-150",
          isPicked ? toneStroke[tone] : "stroke-stroke-locked",
        )}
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

const toneStroke = {
  mid: "stroke-tone-mid",
  low: "stroke-tone-low",
  falling: "stroke-tone-falling",
  high: "stroke-tone-high",
  rising: "stroke-tone-rising",
} as const satisfies Record<Tone, string>;
