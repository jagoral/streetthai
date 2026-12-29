import type { Lamps } from "./lamps.ts";
import type { Places } from "./places.ts";
import { jumpTo, type Scroll } from "./scroll.ts";
import { stopNames, type StopName } from "./times.ts";

export interface FocusOptions {
  readonly page: HTMLElement;
  readonly scroll: Scroll;
  readonly signal: AbortSignal;
  getPlaces(): Places;
  getLamps(): Lamps;
  isPhone(): boolean;
}

export function listenToFocus(options: FocusOptions): void {
  const { page, scroll, signal, getPlaces, getLamps, isPhone } = options;
  page.addEventListener(
    "focusin",
    ({ target }) => {
      if (!(target instanceof HTMLElement) || !target.matches(":focus-visible")) return;
      const scene = target.closest<HTMLElement>(".scene");
      if (scene === null) return;
      scroll.halt();
      const { at, to } = target.dataset;
      if (at !== undefined) getLamps().name(Number(at));
      const bulb = isPhone() && at !== undefined ? stopOfBulb(Number(at)) : undefined;
      const place = getPlaces().placeOfStop(stopNamed(to ?? bulb ?? scene.dataset["stop"]));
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
