import { tones, toneStrokePath, toneStrokePoint, type Tone } from "@streetthai/ui";
import { between, mix, type Point } from "../../ride/ball-route.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import type { HopLineSize } from "./hop-line.tsx";

export interface BendOptions {
  /** What holds the `StageWords`, in the same place and height as the `HopLine` had. */
  readonly stage: HTMLElement;
  readonly from: HopLineSize;
  /** How many CSS px one frame px is. */
  readonly scale: number;
  readonly motion: RideMotion;
}

/**
 * The grey dashes bend into the strokes of the words that just opened, and a ball that rests at the end
 * of the line rides there over them. A ring that waits stays on the start of the first. Returns how to end it at once.
 */
export function bendLine({ stage, from, scale, motion }: BendOptions): () => void {
  if (motion.reduced()) return () => undefined;
  let strokes: readonly BendingStroke[] = [];
  let start: number | undefined;
  let cancel: (() => void) | undefined;

  const draw = (time: number) => {
    if (start === undefined) {
      strokes = bendingStrokes(stage, from, scale);
      if (strokes.length === 0) return;
      start = time;
    }
    const passed = time - start;
    const share = slowFastSlow(Math.min(1, passed / bendTime));
    for (const stroke of strokes) stroke.bend(share);
    const first = strokes[0]?.pointAt(0);
    if (first !== undefined) moveTo(partOf(stage, ringSlot), first);
    moveTo(
      partOf(stage, ballSlot),
      pointOver(strokes, slowFastSlow(Math.min(1, passed / homeTime))),
    );
    if (passed < homeTime) cancel = motion.nextFrame(draw);
    else finish();
  };

  function finish(): void {
    for (const stroke of strokes) stroke.restore();
    for (const slot of [ringSlot, ballSlot]) partOf(stage, slot)?.style.removeProperty("transform");
  }

  cancel = motion.nextFrame(draw);
  return () => {
    cancel?.();
    finish();
  };
}

const bendTime = 300;
const homeTime = 500;
/** The share of a syllable's time that the ball takes to reach the next stroke. */
const crossing = 0.2;

interface BendingStroke {
  bend(share: number): void;
  restore(): void;
  /** A point on the stroke as it is bent now, in px of the page. */
  pointAt(progress: number): Point;
}

interface Curve {
  readonly start: Point;
  readonly control: Point;
  readonly end: Point;
}

function bendingStrokes(
  stage: HTMLElement,
  from: HopLineSize,
  scale: number,
): readonly BendingStroke[] {
  const area = stage.getBoundingClientRect();
  const lineTop = area.top + (area.height - from.height * scale) / 2;
  const syllables = [...stage.querySelectorAll<HTMLElement>("[data-tone]")];
  const gap = from.each - from.dash;
  const each = (from.width + gap - from.stroke) / Math.max(1, syllables.length);
  return syllables.flatMap((syllable, index) => {
    const svg = syllable.querySelector<SVGSVGElement>('[data-slot="tone-stroke"]');
    const path = svg?.querySelector("path");
    const tone = tones.find((name) => name === syllable.dataset["tone"]);
    if (svg === null || path === null || path === undefined || tone === undefined) return [];
    const left = area.left + (index * each + from.stroke / 2) * scale;
    return bendingStroke(svg, path, tone, {
      left,
      right: left + (each - gap) * scale,
      y: lineTop + from.y * scale,
      stroke: from.stroke * scale,
    });
  });
}

interface Dash {
  readonly left: number;
  readonly right: number;
  readonly y: number;
  readonly stroke: number;
}

function bendingStroke(
  svg: SVGSVGElement,
  path: SVGPathElement,
  tone: Tone,
  dash: Dash,
): BendingStroke {
  const box = svg.getBoundingClientRect();
  const local = (x: number): Point => ({
    x: (x - box.left) / box.width,
    y: (dash.y - box.top) / box.height,
  });
  const straight: Curve = {
    start: local(dash.left),
    control: local((dash.left + dash.right) / 2),
    end: local(dash.right),
  };
  const bent = curveOf(tone);
  const width = Number.parseFloat(getComputedStyle(svg).strokeWidth);
  let now = straight;
  svg.style.animation = "none";
  return {
    bend(share) {
      now = {
        start: between(straight.start, bent.start, share),
        control: between(straight.control, bent.control, share),
        end: between(straight.end, bent.end, share),
      };
      const { start, control, end } = now;
      path.setAttribute("d", `M${start.x} ${start.y}Q${control.x} ${control.y} ${end.x} ${end.y}`);
      path.style.strokeWidth = `${mix(dash.stroke, width, share)}px`;
      path.style.stroke = `color-mix(in oklab, currentColor ${share * 100}%, var(--stroke-locked))`;
    },
    restore() {
      path.setAttribute("d", toneStrokePath(tone));
      path.style.removeProperty("stroke-width");
      path.style.removeProperty("stroke");
    },
    pointAt(progress) {
      const { x, y } = between(
        between(now.start, now.control, progress),
        between(now.control, now.end, progress),
        progress,
      );
      return { x: box.left + x * box.width, y: box.top + y * box.height };
    },
  };
}

function curveOf(tone: Tone): Curve {
  const [start, middle, end] = [0, 0.5, 1].map((progress) => toneStrokePoint(tone, progress).y);
  if (start === undefined || middle === undefined || end === undefined) return flat;
  return {
    start: { x: 0, y: start },
    control: { x: 0.5, y: 2 * middle - (start + end) / 2 },
    end: { x: 1, y: end },
  };
}

/** The point a `share` of the way over all the strokes, with a short step from each to the next. */
function pointOver(strokes: readonly BendingStroke[], share: number): Point | undefined {
  const place = Math.min(share * strokes.length, strokes.length - 0.0001);
  const index = Math.floor(place);
  const progress = (place - index) / (1 - crossing);
  const [stroke, next] = [strokes[index], strokes[index + 1]];
  if (progress <= 1 || next === undefined) return stroke?.pointAt(Math.min(1, progress));
  const crossed = (place - index - (1 - crossing)) / crossing;
  return stroke && between(stroke.pointAt(1), next.pointAt(0), crossed);
}

function moveTo(part: HTMLElement | null, point: Point | undefined): void {
  if (part === null || point === undefined) return;
  part.style.removeProperty("transform");
  const { left, top, width, height } = part.getBoundingClientRect();
  part.style.transform = `translate(${point.x - left - width / 2}px, ${point.y - top - height / 2}px)`;
}

function partOf(stage: HTMLElement, slot: string): HTMLElement | null {
  return stage.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
}

const ringSlot = "ring";
const ballSlot = "resting-ball";

function slowFastSlow(share: number): number {
  return share * share * (3 - 2 * share);
}

const flat: Curve = { start: { x: 0, y: 0.5 }, control: { x: 0.5, y: 0.5 }, end: { x: 1, y: 0.5 } };
