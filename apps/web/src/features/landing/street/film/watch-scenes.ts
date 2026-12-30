import type { Shown } from "./bar.ts";
import { find } from "./film-error.ts";
import type { Plate } from "./plates.ts";
import type { SceneMap } from "./scene-map.ts";
import type { StopName } from "./times.ts";
import { put } from "./tracks.ts";
import type { Wardrobe } from "./wardrobe.ts";

export interface WatchOptions {
  readonly page: HTMLElement;
  readonly map: SceneMap;
  readonly plates: readonly Plate[];
  readonly wardrobe: Wardrobe;
  readonly signal: AbortSignal;
  onMove(at: number): void;
  onPass(shown: Shown): void;
  onLeave(): void;
  onArrive(stop: StopName): void;
}

export function watchScenes(options: WatchOptions): void {
  const { page, map, plates, wardrobe, signal, onMove, onPass, onLeave, onArrive } = options;
  const film = find<HTMLElement>(page, "#street-film");
  const root = document.documentElement;
  let resting: number | undefined;
  let passed: Shown | undefined;
  let middle = Number.NaN;
  let quiet: ReturnType<typeof setTimeout> | undefined;

  function prepare(around: number): void {
    if (middle === around) return;
    middle = around;
    for (const plate of plates) {
      const { holder, from, to } = plate;
      const isFar = to < around - 0.99 || from > around + 0.99;
      if (isFar === holder.hidden) continue;
      if (!isFar) put(plate, window.scrollY / map.gap);
      holder.hidden = isFar;
    }
  }

  function shownAt(at: number): Shown {
    if (window.scrollY > film.offsetHeight - 0.5 * map.gap) return "questions";
    return map.scenes[Math.min(Math.round(at), map.scenes.length - 1)]?.name ?? "glass";
  }

  function look(): void {
    const at = window.scrollY / map.gap;
    root.toggleAttribute(snaps, window.scrollY < film.offsetHeight - 2);
    onMove(at);
    const shown = shownAt(at);
    if (shown !== passed) {
      passed = shown;
      for (const scene of page.querySelectorAll<HTMLElement>(".scene")) {
        const isGone = !isSceneOf(scene, shown);
        wardrobe.toggle(scene, "is-gone", isGone);
        const { activeElement } = document;
        const isInside = scene !== activeElement && scene.contains(activeElement);
        if (isGone && isInside && activeElement instanceof HTMLElement) activeElement.blur();
      }
      onPass(shown);
    }
    const inFilm = Math.min(at, map.scenes.length - 1);
    if (Math.abs(inFilm - middle) > 1 + nearRest) prepare(Math.round(inFilm));
    const nearest = Math.round(at);
    const isAtRest = Math.abs(at - nearest) < nearRest && nearest < map.scenes.length;
    if (resting !== undefined && !(isAtRest && nearest === resting)) {
      onLeave();
      resting = undefined;
    }
    clearTimeout(quiet);
    if (isAtRest && resting === undefined)
      quiet = setTimeout(() => {
        resting = nearest;
        prepare(nearest);
        const name = map.scenes[nearest]?.name;
        if (name !== undefined) onArrive(name);
      }, afterLastMove);
  }

  prepare(Math.min(Math.round(window.scrollY / map.gap), map.scenes.length - 1));
  look();
  window.addEventListener("scroll", look, { passive: true, signal });
  signal.addEventListener("abort", () => {
    clearTimeout(quiet);
    root.removeAttribute(snaps);
  });
}

const nearRest = 0.004;
const afterLastMove = 90;
const snaps = "data-snaps";

const scenesOfLights: ReadonlySet<Shown> = new Set(["lights", "roof", "last-light"]);

export function isSceneOf({ id }: HTMLElement, shown: Shown): boolean {
  if (id === "street-tone") return shown === "far" || shown === "near";
  if (id === "street-lights" || id === "street-topic" || id === "street-beam")
    return scenesOfLights.has(shown);
  return id === `street-${shown}`;
}
