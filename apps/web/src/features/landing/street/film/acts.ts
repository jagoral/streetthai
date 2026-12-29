import { find, findAll } from "./film-error.ts";
import type { DrawnLine } from "./drawn-line.ts";
import type { Faces } from "./faces.ts";
import { mix, passed } from "./numbers.ts";
import { openness, type ShownLine } from "./said-lines.ts";
import type { Tea } from "./tea.ts";
import type { VoiceTimes } from "./tone-stroke.ts";
import type { Wardrobe } from "./wardrobe.ts";

export type ActName = "glass" | "app" | "road" | "cat" | "dog" | "bee" | "you";

export interface Act {
  at(now: number, line: ShownLine): void;
  rest(): void;
}

export type Acts = Readonly<Record<ActName, Act>>;

export interface ActsOptions {
  readonly page: HTMLElement;
  readonly wardrobe: Wardrobe;
  readonly faces: Faces;
  readonly tea: Tea;
  readonly app: DrawnLine;
  readonly road: DrawnLine;
  isEnd(): boolean;
}

export function createActs(options: ActsOptions): Acts {
  const { page, wardrobe, faces, tea, app, road, isEnd } = options;
  const small = createSmallRoad(page, wardrobe);
  const [yours, theirs] = ["1", "2"].map((place) => createEchoes(page, wardrobe, place));
  return {
    glass: { at: (now, { times }) => tea.follow(now, times), rest: () => tea.rest() },
    app: { at: (now, { times }) => app.pose(now, times), rest: () => app.rest() },
    road: {
      at(now, { times }) {
        road.pose(now, times);
        small.light(now, times);
      },
      rest: () => road.rest(),
    },
    cat: {
      at: (now, { times }) => faces.speak("cat", openness(now, times)),
      rest: () => faces.close("cat"),
    },
    dog: {
      at(now, { times }) {
        faces.speak("dog", openness(now, times));
        if (isEnd()) faces.lookBack("night", true);
      },
      rest() {
        faces.close("dog");
        faces.lookBack("night", false);
      },
    },
    bee: {
      at(now, line) {
        faces.speak("bee", openness(now, line.times));
        faces.greet(greetingAt(now, line));
        yours?.follow(now, line);
      },
      rest() {
        faces.close("bee");
        faces.greet({ wave: 0, nod: 0 });
        yours?.rest();
      },
    },
    you: {
      at: (now, line) => theirs?.follow(now, line),
      rest: () => theirs?.rest(),
    },
  };
}

export interface SmallRoad {
  light(now: number, times: VoiceTimes): void;
}

export function createSmallRoad(page: HTMLElement, wardrobe: Wardrobe): SmallRoad {
  const words = findAll<HTMLElement>(page, "#street-road .tone-word").map((word) => ({
    word,
    first: Number(find<HTMLElement>(word, ".tone-sound").dataset["at"]),
  }));
  return {
    light(now, { starts }) {
      for (const { word, first } of words)
        wardrobe.toggle(word, "is-lit", now >= (starts[first] ?? 0));
    },
  };
}

export function actOf(line: HTMLElement, { id }: ShownLine): ActName | undefined {
  const scene = line.closest(".scene")?.id;
  if (scene === "street-glass") return "glass";
  if (scene === "street-app" && id === "order") return "app";
  return speakers[id];
}

const speakers = {
  sure: "cat",
  percent: "cat",
  stop: "road",
  ahead: "dog",
  eaten: "you",
  hungry: "you",
  glad: "bee",
  come: "bee",
  order: "glass",
  far: undefined,
  near: undefined,
} as const satisfies Readonly<Record<ShownLine["id"], ActName | undefined>>;

function greetingAt(now: number, { id, times: { starts, ends } }: ShownLine) {
  const share = passed(now, (starts[0] ?? 0) - 0.1, (ends.at(-1) ?? 0) + 0.15);
  const swings = (count: number, reach: number) =>
    (1 - Math.cos(share * Math.PI * 2 * count)) * reach;
  const waves = { wave: swings(3, 11), nod: 0 };
  const nods = { wave: 0, nod: swings(2, 4) };
  return id === "come" ? waves : nods;
}

interface Echoes {
  follow(now: number, line: ShownLine): void;
  rest(): void;
}

function createEchoes(page: HTMLElement, wardrobe: Wardrobe, place: string): Echoes {
  const words = findAll<HTMLElement>(page, `#street-door li:nth-child(${place}) .tone-word`);
  return {
    follow(now, { said, times: { starts, ends } }) {
      const at = said.syllables.findIndex(
        (_, index) => now >= (starts[index] ?? 0) && now < (ends[index] ?? 0) + 0.05,
      );
      const isPolite = at === said.syllables.length - 1;
      const sound = isPolite ? undefined : said.syllables[at]?.soundSpelling;
      for (const word of words)
        wardrobe.toggle(word, "echoes", sound !== undefined && word.textContent === sound);
    },
    rest() {
      for (const word of words) wardrobe.toggle(word, "echoes", false);
    },
  };
}

export function momentAt({ starts, ends }: VoiceTimes, share: number): number {
  return mix(starts[0] ?? 0, ends.at(-1) ?? 0, share);
}
