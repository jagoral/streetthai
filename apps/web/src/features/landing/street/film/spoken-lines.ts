import type { ToneStrokePoint } from "@streetthai/ui";
import { find, findAll } from "./film-error.ts";
import { saidAt, type VoiceTimes } from "./tone-stroke.ts";
import type { Wardrobe } from "./wardrobe.ts";

export interface SpokenLines {
  pose(line: HTMLElement, now: number, times: VoiceTimes): void;
  rest(line: HTMLElement): void;
  forget(): void;
}

interface MeasuredLine {
  readonly ball: HTMLElement;
  readonly strokes: readonly MeasuredStroke[];
}

interface MeasuredStroke {
  readonly fill: SVGPathElement;
  pointAt(share: number): ToneStrokePoint;
}

export function createSpokenLines(wardrobe: Wardrobe): SpokenLines {
  let measured = new WeakMap<HTMLElement, MeasuredLine>();

  function lineOf(line: HTMLElement): MeasuredLine {
    const known = measured.get(line);
    if (known !== undefined) return known;
    const fresh = measure(line);
    measured.set(line, fresh);
    return fresh;
  }

  return {
    pose(line, now, times) {
      const { ball, strokes } = lineOf(line);
      const { at, share } = saidAt(now, times);
      wardrobe.toggle(line, "is-riding", true);
      for (const [index, { fill }] of strokes.entries()) {
        const filled = index < at ? 1 : index === at ? share : 0;
        wardrobe.attribute(fill, "stroke-dasharray", `${filled} 2`);
      }
      const place = strokes[Math.min(at, strokes.length - 1)]?.pointAt(share);
      if (place !== undefined)
        wardrobe.style(ball, "transform", `translate(${place.x}px,${place.y}px)`);
    },
    rest(line) {
      wardrobe.toggle(line, "is-riding", false);
    },
    forget() {
      measured = new WeakMap();
    },
  };
}

function measure(line: HTMLElement): MeasuredLine {
  const frame = line.getBoundingClientRect();
  const zoom = frame.width / line.offsetWidth || 1;
  const strokes = findAll<HTMLElement>(line, ".tone-sound").map((sound) => {
    const box = find<SVGSVGElement>(sound, "svg").getBoundingClientRect();
    const base = find<SVGPathElement>(sound, ".stroke-base");
    const length = base.getTotalLength();
    return {
      fill: find<SVGPathElement>(sound, ".stroke-fill"),
      pointAt(share: number) {
        const { x, y } = base.getPointAtLength(length * share);
        return {
          x: (box.left - frame.left + x * box.width) / zoom,
          y: (box.top - frame.top + y * box.height) / zoom,
        };
      },
    };
  });
  return { ball: find<HTMLElement>(line, ".voice-ball"), strokes };
}
