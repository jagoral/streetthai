import { find } from "../film-error.ts";
import type { Scene } from "../frame.ts";
import { clamp, mix } from "../numbers.ts";
import { open, pinOf, pinTransform, show } from "../placing.ts";
import type { Studio } from "../studio.ts";

export function createFirstScreen(studio: Studio): Scene {
  const { page, room, shots, times, wardrobe, isStill } = studio;
  const scene = find<HTMLElement>(page, "#street-glass");
  const [title, line] = [find(scene, "h1"), find(scene, ".say")];
  const small = [find(scene, ".start-part"), find(scene, ".english")];
  const { stall } = times.moments;
  const sway = isStill ? () => {} : createSway(studio);
  return (frame) => {
    const { time, street } = frame;
    const pin = pinOf(room, shots.glass, street);
    const isLarge = room.isPhone ? time < 0.5 : pin.scale > 0.62;
    wardrobe.style(scene, "transform", pinTransform(pin));
    open(wardrobe, scene, pin.scale >= 0.07 && time <= stall[1]);
    for (const part of small) show(wardrobe, part, isLarge);
    for (const part of [title, line]) show(wardrobe, part, !room.isPhone || isLarge);
    wardrobe.toggle(scene, "is-printed", !isLarge);
    if (time < 1.3) sway(frame);
  };
}

function createSway({ springs, tea, visitor }: Studio): Scene {
  let before = { time: 0, speed: 0 };
  let place = 0;
  let count = 0;
  return ({ time, seconds }) => {
    const speed = (time - before.time) / seconds;
    springs.tilt.to = clamp((speed - before.speed) * -0.012, -0.05, 0.05) + visitor.tilt;
    before = { time, speed: mix(before.speed, speed, 0.25) };
    if (Math.abs(speed) <= 0.15) return;
    count += 1;
    if (count % 8 !== 0) return;
    place = (place + 0.618) % 1;
    tea.push(62 + place * 76, clamp(speed, -3, 3) * 2.4);
  };
}
