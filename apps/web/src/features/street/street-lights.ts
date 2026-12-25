/**
 * The lights of the lane, in the order of their pictures. A word that names a thing lights that thing. A small
 * word only leaves a faint glow, and a polite word switches on a lamp.
 */
export const streetLights = [
  "ball",
  "spoon",
  "tube",
  "table",
  "ground",
  "cat",
  "stools",
  "bulb",
  "case",
  "window",
  "basil",
  "pork",
  "eggs",
  "flame",
  "plate",
  "lamp",
  "apron",
  "lane",
] as const;

export type StreetLight = (typeof streetLights)[number];

/** How a light stays once its word is over, and its own colour, as the lamp in the lane has it. */
export interface StreetLamp {
  readonly rest: number;
  readonly colour: Colour;
  /** 1 for a pool around the thing while its word sounds, 0 for the whole picture of the light. */
  readonly pool: number;
  /** How far the pool reaches, in heights of the picture. */
  readonly reach: number;
  /** How much its light keeps the colour of its lamp beside the colour of the tone, 0 to 1. */
  readonly own: number;
  /** How bright its word makes it. */
  readonly gain: number;
}

export type Colour = readonly [red: number, green: number, blue: number];

const warm: Colour = [1, 0.72, 0.43];

/** A thing glows a little after its word. */
const thing: StreetLamp = { rest: 0.3, colour: warm, pool: 1, reach: 0.08, own: 0.12, gain: 1.5 };

/** What a small word leaves: a glow on something quiet, which nobody takes for the meaning. */
const faint: StreetLamp = { rest: 0.1, colour: warm, pool: 1, reach: 0.12, own: 0.55, gain: 0.24 };

/** The lamps of the polite words stay on. They keep their own colour, with a touch of the tone. */
const lamp: StreetLamp = { rest: 0.8, colour: warm, pool: 0.3, reach: 0.18, own: 0.8, gain: 0.8 };

export const streetLamps: Readonly<Record<StreetLight, StreetLamp>> = {
  ball: { ...thing, rest: 0, colour: [1, 0.1, 0.12], reach: 0.19, own: 0 },
  spoon: { ...thing, rest: 0.14, reach: 0.05, gain: 0.62 },
  tube: { ...lamp, rest: 0.85, colour: [0.8, 1, 0.98] },
  table: { ...faint, rest: 0.18 },
  ground: { ...faint, rest: 0.08, reach: 0.14 },
  cat: { ...thing, colour: [1, 0.9, 0.78], rest: 0.36, reach: 0.12, own: 0.72, gain: 0.72 },
  stools: { ...faint, rest: 0.18 },
  bulb: { ...lamp, rest: 0.75, colour: [1, 0.64, 0.31] },
  case: {
    ...thing,
    rest: 0.45,
    colour: [1, 0.93, 0.82],
    pool: 0.8,
    reach: 0.13,
    own: 0.5,
    gain: 0.9,
  },
  window: { ...lamp, colour: [1, 0.7, 0.36] },
  basil: thing,
  pork: { ...thing, reach: 0.07 },
  eggs: { ...thing, rest: 0.34, reach: 0.085 },
  flame: { ...thing, rest: 0, colour: [1, 0.5, 0.16], pool: 0, own: 0.94, gain: 0.8 },
  plate: { ...thing, rest: 0.6, reach: 0.11, own: 0.3, gain: 0.95 },
  lamp: { ...lamp, rest: 0.55, colour: [1, 0.78, 0.5] },
  apron: { ...thing, rest: 0.34, reach: 0.1, own: 0.5, gain: 1.1 },
  lane: { ...lamp, rest: 0.9, colour: [1, 0.74, 0.45], pool: 0 },
};
