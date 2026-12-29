import { designTokens } from "@streetthai/ui";
import { clamp, mix, passed, soft, travelled } from "./numbers.ts";
import type { Moments } from "./times.ts";

export interface Light {
  hourAt(time: number): number;
  skyAt(time: number): Colour;
  inkAt(time: number): Colour;
}

export type Colour = readonly [red: number, green: number, blue: number];

export function lightOf({ ride, driver, far, near, door }: Moments): Light {
  const day = ramp([
    [0, color.background],
    [ride[1], color.background],
    [driver[0], paleSky],
    [driver[1] + 0.1, paleSky],
    [far[0], color.secondary],
  ]);
  const hourAt = (time: number) => {
    if (time <= far[1]) return hours.day;
    if (time <= near[1]) return inSteps(travelled(passed(time, far[1], near[0])));
    return hours.evening + inSteps(passed(time, near[1], door[0] + 0.02));
  };
  return {
    hourAt,
    skyAt: (time) => (time <= far[1] ? day(time) : evening(hourAt(time))),
    inkAt: (time) => ink(hourAt(time)),
  };
}

export function inkPerCent(hour: number): number {
  return Math.round(hour <= hours.evening ? hour * 27 : mix(27, 84, hour - hours.evening));
}

export function written(colour: Colour): string {
  return `rgb(${colour.join()})`;
}

export function contrastLuminance([red, green, blue]: Colour): number {
  return 0.05 + 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

export function darker(colour: Colour, share: number): Colour {
  const [red, green, blue] = colour;
  return [Math.round(red * share), Math.round(green * share), Math.round(blue * share)];
}

export function blended(from: Colour, to: Colour, share: number): Colour {
  return [
    Math.round(mix(from[0], to[0], share)),
    Math.round(mix(from[1], to[1], share)),
    Math.round(mix(from[2], to[2], share)),
  ];
}

function linear(value: number): number {
  const share = value / 255;
  return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
}

type Step = readonly [at: number, hex: string];

function ramp(steps: readonly Step[]): (at: number) => Colour {
  const colours = steps.map(([at, hex]) => ({ at, colour: colourOf(hex) }));
  return (at) => {
    const next = colours.findIndex((step) => step.at >= at);
    const after = colours[next === -1 ? colours.length - 1 : Math.max(1, next)];
    const before = colours[(next === -1 ? colours.length : Math.max(1, next)) - 1];
    if (after === undefined || before === undefined) return [0, 0, 0];
    return blended(
      before.colour,
      after.colour,
      clamp((at - before.at) / (after.at - before.at || 1)),
    );
  };
}

export function colourOf(hex: string): Colour {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function inSteps(share: number): number {
  const place = share * 4;
  const step = Math.floor(place);
  return Math.min(1, (step + soft(passed(place - step, 0.72, 1))) / 4);
}

const { color } = designTokens.light;

const hours = { day: 0, evening: 1, night: 2 } as const;

const paleSky = "#e0e9f5";

const blueHour = "#6f93c4";

const evening = ramp([
  [hours.day, color.secondary],
  [0.25, "#cdd9ec"],
  [0.5, "#bdcde7"],
  [0.75, "#adc1e1"],
  [hours.evening, "#9db5dc"],
  [1.25, "#7d98c6"],
  [1.5, "#4f6f9e"],
  [1.75, "#2b4a76"],
  [hours.night, color.foreground],
]);

const ink = ramp([
  [hours.day, blueHour],
  [1.25, blueHour],
  [hours.night, color.foreground],
]);
