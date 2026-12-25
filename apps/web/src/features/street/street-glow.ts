import { toneStrokePoint, type Tone } from "@streetthai/ui";
import { streetLamps, streetLights, type Colour, type StreetLight } from "./street-lights.ts";
import type { StreetLine } from "./street-talk.ts";

/** One light on one frame. */
export interface Glow {
  level: number;
  colour: Colour;
  /** How much of it is only a pool around its thing, 0 to 1. */
  pool: number;
  /** How far the voice has moved the pool from its thing, in heights of the picture, down is more. */
  lift: number;
  /** 0 while the light has failed, 1 otherwise. */
  power: number;
}

/** What sounds on this frame: the line, where its voice is in seconds, and how loud it is, 0 to 1. */
export interface Sounding {
  readonly line: StreetLine;
  readonly at: number;
  readonly loudness: number;
  /** Which word sounds, when it is not the whole line. */
  readonly part?: LinePart;
}

/** From where to where in the clip, in seconds. */
export interface LinePart {
  readonly from: number;
  readonly to: number;
}

/** The lights of the lane, moved on by each frame. */
export interface StreetGlow {
  readonly glows: ReadonlyMap<StreetLight, Glow>;
  /** `seconds` since the last frame. */
  step(seconds: number, sounding: Sounding | undefined): void;
  /** How bright everything that was said stays, 0 to 1. */
  dimTo(level: number): void;
  /** Lets a light burn at `level` until it is let go with 0, as the flame does while the food cooks. */
  hold(light: StreetLight, level: number): void;
  /** Forgets one line: its things go dark again. */
  forget(line: StreetLine): void;
  /** Forgets every line. The lane goes dark. */
  darken(): void;
}

export interface StreetGlowOptions {
  /** Whether light may travel. Without it, light only comes and goes. */
  readonly moves: boolean;
}

/** The colours of the tones as light. They are the dark theme's, a little deeper, so that lit things keep them. */
const toneLight: Readonly<Record<Tone, Colour>> = {
  mid: [0.95, 0.95, 1],
  low: [0.2, 0.4, 1.25],
  falling: [1.25, 0.47, 0.05],
  high: [0.16, 0.95, 0.32],
  rising: [1, 0.2, 0.66],
};

/**
 * While a syllable sounds, its light has the colour and the loudness of the voice, and its pool goes the way
 * of the tone: a rising tone dips and climbs, a falling tone drops. After it, the light calms down to the
 * colour of its lamp.
 */
export function createStreetGlow({ moves }: StreetGlowOptions): StreetGlow {
  const glows = new Map<StreetLight, Glow>(
    streetLights.map((light) => [
      light,
      {
        level: 0,
        colour: streetLamps[light].colour,
        pool: streetLamps[light].pool,
        lift: 0,
        power: 1,
      },
    ]),
  );
  const said = new Set<StreetLight>();
  const held = new Map<StreetLight, number>();
  let dim = 1;
  let dimTarget = 1;

  return {
    glows,
    step(seconds, sounding) {
      dim += (dimTarget - dim) * eased(seconds, 3.2);
      const syllable = sounding?.line.syllables.find(
        ({ from, to }) => sounding.at >= from && sounding.at < to,
      );
      for (const [light, glow] of glows) {
        const lamp = streetLamps[light];
        if (syllable?.light === light && sounding !== undefined) {
          said.add(light);
          const { from, to, tone } = syllable;
          const progress = (sounding.at - from) / Math.max(0.01, to - from);
          const loud = (0.6 + 0.85 * sounding.loudness) * lamp.gain;
          glow.level += (loud - glow.level) * eased(seconds, loud > glow.level ? 70 : 14);
          glow.colour = mixed(
            glow.colour,
            mixed(toneLight[tone], white, lamp.own),
            eased(seconds, 60),
          );
          glow.pool = lamp.pool;
          glow.lift = moves ? (toneStrokePoint(tone, progress).y - 0.52) * travel : 0;
          continue;
        }
        const rest = Math.max(held.get(light) ?? 0, said.has(light) ? lamp.rest * dim : 0);
        glow.level += (rest - glow.level) * eased(seconds, 4.2);
        glow.colour = mixed(glow.colour, lamp.colour, eased(seconds, 2.8));
        glow.pool += (0 - glow.pool) * eased(seconds, 2.2);
        glow.lift += (0 - glow.lift) * eased(seconds, 5);
      }
    },
    dimTo(level) {
      dimTarget = level;
    },
    hold(light, level) {
      held.set(light, level);
    },
    forget(line) {
      for (const { light } of line.syllables) said.delete(light);
    },
    darken() {
      said.clear();
      held.clear();
      dimTarget = 1;
    },
  };
}

/** How far a tone moves its light, in heights of the picture. */
const travel = 0.14;

const white: Colour = [1, 0.96, 0.9];

/** The share of the way to go in `seconds`, the same on fast and slow screens. */
function eased(seconds: number, speed: number): number {
  return 1 - Math.exp(-seconds * speed);
}

function mixed(from: Colour, to: Colour, share: number): Colour {
  const at = (a: number, b: number) => a + (b - a) * share;
  return [at(from[0], to[0]), at(from[1], to[1]), at(from[2], to[2])];
}
