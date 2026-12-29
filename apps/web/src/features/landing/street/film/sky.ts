import { written, type Light } from "./light.ts";
import type { SceneMap } from "./scene-map.ts";
import type { Track } from "./tracks.ts";

export function drawSky({ samples }: SceneMap, light: Light): readonly Track[] {
  const hours: Hour[] = [];
  for (const { at, time } of samples.filter((_, index) => index % 3 === 0)) {
    const colour = written(light.skyAt(time));
    if (hours.at(-1)?.colour !== colour) hours.push({ at, colour });
  }
  return hours.map(({ at, colour }, index) => {
    const element = document.createElement("div");
    element.className = "sky";
    element.style.backgroundColor = colour;
    const before = samples.findLast((sample) => sample.at < at - 0.05)?.at ?? 0;
    const lies = { x: 0, y: 0, turn: 0, scale: 1 };
    const frames =
      index === 0
        ? [{ at: 0, ...lies, opacity: 1 }]
        : [
            { at: before, ...lies, opacity: 0 },
            { at, ...lies, opacity: 1 },
          ];
    return { element, frames };
  });
}

interface Hour {
  readonly at: number;
  readonly colour: string;
}
