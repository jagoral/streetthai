import type { Camera } from "./camera.ts";
import { find } from "./film-error.ts";
import { passed } from "./numbers.ts";
import type { SceneMap } from "./scene-map.ts";
import type { Scenery } from "./scenery.ts";
import type { StopName } from "./times.ts";
import type { Track, TrackFrame } from "./tracks.ts";

export function wordTracks(
  page: HTMLElement,
  { room, shots }: Scenery,
  { scenes, samples }: SceneMap,
): readonly Track[] {
  const indexOf = (name: StopName) => scenes.findIndex((scene) => scene.name === name);
  const pinned = (cameraAt: (time: number) => Camera, name: StopName) => {
    const home = cameraAt(scenes[indexOf(name)]?.comes ?? 0);
    return (time: number) => {
      const { x, y, zoom } = cameraAt(time);
      const scale = zoom / home.zoom;
      return {
        x: (home.x - x) * zoom + (room.width / 2) * (1 - scale),
        y: (home.y - y) * zoom + (room.height / 2) * (1 - scale),
        scale,
      };
    };
  };
  const track = ({
    words,
    first,
    last = first,
    placeAt = unmoved,
    leaves = 0.24,
  }: Words): Track => {
    const [from, to] = [indexOf(first), indexOf(last)];
    const strengthAt = (at: number) =>
      (from === 0 ? 1 : passed(at, from - 0.26, from - 0.04)) *
      (to === scenes.length - 1 ? 1 : 1 - passed(at, to + 0.04, to + leaves));
    const frames = samples
      .filter(({ at }) => at >= from - 0.6 && at <= to + Math.max(0.6, leaves + 0.1))
      .map(({ at, time }): TrackFrame => ({
        at,
        ...placeAt(time),
        turn: 0,
        opacity: strengthAt(at),
      }));
    const [start, end] = [frames[0], frames.at(-1)];
    return {
      element: find<HTMLElement>(page, words),
      frames: [
        ...(start === undefined || start.opacity === 0 || from === 0
          ? []
          : [{ ...start, at: start.at - blink, opacity: 0 }]),
        ...frames,
        ...(end === undefined || end.opacity === 0 || to === scenes.length - 1
          ? []
          : [{ ...end, at: end.at + blink, opacity: 0 }]),
      ],
    };
  };
  const { isPhone } = room;
  return [
    track({
      words: "#street-glass",
      first: "glass",
      placeAt: pinned(shots.streetAt, "glass"),
      ...(isPhone ? {} : { leaves: 0.8 }),
    }),
    ...(isPhone
      ? []
      : ["#street-glass .start-part", "#street-glass .english"].map((words) =>
          track({ words, first: "glass" }),
        )),
    track({ words: "#street-app", first: "app" }),
    track({ words: "#street-stall", first: "stall", placeAt: pinned(shots.streetAt, "stall") }),
    track({ words: "#street-ride", first: "ride" }),
    track({ words: "#street-driver", first: "driver", placeAt: pinned(shots.streetAt, "driver") }),
    track({ words: "#street-tone", first: "far", last: "near" }),
    track({ words: "#street-door", first: "door", placeAt: pinned(shots.hillAt, "door") }),
    ...["#street-lights", "#street-topic", ...(isPhone ? [] : ["#street-beam"])].map((words) =>
      track({ words, first: "lights", last: isPhone ? "last-light" : "lights" }),
    ),
    ...(isPhone ? titlesOfLights : []).map(({ words, first, last = first }) =>
      track({ words, first, last }),
    ),
    ...(isPhone ? ["#street-bulbs", "#street-beam"] : []).map((words) =>
      track({
        words,
        first: "lights",
        last: "last-light",
        placeAt: pinned(shots.hillAt, "lights"),
      }),
    ),
    track({ words: "#street-end", first: "end" }),
  ];
}

const titlesOfLights: readonly Pick<Words, "words" | "first" | "last">[] = [
  { words: "#street-lights h2", first: "lights" },
  { words: "#street-light-hint", first: "lights" },
  { words: "#street-lights .title.roof", first: "roof" },
  { words: "#street-lights .light-hint.roof", first: "roof" },
  { words: "#street-lights .title.last-light", first: "last-light" },
  { words: "#street-lights .light-hint.last-light", first: "last-light" },
];

const blink = 0.004;

function unmoved() {
  return { x: 0, y: 0, scale: 1 };
}

interface Words {
  readonly words: string;
  readonly first: StopName;
  readonly last?: StopName;
  readonly placeAt?: (time: number) => {
    readonly x: number;
    readonly y: number;
    readonly scale: number;
  };
  readonly leaves?: number;
}
