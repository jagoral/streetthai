import type { AudioPlayer } from "../../../../audio/audio-player.ts";
import type { StreetContent, StreetLineId } from "../street-content.ts";
import type { StreetChoice } from "../street-film.ts";
import type { StopName } from "./times.ts";

export interface ClipsAhead {
  loadFrom(scene: StopName, choice: StreetChoice): void;
}

export function createClipsAhead(audio: AudioPlayer, { lines }: StreetContent): ClipsAhead {
  const loaded = new Set<string>();
  return {
    loadFrom(scene, { isOther }) {
      const at = scenes.findIndex(({ names }) => names.includes(scene));
      for (const id of scenes.slice(at, at + 2).flatMap((one) => one.lines)) {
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
  readonly names: readonly StopName[];
  readonly lines: readonly StreetLineId[];
}

const scenes: readonly ClipsOfScene[] = [
  { names: ["glass"], lines: ["order"] },
  { names: ["app"], lines: ["sure", "percent"] },
  { names: ["stall"], lines: ["percent"] },
  { names: ["ride"], lines: ["stop"] },
  { names: ["driver"], lines: ["ahead"] },
  { names: ["far", "near"], lines: ["far", "near"] },
  { names: ["door"], lines: ["eaten", "glad", "hungry", "come"] },
  { names: ["lights", "roof", "last-light", "end"], lines: ["percent", "ahead", "come"] },
];
