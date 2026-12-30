import type { AudioPlayer } from "../../../../audio/audio-player.ts";
import type { FindLine } from "../street-content.ts";
import type { StreetChoice } from "../street-film.ts";
import type { StopName } from "./times.ts";

export interface ClipsAhead {
  loadFrom(scene: StopName, choice: StreetChoice): void;
  load(id: string | undefined, choice: StreetChoice): void;
}

export function createClipsAhead(audio: AudioPlayer, options: ClipsAheadOptions): ClipsAhead {
  const { find, topicOf } = options;
  const loaded = new Set<string>();

  function load(id: string | undefined, { voice: chosen }: StreetChoice): void {
    const line = find(id);
    if (line === undefined) return;
    const voices = line.other?.voice === chosen ? [line.other, line.said] : [line.said, line.other];
    for (const url of voices.flatMap((voice) => (voice === undefined ? [] : [voice.clip.url])))
      if (!loaded.has(url)) {
        loaded.add(url);
        void audio.load(url);
      }
  }

  return {
    load,
    loadFrom(scene, choice) {
      const at = scenes.findIndex(({ names }) => names.includes(scene));
      for (const { names, lines } of scenes.slice(at, at + 2))
        for (const id of [...lines, ...names.map(topicOf)]) load(id, choice);
    },
  };
}

export interface ClipsAheadOptions {
  readonly find: FindLine;
  topicOf(scene: StopName): string | undefined;
}

interface ClipsOfScene {
  readonly names: readonly StopName[];
  readonly lines: readonly string[];
}

const scenes: readonly ClipsOfScene[] = [
  { names: ["glass"], lines: ["order"] },
  { names: ["app"], lines: ["sure", "percent"] },
  { names: ["stall"], lines: ["percent"] },
  { names: ["ride"], lines: ["stop"] },
  { names: ["driver"], lines: ["ahead"] },
  { names: ["far", "near"], lines: ["far", "near"] },
  { names: ["door"], lines: ["eaten", "glad", "hungry", "come"] },
  { names: ["lights"], lines: [] },
  { names: ["roof"], lines: [] },
  { names: ["last-light"], lines: [] },
  { names: ["end"], lines: ["percent", "ahead", "come"] },
];
