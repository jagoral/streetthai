import { find, findAll, needed } from "../film-error.ts";
import type { Frame } from "../frame.ts";
import { clamp, mix, soft } from "../numbers.ts";
import { setAttributeIfChanged, setTransform } from "../placing.ts";
import type { RoadWord } from "../road.ts";
import type { Studio } from "../studio.ts";

export function createRoadWords(
  { world, room, road, times }: Studio,
  talksFrom: number,
): (frame: Frame, vehicle: number) => number {
  const { isPhone, unit } = room;
  const meanings = find(world, "#street-road-means");
  const labels = findAll(meanings, "text");
  const words = findAll(world, ".word-up").map((group, index) => ({
    group,
    inner: find(group, "g"),
    word: needed(road.words[index], "a word of the road"),
    label: needed(labels[index], "a meaning on the road"),
  }));
  const standsFrom = times.moments.load + 0.16;
  const lowest = 0.475 * road.steepness * road.size;
  return ({ time, street, wholeRide }, vehicle) => {
    const size = Math.max(mix(20, 16, wholeRide) * unit, 11.5) / street.zoom;
    const under = road.half + ((isPhone ? 12 : 10) * unit) / street.zoom + size * 0.8;
    setAttributeIfChanged(meanings, "font-size", size.toFixed(1));
    let lifted = 0;
    for (const [index, { group, inner, word, label }] of words.entries()) {
      const rise = riseOf(word, vehicle);
      if (index < 2) lifted = Math.max(lifted, rise);
      group.classList.toggle("up", time > standsFrom);
      setTransform(inner, `translate(0 ${(-rise).toFixed(1)})`);
      setAttributeIfChanged(label, "y", ((isPhone ? word.low : lowest) + under).toFixed(1));
      label.classList.toggle("is-away", time < talksFrom);
    }
    return lifted;
  };
}

function riseOf({ parts }: RoadWord, vehicle: number): number {
  return Math.max(
    ...parts.map(({ x, width, lift }) => {
      const comes = soft(clamp((vehicle + 767 - x) / 330));
      const goes = soft(clamp((x + width + 318 - vehicle) / 200));
      return lift * comes * goes;
    }),
  );
}
