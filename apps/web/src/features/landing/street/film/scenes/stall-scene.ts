import { seenAt } from "../camera.ts";
import { find } from "../film-error.ts";
import type { Scene } from "../frame.ts";
import { clamp, passed, soft } from "../numbers.ts";
import { open, pinOf, pinTransform, setTransform, show, turn } from "../placing.ts";
import { cart } from "../street-places.ts";
import type { Studio } from "../studio.ts";

export function createStallScene(studio: Studio): Scene {
  const { page, world, room, shots, times, wardrobe, voice } = studio;
  const { stall, load } = times.moments;
  const scene = find<HTMLElement>(page, "#street-stall");
  const [say, title] = [find(scene, ".say"), find<HTMLElement>(scene, "h2")];
  const line = find<HTMLElement>(say, ".tone-line");
  const arm = find(world, "#street-cat-wave");
  const rightEnd = [find(world, "#street-right-post"), find(world, "#street-right-end")];
  writeOnCart(studio, title);
  return ({ time, street, isStreetSeen }) => {
    if (!isStreetSeen) return open(wardrobe, scene, false);
    if (!room.isPhone) {
      const out = 130 * soft(clamp((street.zoom / room.unit - 1.9) / 1.6));
      for (const part of rightEnd) setTransform(part, `translate(${out.toFixed(1)} 0)`);
    }
    wardrobe.style(scene, "transform", pinTransform(pinOf(room, shots.stall, street)));
    open(wardrobe, scene, time >= 1.2 && time <= stall[1] + 0.1);
    show(wardrobe, say, time > stall[0] - 0.045 && time < stall[1] + 0.03);
    show(wardrobe, title, time > stall[0] - 0.025 && time < stall[1] + 0.03);
    voice.rideAt(line, passed(time, stall[0] + 0.02, stall[0] + 0.37));
    const hello = passed(time, stall[0] - 0.36, stall[0] + 0.1);
    const goodbye = passed(time, stall[1] + 0.08, load + 0.06);
    const wave = (hello + goodbye) * Math.PI;
    turn(arm, Math.sin(wave * 5) * 13 * Math.sin(wave), "-13 25");
  };
}

function writeOnCart({ room, shots, wardrobe }: Studio, title: HTMLElement): void {
  const seen = seenAt(room, shots.stall);
  wardrobe.style(title, "left", `${seen.left(72)}px`);
  wardrobe.style(title, "top", `${seen.top(cart.top + 170)}px`);
  wardrobe.style(title, "font-size", `${(room.isPhone ? 67 : 62) * shots.stall.zoom}px`);
}
