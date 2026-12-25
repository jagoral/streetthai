/** The lights of the lane, in the order of their pictures. Each word lights the thing that it names. */
export const streetLights = [
  "ball",
  "spoons",
  "rice",
  "umbrella",
  "cart-front",
  "tube",
  "table",
  "ground",
  "cat",
  "stools",
  "bulb",
  "gate",
  "case",
  "shutter",
  "window",
  "basil",
  "pork",
  "eggs",
  "flame",
  "plate",
  "lamp",
  "cart",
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
  /** How much of its own colours the thing keeps in the light of a tone, 0 to 1. */
  readonly own: number;
  /** How bright its word makes it. */
  readonly gain: number;
}

export type Colour = readonly [red: number, green: number, blue: number];

const warm: Colour = [1, 0.72, 0.43];

/** A thing glows a little after its word. The lamps of the polite words stay on. */
const thing: StreetLamp = { rest: 0.16, colour: warm, pool: 1, reach: 0.1, own: 0.3, gain: 1 };

export const streetLamps: Readonly<Record<StreetLight, StreetLamp>> = {
  ball: { ...thing, rest: 0, colour: [1, 0.1, 0.12], reach: 0.19, own: 0 },
  spoons: { ...thing, rest: 0.22, reach: 0.045, own: 0.1, gain: 1.1 },
  rice: { ...thing, rest: 0.36, reach: 0.06, own: 0.05, gain: 1.15 },
  umbrella: { ...thing, reach: 0.17, own: 0.1 },
  "cart-front": { ...thing, rest: 0.05, reach: 0.12, own: 0.1 },
  tube: { ...thing, rest: 0.85, colour: [0.8, 1, 0.98], pool: 0.4, reach: 0.18, own: 0.1 },
  table: { ...thing, rest: 0.18, reach: 0.12 },
  ground: { ...thing, rest: 0.08, reach: 0.14, own: 0 },
  cat: { ...thing, rest: 0.36, reach: 0.12, own: 0.72, gain: 0.72 },
  stools: { ...thing, rest: 0.18, reach: 0.11 },
  bulb: { ...thing, rest: 0.75, colour: [1, 0.64, 0.31], pool: 0.4, reach: 0.18, own: 0.1 },
  gate: { ...thing, rest: 0.14, reach: 0.14, own: 0.1 },
  case: { ...thing, rest: 0.45, colour: [1, 0.93, 0.82], pool: 0.8, reach: 0.13 },
  shutter: { ...thing, rest: 0.14, reach: 0.14, own: 0.1 },
  window: { ...thing, rest: 0.8, colour: [1, 0.7, 0.36], pool: 0.3, reach: 0.16, own: 0.1 },
  basil: { ...thing, rest: 0.3, reach: 0.08, own: 0.12, gain: 1.7 },
  pork: { ...thing, rest: 0.3, reach: 0.07, own: 0.12, gain: 1.6 },
  eggs: { ...thing, rest: 0.34, reach: 0.085, own: 0.12, gain: 1.5 },
  flame: { ...thing, rest: 0, colour: [1, 0.5, 0.16], pool: 0 },
  plate: { ...thing, rest: 0.8, reach: 0.13, own: 0.5 },
  lamp: { ...thing, rest: 0.55, colour: [1, 0.78, 0.5], pool: 0.3, reach: 0.18, own: 0.1 },
  cart: { ...thing, rest: 0.08, reach: 0.15 },
  apron: { ...thing, rest: 0.34, reach: 0.1, own: 0.4 },
  lane: { ...thing, rest: 0.9, colour: [1, 0.74, 0.45], pool: 0, own: 0.1 },
};
