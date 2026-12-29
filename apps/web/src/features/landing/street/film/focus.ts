import { jumpTo } from "./glide.ts";
import type { Lamps } from "./lamps.ts";
import type { SceneMap } from "./scene-map.ts";
import { stopNames, type StopName } from "./times.ts";

export interface FocusOptions {
  readonly page: HTMLElement;
  readonly signal: AbortSignal;
  getMap(): SceneMap;
  getLamps(): Lamps;
  isPhone(): boolean;
}

export function listenToFocus(options: FocusOptions): void {
  const { page, signal, getMap, getLamps, isPhone } = options;
  page.addEventListener(
    "focusin",
    ({ target }) => {
      if (!(target instanceof HTMLElement) || !target.matches(":focus-visible")) return;
      const scene = target.closest<HTMLElement>(".scene");
      if (scene === null) return;
      const { at, to } = target.dataset;
      if (at !== undefined) getLamps().name(Number(at));
      const bulb = isPhone() && at !== undefined ? stopOfBulb(Number(at)) : undefined;
      const place = getMap().placeOf(stopNamed(to ?? bulb ?? scene.dataset["stop"]));
      holdAgainstFocusScroll(place);
    },
    { signal },
  );
}

function stopOfBulb(at: number): StopName | undefined {
  if (at >= firstBulbOfLastPart) return "last-light";
  return at >= firstBulbOfRoof ? "roof" : undefined;
}

const firstBulbOfRoof = 7;
const firstBulbOfLastPart = 17;

function holdAgainstFocusScroll(place: number): void {
  jumpTo(place);
  requestAnimationFrame(() => jumpTo(place));
}

function stopNamed(name: string | undefined): StopName {
  return stopNames.find((stop) => stop === name) ?? "glass";
}
