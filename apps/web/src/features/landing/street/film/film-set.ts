import { saidWith, type StreetContent } from "../street-content.ts";
import type { StreetChoice } from "../street-film.ts";
import { teaSurface, glassRims } from "../tea-glass.ts";
import { createActs, type Acts } from "./acts.ts";
import { createDrawnLine, type DrawnLine } from "./drawn-line.ts";
import { createFaces } from "./faces.ts";
import { find, findAll } from "./film-error.ts";
import { frameAt, type Scene } from "./frame.ts";
import { hideStarsBehindWords, placeLinesAtHome } from "./home-places.ts";
import type { WordPlace } from "./ice.ts";
import { createLamps, type Lamps } from "./lamps.ts";
import { drawAppLine } from "./pictures/app-picture.ts";
import { drawCup, drawNearby, drawWorld } from "./pictures/world-picture.ts";
import { placesOf, type Places } from "./places.ts";
import { layScenery } from "./scenery.ts";
import { createAppScene } from "./scenes/app-scene.ts";
import { createBar } from "./scenes/bar.ts";
import { createDoorScene } from "./scenes/door-scene.ts";
import { createDriverScene } from "./scenes/driver-scene.ts";
import { createEndScene } from "./scenes/end-scene.ts";
import { createFirstScreen } from "./scenes/first-screen.ts";
import { createLightsScene } from "./scenes/lights-scene.ts";
import { createRideScene } from "./scenes/ride-scene.ts";
import { createSky } from "./scenes/sky.ts";
import { createStallScene } from "./scenes/stall-scene.ts";
import { createToneScene } from "./scenes/tone-scene.ts";
import { createVehicle } from "./scenes/vehicle.ts";
import type { SpokenLines } from "./spoken-lines.ts";
import { swing, type Springs } from "./springs.ts";
import type { Studio } from "./studio.ts";
import { createTea } from "./tea.ts";
import type { Visitor } from "./visitor.ts";
import type { Voice } from "./voice.ts";
import type { Wardrobe } from "./wardrobe.ts";

export interface FilmSet {
  readonly studio: Studio;
  readonly places: Places;
  readonly lamps: Lamps;
  readonly acts: Acts;
  draw(time: number, seconds: number): void;
  run(seconds: number): boolean;
  measure(): void;
  writeAppLine(choice: StreetChoice): void;
}

export interface FilmSetOptions {
  readonly page: HTMLElement;
  readonly street: StreetContent;
  readonly choice: StreetChoice;
  readonly isStill: boolean;
  readonly wardrobe: Wardrobe;
  readonly springs: Springs;
  readonly visitor: Visitor;
  readonly voice: Voice;
  readonly lines: SpokenLines;
  getNow(): number;
}

