import { createSmallRoad } from "../acts.ts";
import { seenAt } from "../camera.ts";
import { find } from "../film-error.ts";
import type { Scene } from "../frame.ts";
import { clamp, mix, passed } from "../numbers.ts";
import { fade, open, setTransform, show } from "../placing.ts";
import { vehicleSize } from "../road.ts";
import { timesOf } from "../said-lines.ts";
import type { SpokenLines } from "../spoken-lines.ts";
import type { Studio } from "../studio.ts";
import { createHedge } from "./hedge.ts";
import { createRoadWords } from "./road-words.ts";

export function createRideScene(studio: Studio, lines: SpokenLines): Scene {
  const { page, world, room, road, shots, times, wardrobe, voice } = studio;
  const { isPhone } = room;
  const { stall, load, ride } = times.moments;
  const scene = find<HTMLElement>(page, "#street-ride");
  const [title, button] = [find(scene, "h2"), find<HTMLElement>(scene, "#street-road")];
  const sentence = ["#street-words", "#street-road-line", "#street-road-means"].map((id) =>
    find(world, id),
  );
  const pin = find(world, "#street-pin");
  const pinTop = road.groundAt(road.pin) + 14;
  const talksFrom = ride[0] - (isPhone ? 0.1 : 0.2);
  const liftWords = createRoadWords(studio, talksFrom);
  const rideSmall = createSmallRide(studio, lines);
  const drawHedge = isPhone ? createHedge(studio) : () => {};
  wardrobe.style(button, "transform", "");
  return (frame) => {
    const { time, street, isStreetSeen } = frame;
    drawHedge(frame);
    open(wardrobe, scene, isStreetSeen && time >= load && time <= ride[1] + 0.1);
    if (!isStreetSeen) return;
    const isOver = passed(time, ride[1] - 0.005, ride[1] + 0.065);
    for (const part of sentence) fade(part, 1 - isOver);
    setTransform(
      pin,
      `translate(${road.pin} ${pinTop.toFixed(1)}) scale(${(6.2 * (1 - isOver)).toFixed(3)}) translate(-104 9)`,
    );
    if (time <= stall[1]) return;
    const vehicle = shots.vehicleAt(time);
    const lifted = liftWords(frame, vehicle);
    const isTalked = time > talksFrom && time < ride[1] + 0.012;
    for (const part of [title, button]) show(wardrobe, part, isTalked);
    if (isPhone) {
      if (voice.said?.act !== "road") rideSmall(vehicle + 60 * vehicleSize);
      return;
    }
    const seen = seenAt(room, street);
    const left = Math.max(seen.left(road.start), 0);
    const top = seen.top(road.base - 1.1 * road.size - lifted);
    const place = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px) translateY(-100%)`;
    wardrobe.style(button, "transform", place);
  };
}

function createSmallRide(
  { page, road, street, wardrobe }: Studio,
  lines: SpokenLines,
): (front: number) => void {
  const line = find<HTMLElement>(page, "#street-road .tone-line");
  const small = createSmallRoad(page, wardrobe);
  const times = timesOf(street.lines.stop.said);
  return (front) => {
    const at = road.strokes.findLastIndex(({ start }) => front >= start);
    const stroke = road.strokes[at];
    if (stroke === undefined) {
      small.light(Number.NEGATIVE_INFINITY, times);
      lines.rest(line);
      return;
    }
    const share = clamp((front - stroke.start) / stroke.width);
    const now = mix(times.starts[at] ?? 0, times.ends[at] ?? 0, share);
    small.light(now, times);
    lines.pose(line, now, times);
  };
}
