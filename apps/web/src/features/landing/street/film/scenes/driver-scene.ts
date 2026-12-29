import { find } from "../film-error.ts";
import type { Scene } from "../frame.ts";
import { passed } from "../numbers.ts";
import { open, pinOf, pinTransform, show } from "../placing.ts";
import type { Studio } from "../studio.ts";

export function createDriverScene({ page, room, shots, times, wardrobe, voice }: Studio): Scene {
  const { ride, driver } = times.moments;
  const scene = find<HTMLElement>(page, "#street-driver");
  const say = find(scene, ".say");
  const line = find<HTMLElement>(say, ".tone-line");
  return ({ time, street }) => {
    wardrobe.style(scene, "transform", pinTransform(pinOf(room, shots.driver, street)));
    open(wardrobe, scene, time >= ride[1] && time <= driver[1] + 0.03);
    show(wardrobe, say, time > driver[0] - 0.1 && time < driver[1] - 0.05);
    voice.rideAt(line, passed(time, driver[0] + 0.02, driver[1] - 0.1));
  };
}
