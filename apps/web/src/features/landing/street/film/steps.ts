import { find } from "./film-error.ts";
import type { Glide } from "./glide.ts";
import { createPushes, type Way } from "./pushes.ts";
import type { SceneMap } from "./scene-map.ts";

export interface StepsOptions {
  readonly page: HTMLElement;
  readonly signal: AbortSignal;
  readonly glide: Glide;
  getMap(): SceneMap;
}

export function listenToSteps({ page, signal, glide, getMap }: StepsOptions): void {
  const film = find<HTMLElement>(page, "#street-film");
  const pushes = createPushes();
  let isSpent = false;

  function isFree(way: Way): boolean {
    const end = film.offsetHeight;
    if (glide.goal !== undefined) return false;
    return way > 0 ? window.scrollY > end - 1 : window.scrollY > end + 1;
  }

  function step(way: Way): void {
    const { gap, scenes } = getMap();
    const at = (glide.goal ?? window.scrollY) / gap;
    const next = way > 0 ? Math.floor(at + 0.01) + 1 : Math.ceil(at - 0.01) - 1;
    glide.to(next < scenes.length ? Math.max(0, next) * gap : film.offsetHeight);
  }

  page.addEventListener(
    "wheel",
    (event) => {
      const { deltaX, deltaY, deltaMode, ctrlKey, metaKey, timeStamp, cancelable } = event;
      if (ctrlKey || metaKey || deltaY === 0 || Math.abs(deltaX) > Math.abs(deltaY)) return;
      const way = pushes.read(deltaY * (pixelsOf[deltaMode] ?? 1), timeStamp);
      if (isFree(deltaY > 0 ? 1 : -1)) {
        if (way !== undefined) isSpent = false;
        if (isSpent && cancelable) event.preventDefault();
        return;
      }
      if (!cancelable) return;
      event.preventDefault();
      if (way === undefined) return;
      isSpent = true;
      step(way);
    },
    { passive: false, signal },
  );

  window.addEventListener(
    "keydown",
    (event) => {
      const { key, target, shiftKey, altKey, ctrlKey, metaKey, defaultPrevented } = event;
      if (defaultPrevented || altKey || ctrlKey || metaKey) return;
      const isPressing = target instanceof Element && target.closest("a, button") !== null;
      const isHere = target === document.body || (target instanceof Node && page.contains(target));
      if (!isHere || (key === " " && isPressing)) return;
      const way = key === " " && shiftKey ? -1 : wayOfKey.get(key);
      if (way === undefined || isFree(way)) return;
      event.preventDefault();
      step(way);
    },
    { signal },
  );
}

const pixelsOf: readonly number[] = [1, 16, 400];

const wayOfKey: ReadonlyMap<string, Way> = new Map([
  ["ArrowDown", 1],
  ["PageDown", 1],
  [" ", 1],
  ["ArrowUp", -1],
  ["PageUp", -1],
]);
