import type { StreetContent } from "../street-content.ts";
import { createBend } from "./bend.ts";
import { createFaces } from "./faces.ts";
import { copiesOf, find, findAll } from "./film-error.ts";
import type { WindowSeen } from "./film-window.ts";
import {
  placeButtonsOnApp,
  hangMoonBesideTitle,
  hideStarsBehindWords,
  markLampsAtDoor,
  placeLinesAtHome,
  placeFreeMark,
  placeTopic,
  middleOfPicture,
  topOfPool,
  fitTopicLine,
  placeWordsOnStreet,
} from "./home-places.ts";
import type { WordPlace } from "./ice.ts";
import { createLamps, type Lamps } from "./lamps.ts";
import { clamp } from "./numbers.ts";
import { setTransform } from "./placing.ts";
import { drawParts } from "./pictures/world-picture.ts";
import { cutPlates, type ActSpan, type Plate, type Thing } from "./plates.ts";
import { createRideAct, type RideAct } from "./ride-act.ts";
import type { RidePath } from "./ride-path.ts";
import { tripsAlong } from "./ride-way.ts";
import { mapScenes, type SceneMap } from "./scene-map.ts";
import { layScenery } from "./scenery.ts";
import { drawSky } from "./sky.ts";
import { swing, type Springs } from "./springs.ts";
import { restingCamera, type Studio } from "./studio.ts";
import { createTea } from "./tea.ts";
import { thingsOf } from "./things.ts";
import type { StopName } from "./times.ts";
import { playWithScroll, movesLayersWell } from "./tracks.ts";
import type { Wardrobe } from "./wardrobe.ts";
import { wordTracks } from "./words.ts";

export interface FilmSet {
  readonly studio: Studio;
  readonly map: SceneMap;
  readonly plates: readonly Plate[];
  readonly lamps: Lamps;
  readonly ride: RideAct;
  measure(): void;
  draw(): void;
  run(seconds: number): boolean;
  bend(at: number, hasPulled: boolean): void;
  lightLamps(stop: StopName, isAtOnce: boolean): void;
}

export interface FilmSetOptions {
  readonly page: HTMLElement;
  readonly street: StreetContent;
  readonly seen: WindowSeen;
  readonly isStill: boolean;
  readonly wardrobe: Wardrobe;
  readonly springs: Springs;
  readonly signal: AbortSignal;
}

