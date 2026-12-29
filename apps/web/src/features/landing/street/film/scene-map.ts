import { clamp, mix } from "./numbers.ts";
import type { FilmTimes, StopName } from "./times.ts";

export interface SceneMap {
  readonly scenes: readonly SceneStop[];
  readonly gap: number;
  readonly length: number;
  readonly samples: readonly Sample[];
  placeOf(name: StopName): number;
  timeAt(at: number): number;
}

export interface SceneStop {
  readonly name: StopName;
  readonly comes: number;
  readonly leaves: number;
}

export interface Sample {
  readonly at: number;
  readonly time: number;
}

export function mapScenes(times: FilmTimes, gap: number, isStill: boolean): SceneMap {
  const { ride } = times.moments;
  const scenes = times.stops.map(({ name, at }): SceneStop => {
    if (name === "ride") return { name, comes: ride[0], leaves: at };
    return { name, comes: at, leaves: at };
  });
  const samples = isStill ? stillSamples(scenes) : movingSamples(scenes);
  return {
    scenes,
    gap,
    length: (scenes.length - 1) * gap,
    samples,
    timeAt(at) {
      const next = samples.findIndex((sample) => sample.at >= at);
      const to = samples[next === -1 ? samples.length - 1 : next];
      const from = next > 0 ? samples[next - 1] : to;
      if (from === undefined || to === undefined) return 0;
      const share = to.at === from.at ? 1 : clamp((at - from.at) / (to.at - from.at));
      return mix(from.time, to.time, share);
    },
    placeOf(name) {
      const [own, lights] = [name, "lights"].map((one) =>
        scenes.findIndex((scene) => scene.name === one),
      );
      return (own === -1 ? (lights ?? 0) : (own ?? 0)) * gap;
    },
  };
}

const steps = 30;
const rest = 0.03;

function movingSamples(scenes: readonly SceneStop[]): readonly Sample[] {
  return scenes.flatMap((scene, index) => {
    const next = scenes[index + 1];
    if (next === undefined) return [{ at: index, time: scene.comes }];
    const way = Array.from({ length: steps + 1 }, (_, step): Sample => {
      const share = step / steps;
      const time = mix(scene.leaves, next.comes, share);
      return { at: index + mix(rest, 1 - rest, share), time };
    });
    return [{ at: index, time: scene.comes }, ...way];
  });
}

function stillSamples(scenes: readonly SceneStop[]): readonly Sample[] {
  return scenes.flatMap(({ comes, leaves }, index) =>
    [-almostHalf, -0.26, -0.04, 0, 0.04, 0.24, almostHalf]
      .map((aside) => ({ at: index + aside, time: aside > 0 ? leaves : comes }))
      .filter(({ at }) => at >= 0 && at <= scenes.length - 1),
  );
}

const almostHalf = 0.499;
