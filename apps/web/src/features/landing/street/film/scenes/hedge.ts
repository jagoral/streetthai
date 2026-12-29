import { find, findAll } from "../film-error.ts";
import type { Scene } from "../frame.ts";
import { passed, travelled } from "../numbers.ts";
import { hedgeRepeatWidth } from "../pictures/hedge-picture.ts";
import { see, setTransform } from "../placing.ts";
import type { Studio } from "../studio.ts";

export function createHedge({ page, room, road, times }: Studio): Scene {
  const { height, unit, isLow } = room;
  const { stall, ride, driver } = times.moments;
  const hedge = find(page, "#street-hedge");
  const rows = findAll(hedge, "[data-speed]").map((row) => ({
    row,
    speed: Number(row.dataset["speed"]),
  }));
  return ({ time, street }) => {
    const up = passed(time, stall[1] + 0.1, ride[0]);
    const off = passed(time, ride[1] - 0.02, driver[0] - 0.1);
    const isSeen = up > 0 && off < 1;
    see(hedge, isSeen);
    if (!isSeen) return;
    for (const [index, { row, speed }] of rows.entries()) {
      const way = ((street.x - road.start) * street.zoom * speed) / unit;
      const left = (((way % hedgeRepeatWidth) + hedgeRepeatWidth) % hedgeRepeatWidth) * unit;
      const sinks = (1 - travelled(up)) * 170 + travelled(off) * (190 + index * 40);
      const top = height + (sinks - (isLow ? 62 : 120)) * unit;
      setTransform(
        row,
        `translate(${(-left).toFixed(1)} ${top.toFixed(1)}) scale(${unit.toFixed(3)})`,
      );
    }
  };
}
