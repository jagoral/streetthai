import { jumpTo } from "./glide.ts";
import { stopOfLight } from "./light-stops.ts";
import type { SceneMap } from "./scene-map.ts";
import { stopNames, type StopName } from "./times.ts";

export interface FocusOptions {
  readonly page: HTMLElement;
  readonly signal: AbortSignal;
  getMap(): SceneMap;
  isPhone(): boolean;
}

export function listenToFocus(options: FocusOptions): void {
  const { page, signal, getMap, isPhone } = options;
  page.addEventListener(
    "focusin",
    ({ target }) => {
      if (!(target instanceof HTMLElement)) return;
      const scene = target.closest<HTMLElement>(".scene");
      if (scene === null) return;
      const isElsewhere = scene.classList.contains("is-gone");
      if (!isElsewhere && !target.matches(":focus-visible")) return;
      const { at, to } = target.dataset;
      const bulb = isPhone() && at !== undefined ? stopOfLight(Number(at)) : undefined;
      const place = getMap().placeOf(stopNamed(to ?? bulb ?? scene.dataset["stop"]));
      holdAgainstFocusScroll(place);
    },
    { signal },
  );
}

function holdAgainstFocusScroll(place: number): void {
  jumpTo(place);
  requestAnimationFrame(() => jumpTo(place));
}

function stopNamed(name: string | undefined): StopName {
  return stopNames.find((stop) => stop === name) ?? "glass";
}
