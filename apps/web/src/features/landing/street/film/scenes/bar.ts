import { designTokens } from "@streetthai/ui";
import { seenAt } from "../camera.ts";
import { find } from "../film-error.ts";
import type { Frame, Scene } from "../frame.ts";
import { colourOf, darker, contrastLuminance, written } from "../light.ts";
import { clamp, passed, soft } from "../numbers.ts";
import { pinOf } from "../placing.ts";
import { cart } from "../street-places.ts";
import type { Studio } from "../studio.ts";

export const whiteReadsBetterBelow = 0.229;

export interface BarOptions {
  readonly filmEnd: number;
}

export function createBar(studio: Studio, { filmEnd }: BarOptions): Scene {
  const { page, room, shots, times, light, wardrobe, isStill } = studio;
  const { near, end } = times.moments;
  const bar = find<HTMLElement>(page, "#street-bar");
  const logo = find<HTMLElement>(bar, ".logo");
  const smallStart = find(bar, ".small-start");
  const scenes = ["#street-door", "#street-lights", "#street-end"].map((id) => find(page, id));
  const isDark = times.moments.door[0] - 0.22;
  const endButton = bottomOf(find<HTMLElement>(page, "#street-end .start"));
  const gapAt = isStill || room.isPhone ? () => far : createGap(studio, logo);
  return (frame) => {
    const { time, street } = frame;
    const sky = light.skyAt(time);
    const lit = contrastLuminance(sky);
    const isNight = time > near[1] && lit < whiteReadsBetterBelow;
    const gap = gapAt(frame);
    wardrobe.style(logo, "opacity", passed(gap, 4, 14).toFixed(2));
    wardrobe.toggle(logo, "wait", gap < 4);
    wardrobe.style(logo, "color", time > near[1] ? inkOn(lit, isNight) : "");

    const scroll = window.scrollY;
    const isBelow = scroll > filmEnd + endButton;
    const isLeaving = !isBelow && scroll > filmEnd + 6;
    const isLast = !isBelow && time > end - 0.5;
    const isFirst = room.isPhone ? time < 0.5 : pinOf(room, shots.glass, street).scale > 0.62;
    const veil = room.isPhone && !isNight ? passed(time, 0.02, 0.1) : 0;
    const ground = written(sky);
    const halfGround = `color-mix(in srgb,${ground} ${(veil * 100).toFixed(1)}%,transparent)`;
    wardrobe.style(bar, "--lead", (1 - soft(passed(time, 0.05, 0.45))).toFixed(3));
    wardrobe.style(
      bar,
      "--ground",
      isBelow ? "var(--background)" : veil > 0 && veil < 1 ? halfGround : ground,
    );
    wardrobe.toggle(bar, "solid", isBelow || isLeaving || veil > 0);
    wardrobe.toggle(bar, "dark", isNight && !isBelow);
    wardrobe.toggle(smallStart, "is-away", isFirst || isLast);
    for (const scene of scenes) wardrobe.toggle(scene, "dark", time > isDark);
  };
}

const far = 99;

const ink = colourOf(designTokens.light.color.foreground);

export function inkOn(lit: number, isNight: boolean): string {
  if (isNight) return lit > 0.2 ? "#ffffff" : "";
  return written(darker(ink, clamp((lit / 4.65 - 0.05) / 0.0264) ** 0.62));
}

function createGap({ room, road, times, street: { sign } }: Studio, logo: HTMLElement) {
  const { app, ride } = times.moments;
  const middle = (logo.parentElement?.offsetHeight ?? 0) / 2;
  const left = 80 * room.unit;
  const place = { left, right: left + logo.offsetWidth, top: middle - 13, bottom: middle + 13 };
  const always: readonly Box[] = [
    { left: -51, right: 951, top: cart.eave - 202, bottom: cart.eave + 52 },
    ...(sign === undefined ? [] : [{ left: 528, right: 852, top: cart.eave, bottom: -660 }]),
  ];
  const words = road.words.map(({ start, end }): Box => ({
    left: start,
    right: end,
    top: road.base - 1.15 * road.size,
    bottom: road.base + 0.3 * road.size,
  }));
  return ({ time, street, isStreetSeen }: Frame): number => {
    if (time < app[1] || !isStreetSeen) return far;
    const seen = seenAt(room, street);
    const things = time < ride[1] + 0.065 ? [...always, ...words] : always;
    return Math.min(
      ...things.map((thing) =>
        Math.max(
          seen.left(thing.left) - place.right,
          place.left - seen.left(thing.right),
          seen.top(thing.top) - place.bottom,
          place.top - seen.top(thing.bottom),
        ),
      ),
    );
  };
}

interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

function bottomOf(button: HTMLElement): number {
  const parent = button.offsetParent;
  const above = parent instanceof HTMLElement ? parent.offsetTop : 0;
  return above + button.offsetTop + button.offsetHeight;
}
