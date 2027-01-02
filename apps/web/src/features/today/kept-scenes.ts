import type { AreaStorage } from "../../lib/area.ts";
import { scenesKey, type KeptScene } from "./first-scene.ts";

/** Keeps which scene *Today* begins with on the next days, for the moment before anything else is read. */
export interface KeptScenes {
  keep(this: void, scenes: readonly KeptScene[]): void;
}

export function createKeptScenes(
  openStorage: () => Pick<AreaStorage, "getItem" | "setItem">,
): KeptScenes {
  return {
    keep(scenes) {
      try {
        const storage = openStorage();
        const text = JSON.stringify(scenes);
        if (storage.getItem(scenesKey) !== text) storage.setItem(scenesKey, text);
      } catch {
        return;
      }
    },
  };
}
