import type { SceneSummary, Voice } from "@streetthai/content";
import { toneStrokePath, toneStrokePoint } from "@streetthai/ui";
import { Fragment } from "react";
import { cn } from "../../lib/utils.ts";
import { toneStroke } from "../../stage/tone-stroke.ts";

export interface SceneMarkProps {
  scene: SceneSummary;
  voice: Voice;
  /** The place of the phrase that stands on Home, where the ball is. */
  next: number;
  /** The ids of the phrases that were opened. Only their strokes and the one with the ball have their colour. */
  opened: ReadonlySet<string>;
}

/** The phrases of a Scene as one small row of joined strokes, beside the name of the Scene. */
export function SceneMark({ scene, voice, next, opened }: SceneMarkProps) {
  const tones = scene.phrases.map((phrase) => phrase.tones[voice]);
  const width = tones.length * step - gap;
  const isOpened = (index: number) => index === next || opened.has(scene.phrases[index]?.id ?? "");
  const place = (index: number, y: number) => ({ x: index * step, y: y * high });
  const ball = place(next, toneStrokePoint(tones[next] ?? "mid", 0).y);

  return (
    <svg
      aria-hidden="true"
      data-slot="scene-mark"
      viewBox={`0 0 ${width} ${high}`}
      className="shrink-0 overflow-visible"
      style={{ width: `${width / 16}rem`, height: `${high / 16}rem` }}
      fill="none"
      strokeLinecap="round"
    >
      {tones.map((tone, index) => {
        const after = tones[index + 1];
        const from = toneStrokePoint(tone, 1).y * high;
        const to = after === undefined ? from : toneStrokePoint(after, 0).y * high;
        const end = index * step + stroke;
        return (
          <Fragment key={index}>
            {after !== undefined && (
              <path
                d={`M${end} ${from}C${end + gap * 0.7} ${from} ${end + gap * 0.3} ${to} ${end + gap} ${to}`}
                strokeWidth={3}
                className="stroke-stroke-link"
              />
            )}
            <path
              data-slot="scene-mark-stroke"
              d={toneStrokePath(tone)}
              transform={`translate(${index * step} 0) scale(${stroke} ${high})`}
              vectorEffect="non-scaling-stroke"
              strokeWidth={4}
              className={cn(
                "transition-[stroke] duration-200 ease-settle motion-reduce:transition-none",
                isOpened(index) ? toneStroke[tone] : "stroke-stroke-locked",
              )}
            />
          </Fragment>
        );
      })}
      <circle
        data-slot="scene-mark-ball"
        r={6.16}
        strokeWidth={1.32}
        className="fill-primary stroke-background transition-transform duration-240 ease-settle motion-reduce:transition-none"
        style={{ transform: `translate(${ball.x}px, ${ball.y}px)` }}
      />
    </svg>
  );
}

const stroke = 30;
const gap = 8;
const step = stroke + gap;
const high = 12;
