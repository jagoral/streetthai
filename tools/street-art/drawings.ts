import type { ThemeName } from "../../packages/ui/index.ts";
import drawGecko from "./drawings/gecko.js";
import streetThings from "./drawings/street-things.js";
import wall from "./drawings/wall.js";

/** The size a drawing is made for, in CSS pixels, and the limit of its file. */
export interface Size {
  readonly width: number;
  readonly height: number;
  readonly maxCompressedBytes: number;
}

export const formats = {
  tile: { width: 164, height: 112, maxCompressedBytes: 4_700 },
  wide: { width: 342, height: 168, maxCompressedBytes: 5_900 },
  "round-56": { width: 56, height: 56, maxCompressedBytes: 1_500 },
  "round-40": { width: 40, height: 40, maxCompressedBytes: 1_500 },
  "food-104": { width: 104, height: 88, maxCompressedBytes: 3_300 },
  "food-72": { width: 72, height: 64, maxCompressedBytes: 3_200 },
  "food-44": { width: 44, height: 40, maxCompressedBytes: 2_750 },
  "small-72": { width: 72, height: 64, maxCompressedBytes: 1_400 },
  "small-44": { width: 44, height: 40, maxCompressedBytes: 1_350 },
} as const satisfies Readonly<Record<string, Size>>;

export type Format = keyof typeof formats;

export const geckoPlaces = {
  wall: { width: 342, height: 262, maxCompressedBytes: 6_950 },
  "wall-small": { width: 342, height: 262, maxCompressedBytes: 6_700 },
  picture: { width: 56, height: 56, maxCompressedBytes: 2_800 },
  alone: { width: 240, height: 240, maxCompressedBytes: 5_350 },
} as const satisfies Readonly<Record<string, Size>>;

const wallThingSize = {
  width: 342,
  height: 262,
  maxCompressedBytes: 1_500,
} as const satisfies Size;

const streetThingSize = {
  width: 164,
  height: 112,
  maxCompressedBytes: 2_600,
} as const satisfies Size;

export const geckoMoods = ["asks", "sure", "wrong", "right", "asleep"] as const;

export interface Drawing {
  /** The name of its file, without the ending. */
  readonly file: string;
  /** What the app asks for: the picture, the place of the gecko, or the thing on his wall. */
  readonly name: string;
  /** The format of the picture, the mood of the gecko, or the thing in a scene. */
  readonly kind: string;
  /** The file it lies over, when it is only a thing that the story puts there. */
  readonly over?: string;
  readonly size: Size;
  /** The drawing as one whole `<svg>`. */
  readonly draw: (theme: ThemeName) => string;
}

export async function streetDrawings(): Promise<readonly Drawing[]> {
  const groups = Object.entries(formatsOfGroup).map(async ([group, its]) => {
    const { default: art }: ArtFile = await import(`./drawings/${group}.js`);
    return art.names.flatMap((name) =>
      (formatsOfVariant[`${group}/${name}`] ?? its).map((kind) => {
        const [formatWithoutWidth = ""] = kind.split("-");
        const { width } = formats[kind];
        return {
          file: `${group}-${name}-${kind}`,
          name: `${group}/${name}`,
          kind,
          size: formats[kind],
          draw: (theme: ThemeName) => art.draw({ name, format: formatWithoutWidth, theme, width }),
        };
      }),
    );
  });
  return (await Promise.all(groups)).flat();
}

/** What may stand on the wall behind the small gecko: each one a drawing of the whole wall with nothing but the thing. */
export function wallThingDrawings(): readonly Drawing[] {
  return wall.names.map((name) => ({
    file: `wall-${name}`,
    name,
    kind: "thing",
    over: "gecko-wall-small-asks",
    size: wallThingSize,
    draw: (theme) => wall.draw({ name, theme }),
  }));
}

/** What the story may put into a street scene: each one a drawing as large as its tile with nothing but the thing. */
export function streetThingDrawings(): readonly Drawing[] {
  return Object.entries(streetThings.names).flatMap(([scene, things]) => {
    const over = `${scene.replace("/", "-")}-tile`;
    return things.map((thing) => ({
      file: `${over}-${thing}`,
      name: scene,
      kind: thing,
      over,
      size: streetThingSize,
      draw: (theme: ThemeName) => streetThings.draw({ scene, name: thing, theme }),
    }));
  });
}

export async function allDrawings(): Promise<readonly Drawing[]> {
  return [
    ...(await streetDrawings()),
    ...streetThingDrawings(),
    ...geckoDrawings(),
    ...wallThingDrawings(),
  ];
}

export function geckoDrawings(): readonly Drawing[] {
  return Object.entries(geckoPlaces).flatMap(([place, size]) =>
    geckoMoods.map((mood) => ({
      file: `gecko-${place}-${mood}`,
      name: place,
      kind: mood,
      size,
      draw: (theme: ThemeName) => drawGecko({ place, mood, theme, size: size.width }),
    })),
  );
}

const scene = ["tile", "wide"] as const;

const formatsOfGroup: Readonly<Record<string, readonly Format[]>> = {
  ploy: scene,
  stall: scene,
  ride: scene,
  home: scene,
  visits: scene,
  trips: scene,
  profiles: ["round-56", "round-40"],
  food: ["food-104", "food-72", "food-44"],
  days: ["small-72", "small-44"],
};

const formatsOfVariant: Readonly<Record<string, readonly Format[]>> = {
  "ploy/lunch-two-not-spicy": ["tile"],
  "ploy/umbrellas": ["tile"],
  "stall/salt": ["tile"],
  "trips/bus-station": ["tile"],
};

interface ArtWish {
  readonly name: string;
  readonly format: string;
  readonly theme: ThemeName;
  readonly width: number;
}

interface Art {
  readonly names: readonly string[];
  readonly draw: (wish: ArtWish) => string;
}

interface ArtFile {
  readonly default: Art;
}
