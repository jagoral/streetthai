import type { AudioPlayer } from "../../../../audio/audio-player.ts";
import type { StreetContent, StreetLineId } from "../street-content.ts";
import type { StreetChoice } from "../street-film.ts";
import type { Moments } from "./times.ts";

export interface ClipsAhead {
  loadFrom(time: number, choice: StreetChoice): void;
}

export function createClipsAhead(
  audio: AudioPlayer,
  { lines }: StreetContent,
  { app, stall, ride, driver, near, lights }: Moments,
): ClipsAhead {
  const loaded = new Set<string>();
  const scenes: readonly ClipsOfScene[] = [
    { until: app[0] - 0.5, lines: ["order"] },
    { until: app[1], lines: ["sure", "percent"] },
    { until: stall[1], lines: ["percent"] },
    { until: ride[1], lines: ["stop"] },
    { until: driver[1], lines: ["ahead"] },
    { until: near[1], lines: ["far", "near"] },
    { until: lights[1], lines: ["eaten", "glad", "hungry", "come"] },
    { until: Number.POSITIVE_INFINITY, lines: ["percent", "ahead", "come"] },
  ];
  return {
    loadFrom(time, { isOther }) {
      const at = scenes.findIndex(({ until }) => time < until);
      for (const id of scenes.slice(at, at + 2).flatMap((scene) => scene.lines)) {
        const { said, other } = lines[id];
        const voices = isOther ? [other, said] : [said, other];
        for (const url of voices.flatMap((voice) => (voice === undefined ? [] : [voice.clip.url])))
          if (!loaded.has(url)) {
            loaded.add(url);
            void audio.load(url);
          }
      }
    },
  };
}

interface ClipsOfScene {
  readonly until: number;
  readonly lines: readonly StreetLineId[];
}
