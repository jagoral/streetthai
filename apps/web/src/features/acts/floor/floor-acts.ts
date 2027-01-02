import type { PartsScene } from "../parts-scene.ts";
import { RouterScene } from "./router-scene.ts";
import { comesBack, setsOff } from "./tortoise-acts.ts";
import {
  insideShell,
  standing,
  TortoiseActor,
  type TortoiseCue,
  type TortoisePose,
} from "./tortoise-actor.ts";

/** What happens on the floor under the gecko, once for each visit. */
export type FloorAct = "tortoise-sets-off" | "tortoise-is-back" | "cat-on-router";

export function createFloorScene(act: FloorAct): PartsScene {
  return scenes[act]();
}

const scenes: Readonly<Record<FloorAct, () => PartsScene>> = {
  "tortoise-sets-off": () => tortoise(insideShell, setsOff),
  "tortoise-is-back": () => tortoise(standing, comesBack),
  "cat-on-router": () => new RouterScene(),
};

function tortoise(start: TortoisePose, cues: readonly TortoiseCue[]): TortoiseActor {
  const actor = new TortoiseActor(start);
  actor.play(cues);
  return actor;
}