export function buildFilmSet(options: FilmSetOptions): FilmSet {
  const { page, street, choice, isStill, wardrobe, springs, visitor, voice, lines } = options;
  const stage = find<HTMLElement>(page, "#street-stage");
  const [world, nearby] = [find(page, "#street-world"), find(page, "#street-nearby")];
  const size = { width: stage.clientWidth, height: stage.clientHeight };
  const scenery = layScenery(size, street);
  const { room, times, road, shots } = scenery;
  const places = placesOf(times, room.height, isStill);
  dress(options, scenery.room, places);
  const rim = room.isPhone ? glassRims.tall : glassRims.wide;
  const glass = drawCup({ rim, surface: teaSurface() });
  world.innerHTML = drawWorld({ room, road, night: shots.night, street, glass });
  nearby.innerHTML = drawNearby(room, street.lines);

  const faces = createFaces(world, springs);
  const tea = createTea({ room, cup: find(world, "#street-cup-art"), tilt: springs.tilt });
  const studio: Studio = {
    ...scenery,
    page,
    stage,
    world,
    street,
    isStill,
    wardrobe,
    springs,
    tea,
    faces,
    voice,
    visitor,
  };
  const lamps = createLamps({ page, room, shots, wardrobe });
  const roadLine = createDrawnLine(find(world, "#street-road-line"), road.strokes);
  let appLine: DrawnLine | undefined;
  let scenes: readonly Scene[] = [];

  function writeAppLine({ isOther }: StreetChoice): void {
    const drawn = drawAppLine(saidWith(street.lines.order, isOther));
    const group = find(nearby, "#street-screen-line");
    group.innerHTML = drawn.markup;
    appLine = createDrawnLine(group, drawn.strokes);
  }

  function measure(): void {
    lines.forget();
    tea.putIce(wordsOverGlass(studio));
    placeLinesAtHome(studio);
    hideStarsBehindWords(studio);
    scenes = [
      createSky(studio),
      createFirstScreen(studio),
      createAppScene(studio),
      createStallScene(studio),
      createVehicle(studio),
      createRideScene(studio, lines),
      createDriverScene(studio),
      createToneScene(studio),
      createDoorScene(studio),
      createLightsScene(studio, lamps),
      createEndScene(studio),
      () => faces.draw(),
      createBar(studio, { filmEnd: places.end }),
    ];
  }

  writeAppLine(choice);
  measure();
  const acts = createActs({
    page,
    wardrobe,
    faces,
    tea,
    app: {
      pose: (now, voiceTimes) => appLine?.pose(now, voiceTimes),
      rest: () => appLine?.rest(),
    },
    road: roadLine,
    isEnd: () => options.getNow() > times.moments.lights[1],
  });
  for (const act of Object.values(acts)) act.rest();

  return {
    studio,
    places,
    lamps,
    acts,
    writeAppLine,
    measure,
    draw(time, seconds) {
      const frame = frameAt(scenery, { time, seconds, isStill, springs });
      for (const scene of scenes) scene(frame);
    },
    run(seconds) {
      const steps = Math.max(1, Math.ceil(seconds / 0.004));
      const step = seconds / steps;
      let isMoving = false;
      for (let count = 0; count < steps; count++) {
        const moves = Object.values(springs).map((one) => swing(one, step));
        isMoving = [tea.run(step), lamps.run(step), ...moves].includes(true);
      }
      return isMoving;
    },
  };
}

function dress(
  { page, wardrobe }: FilmSetOptions,
  { width, height, unit, seaTop, isPhone, isLow }: Studio["room"],
  { length }: Places,
): void {
  wardrobe.toggle(page, "is-phone", isPhone);
  wardrobe.toggle(page, "is-low", isLow);
  wardrobe.style(page, "--u", `${unit}px`);
  wardrobe.style(page, "--W", `${width}px`);
  wardrobe.style(page, "--H", `${height}px`);
  wardrobe.style(page, "--sea", `${seaTop}px`);
  wardrobe.style(find<HTMLElement>(page, "#street-film"), "height", `${length}px`);
  for (const part of findAll(page, fading)) wardrobe.toggle(part, "fades", true);
}

const fading =
  ".scene > :not(ol, .over-picture, #street-bulbs), #street-door li, #street-swap, #street-glass .english, #street-tone .hint, .small-start";

function wordsOverGlass({ page, room }: Studio): readonly WordPlace[] {
  const scene = find<HTMLElement>(page, "#street-glass");
  const frame = scene.getBoundingClientRect();
  const zoom = frame.width / scene.offsetWidth || 1;
  return findAll<HTMLElement>(scene, ".tone-word").map((word) => {
    const { left, width } = word.getBoundingClientRect();
    const middle = (left + width / 2 - frame.left) / zoom;
    const syllables = findAll<HTMLElement>(word, ".tone-sound").map(({ dataset }) =>
      Number(dataset["at"]),
    );
    return {
      x: 100 + (middle - room.width / 2) / room.glassZoom,
      first: syllables[0] ?? 0,
      last: syllables.at(-1) ?? 0,
    };
  });
}
