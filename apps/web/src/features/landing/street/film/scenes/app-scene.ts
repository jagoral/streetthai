import { find } from "../film-error.ts";
import type { Scene } from "../frame.ts";
import { passed } from "../numbers.ts";
import { appTargets } from "../pictures/app-picture.ts";
import { open, see, setTransform, show } from "../placing.ts";
import { appPlaceAt, type AppPlace, type AppWay } from "../app-places.ts";
import type { Studio } from "../studio.ts";

export function createAppScene(studio: Studio): Scene {
  const { page, room, shots, times, wardrobe, voice } = studio;
  const { isPhone } = room;
  const { app, stall } = times.moments;
  const scene = find<HTMLElement>(page, "#street-app");
  const [phone, why] = [find(page, "#street-phone"), find(scene, ".why")];
  const line = find<HTMLElement>(scene, '[data-part="order"] .tone-line');
  const moveButtons = createButtons(studio);
  const way: AppWay = {
    arrival: isPhone ? [0.48, 0.96] : [0.54, 1.05],
    leave: [app[1], stall[0] - 0.1],
  };
  return ({ time }) => {
    const isOn = time > way.arrival[0] && time < way.leave[1];
    see(phone, isOn);
    open(wardrobe, scene, isOn && time >= 0.8);
    const isTold = time > app[0] - (isPhone ? 0.14 : 0.05) && time < app[1] + (isPhone ? 0 : 0.02);
    show(wardrobe, why, isTold);
    open(wardrobe, why, time <= app[1] + 0.1);
    voice.rideAt(line, isOn ? passed(time, 1.05, 1.4) : 0);
    if (!isOn) return;
    const place = appPlaceAt(shots.app, time, way);
    const { x, y, scale, turn } = place;
    setTransform(
      phone,
      `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(2)}) scale(${scale.toFixed(4)}) translate(-195 -422)`,
    );
    moveButtons(place);
  };
}

function createButtons({ page, room, shots, wardrobe }: Studio): (place: AppPlace) => void {
  const { isPhone, height } = room;
  const [, inside] = shots.app;
  const bottomOf = (y: number) => inside.y + (y - 422) * inside.scale;
  const { phrase, order, sure, percent } = appTargets;
  const isBelow = isPhone && bottomOf(order.y + order.height) > height;
  const targets = { order: isBelow ? phrase : order, sure, percent };
  const buttons = Object.entries(targets).map(([part, target]) => {
    const button = find<HTMLElement>(page, `#street-app [data-part="${part}"]`);
    const isHidden = isPhone && bottomOf(target.y + target.height) > height;
    wardrobe.style(button, "border-radius", target === phrase ? "24px" : "");
    wardrobe.style(button, "display", isHidden ? "none" : "");
    return { button, target };
  });
  return ({ x, y, scale }) => {
    for (const { button, target } of buttons) {
      wardrobe.style(button, "left", px(x + (target.x - 195) * scale));
      wardrobe.style(button, "top", px(y + (target.y - 422) * scale));
      wardrobe.style(button, "width", px(target.width * scale));
      wardrobe.style(button, "height", px(target.height * scale));
    }
  };
}

function px(value: number): string {
  return `${value.toFixed(1)}px`;
}
