import type { StreetContent } from "../street-content.ts";
import { createBend } from "./bend.ts";
import { createFaces } from "./faces.ts";
import { find, findAll } from "./film-error.ts";
import {
  placeButtonsOnApp,
  hangMoonBesideTitle,
  hideStarsBehindWords,
  placeLinesAtHome,
  placeWordsOnStreet,
} from "./home-places.ts";
import type { WordPlace } from "./ice.ts";
import { createLamps, lastLamp, type Lamps } from "./lamps.ts";
import { clamp } from "./numbers.ts";
import { drawParts } from "./pictures/world-picture.ts";
import { cutPlates, type Plate, type Thing } from "./plates.ts";
import { createRideAct, type RideAct } from "./ride-act.ts";
import { mapScenes, type SceneMap } from "./scene-map.ts";
import { layScenery } from "./scenery.ts";
import { drawSky } from "./sky.ts";
import { swing, type Springs } from "./springs.ts";
import { restingCamera, type Studio } from "./studio.ts";
import { createTea } from "./tea.ts";
import { thingsOf } from "./things.ts";
import type { StopName } from "./times.ts";
import { playWithScroll } from "./tracks.ts";
import type { Wardrobe } from "./wardrobe.ts";
import { wordTracks } from "./words.ts";

export interface FilmSet {
  readonly studio: Studio;
  readonly map: SceneMap;
  readonly plates: readonly Plate[];
  readonly lamps: Lamps;
  readonly ride: RideAct;
  readonly view: { readonly width: number; readonly height: number };
  measure(): void;
  draw(): void;
  run(seconds: number): boolean;
  bend(at: number, hasPulled: boolean): void;
  lightLamps(stop: StopName): void;
}

export interface FilmSetOptions {
  readonly page: HTMLElement;
  readonly street: StreetContent;
  readonly isStill: boolean;
  readonly wardrobe: Wardrobe;
  readonly springs: Springs;
  readonly signal: AbortSignal;
}

export function buildFilmSet(options: FilmSetOptions): FilmSet {
  const { page, street, isStill, wardrobe, springs, signal } = options;
  const stage = find<HTMLElement>(page, "#street-stage");
  const first = find<HTMLElement>(page, "#street-glass");
  const size = { width: stage.clientWidth, height: first.offsetHeight };
  const view = { width: size.width, height: Math.max(size.height, stage.clientHeight) };
  const scenery = layScenery(size, street);
  const { room, times, shots, light, road } = scenery;
  const map = mapScenes(times, size.height, isStill);
  dress(page, wardrobe, room, map);

  const parts = drawParts({ room, road, street });
  const things = thingsOf({ scenery, map, parts });
  const act = actOf(map);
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
    camera: restingCamera(studio, "lights", "hill"),
    wardrobe,
  });
  const ride = createRideAct({
    things: [...things.behind, ...things.inFront],
    plates,
    act,
    shots,
    road,
    isStill,
  });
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
    hangMoonBesideTitle(studio);
    hideStarsBehindWords(studio);
  }
  measure();
  playWithScroll({
    tracks: [...sky, ...plates, ...wordTracks(page, scenery, map)],
    scenes: map.scenes.length,
    gap: map.gap,
    signal,
  });

  const farAt = map.placeOf("far") / map.gap;
  return {
    studio,
    map,
    plates,
    lamps,
    ride,
    view,
    measure,
    draw() {
      tea.draw();
      faces.draw();
      lamps.draw();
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
    bend(at, hasPulled) {
      if (at < farAt - 0.6 || at > farAt + 1.6) return;
      const share = isStill ? Math.round(clamp(at - farAt)) : clamp(at - farAt);
      bend(share, map.timeAt(at), hasPulled);
    },
    lightLamps(stop) {
      const isLights = stop === "lights" || stop === "roof" || stop === "last-light";
      if (!isLights && stop !== "end") return;
      lamps.name(room.isPhone && stop === "last-light" ? lastLamp : undefined);
      for (let at = 0; at < lamps.count; at++) {
        const wait = isStill || stop === "end" ? 0 : 120 + at * 55 + (at >= lamps.free ? 260 : 0);
        timers.add(setTimeout(() => lamps.light(at, true), wait));
      }
    },
  };
}

function actOf({ scenes }: SceneMap) {
  const scene = scenes.findIndex(({ name }) => name === "ride");
  const { comes = 0, leaves = 0 } = scenes[scene] ?? {};
  return { scene, comes, leaves };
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
