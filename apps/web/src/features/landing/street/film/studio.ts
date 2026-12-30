import type { StreetContent } from "../street-content.ts";
import type { Camera } from "./camera.ts";
import type { Faces } from "./faces.ts";
import type { SceneMap } from "./scene-map.ts";
import type { Scenery } from "./scenery.ts";
import type { Springs } from "./springs.ts";
import type { Tea } from "./tea.ts";
import type { StopName } from "./times.ts";
import type { Wardrobe } from "./wardrobe.ts";

export interface Studio extends Scenery {
  readonly page: HTMLElement;
  readonly stage: HTMLElement;
  readonly street: StreetContent;
  readonly map: SceneMap;
  readonly isStill: boolean;
  readonly wardrobe: Wardrobe;
  readonly springs: Springs;
  readonly tea: Tea;
  readonly faces: Faces;
}

export function restingCamera(
  { map, shots }: Pick<Studio, "map" | "shots">,
  name: StopName,
  world: "street" | "hill",
): Camera {
  const time = map.scenes.find((scene) => scene.name === name)?.comes ?? 0;
  return world === "street" ? shots.streetAt(time) : shots.hillAt(time);
}