export function buildFilmSet(options: FilmSetOptions): FilmSet {
  const { page, street, seen, isStill, wardrobe, springs, signal } = options;
  const { width, height } = seen;
  const stage = find<HTMLElement>(page, "#street-stage");
  const view = { width, height: seen.tallest };
  const scenery = layScenery({ width, height }, street);
  const { room, times, shots, light, road } = scenery;
  const map = mapScenes(times, height, isStill);
  dress(page, wardrobe, room, map);

  const parts = drawParts({ room, road, street });
  const things = thingsOf({ scenery, map, parts });
  const act = actOf(map, shots.path);
  const cut = (thing: Thing) =>
    cutPlates(thing, { samples: map.samples, view, act, pixelRatio: window.devicePixelRatio });
  const [behind, inFront] = [things.behind.flatMap(cut), things.inFront.flatMap(cut)];
  const plates = [...behind, ...inFront];
  const sky = drawSky(map, light);
  find(page, "#street-world").replaceChildren(
    ...sky.map(({ element }) => element),
    ...behind.map(({ holder }) => holder),
  );
  find(page, "#street-nearby").replaceChildren(...inFront.map(({ holder }) => holder));

  const faces = createFaces(stage, springs);
  const [cup, ...copies] = findCups(stage);
  const tea = createTea({ room, cup, copies, tilt: springs.tilt });
  const studio: Studio = {
    ...scenery,
    page,
    stage,
    street,
    map,
    isStill,
    wardrobe,
    springs,
    tea,
    faces,
  };
  const lamps = createLamps({
    page,
    room,
    night: shots.night,
    cameraAt: (stop) => restingCamera(studio, room.isPhone ? stop : "lights", "hill"),
    pool: topOfPool(room),
    lit: middleOfPicture(room),
    wardrobe,
  });
  const ride = createRideAct({
    things: [...things.behind, ...things.inFront],
    plates,
    path: shots.path,
    trips: tripsAlong(shots.path, road.strokes),
  });
  const pins = copiesOf(stage, "pin");
  const bend = createBend({ page, street, wardrobe, light });
  const timers = new Set<ReturnType<typeof setTimeout>>();
  signal.addEventListener("abort", () => {
    for (const timer of timers) clearTimeout(timer);
  });

  function measure(): void {
    tea.putIce(wordsOverGlass(studio));
    placeWordsOnStreet(studio);
    placeButtonsOnApp(studio);
    placeLinesAtHome(studio);
    placeTopic(studio);
    placeFreeMark(studio);
    fitTopicLine(studio);
    hangMoonBesideTitle(studio);
    hideStarsBehindWords(studio);
    markLampsAtDoor(studio);
  }
  measure();
  playWithScroll({
    tracks: [...sky, ...plates, ...wordTracks(page, scenery, map)],
    scenes: map.scenes.length,
    gap: map.gap,
    signal,
    isByBrowser: movesLayersWell({
      supports: (condition) => CSS.supports(condition),
      isWebKit: "GestureEvent" in window,
    }),
  });

  const farAt = map.placeOf("far") / map.gap;
  return {
    studio,
    map,
    plates,
    lamps,
    ride,
    measure,
    draw() {
      tea.draw();
      faces.draw();
      for (const pin of pins) setTransform(pin, `translate(0 ${springs.pin.at.toFixed(2)})`);
      if (isStill) ride.settle();
      ride.draw();
    },
    run(seconds) {
      const steps = Math.max(1, Math.ceil(seconds / 0.004));
      const step = seconds / steps;
      const isRiding = ride.run(seconds);
      if (ride.hasArrived) springs.pin.speed = -150;
      let isMoving = false;
      for (let count = 0; count < steps; count++) {
        const moves = Object.values(springs).map((one) => swing(one, step));
        isMoving = [tea.run(step), ...moves].includes(true);
      }
      return isMoving || isRiding;
    },
    bend(at, hasPulled) {
      if (at < farAt - 0.6 || at > farAt + 1.6) return;
      const share = isStill ? Math.round(clamp(at - farAt)) : clamp(at - farAt);
      bend(share, map.timeAt(at), hasPulled);
    },
    lightLamps(stop, isAtOnce) {
      const isLights = stop === "lights" || stop === "roof" || stop === "last-light";
      if (!isLights && stop !== "end") return;
      for (let at = 0; at < lamps.count; at++) {
        const wait =
          isStill || isAtOnce || stop === "end" ? 0 : 120 + at * 55 + (at >= lamps.free ? 260 : 0);
        timers.add(setTimeout(() => lamps.light(at), wait));
      }
    },
  };
}

function actOf({ scenes }: SceneMap, { first, last }: RidePath): ActSpan {
  return { scene: scenes.findIndex(({ name }) => name === "ride"), first, last };
}

function findCups(stage: HTMLElement): readonly [SVGElement, ...SVGElement[]] {
  const first = find(stage, "#street-cup-art");
  const others = findAll(stage, '[data-thing$="-cup"] svg').filter((cup) => !cup.contains(first));
  return [first, ...others];
}

function dress(
  page: HTMLElement,
  wardrobe: Wardrobe,
  { width, height, unit, seaTop, isPhone, isLow }: Studio["room"],
  map: SceneMap,
): void {
  wardrobe.toggle(page, "is-phone", isPhone);
  wardrobe.toggle(page, "is-low", isLow);
  wardrobe.style(page, "--u", `${unit}px`);
  wardrobe.style(page, "--W", `${width}px`);
  wardrobe.style(page, "--H", `${height}px`);
  wardrobe.style(page, "--sea", `${seaTop}px`);
  const film = find<HTMLElement>(page, "#street-film");
  wardrobe.style(film, "height", `calc(${map.length}px + 100lvh)`);
  for (const old of findAll(film, ".stop")) old.remove();
  for (const index of map.scenes.keys()) {
    const stop = document.createElement("i");
    stop.className = "stop";
    stop.style.top = `${index * map.gap}px`;
    film.append(stop);
  }
  for (const scene of ["#street-door", "#street-lights", "#street-end"])
    wardrobe.toggle(find(page, scene), "dark", true);
}

function wordsOverGlass({ page, room, stage }: Studio): readonly WordPlace[] {
  const scene = find<HTMLElement>(page, "#street-glass");
  const frame = stage.getBoundingClientRect();
  const lineBox = scene.getBoundingClientRect();
  const zoom = lineBox.width / scene.offsetWidth || 1;
  const left = zoom === 1 ? frame.left : lineBox.left;
  return findAll<HTMLElement>(scene, ".tone-word").map((word) => {
    const box = word.getBoundingClientRect();
    const middle = (box.left + box.width / 2 - left) / zoom;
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
