import { find, findAll } from "./film-error.ts";
import { setAttributeIfChanged, setTransform } from "./placing.ts";
import { saidAt, type DrawnStroke, type VoiceTimes } from "./tone-stroke.ts";

export interface DrawnLine {
  pose(now: number, times: VoiceTimes): void;
  rest(): void;
}

export function createDrawnLine(group: SVGElement, strokes: readonly DrawnStroke[]): DrawnLine {
  const fills = findAll(group, ".stroke-fill");
  const ball = find(group, ".dball");
  return {
    pose(now, times) {
      const { at, share } = saidAt(now, times);
      group.classList.add("riding");
      for (const [index, fill] of fills.entries()) {
        setAttributeIfChanged(
          fill,
          "stroke-dasharray",
          `${index < at ? 1 : index === at ? share : 0} 2`,
        );
        fill.style.visibility = index > at ? "hidden" : "";
      }
      const place = strokes[at]?.pointAt(share);
      if (place !== undefined)
        setTransform(ball, `translate(${place.x.toFixed(2)} ${place.y.toFixed(2)})`);
    },
    rest() {
      group.classList.remove("riding");
    },
  };
}
