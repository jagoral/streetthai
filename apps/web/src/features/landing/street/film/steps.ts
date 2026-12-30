import type { Shown } from "./bar.ts";
import { find } from "./film-error.ts";
import { jumpTo, type Glide } from "./glide.ts";
import { createPushes, type Way } from "./pushes.ts";
import type { SceneMap } from "./scene-map.ts";

export interface StepsOptions {
  readonly page: HTMLElement;
  readonly signal: AbortSignal;
  readonly glide: Glide;
  getMap(): Pick<SceneMap, "gap" | "scenes">;
  onLead(to: Shown): void;
}

export function listenToSteps({ page, signal, glide, getMap, onLead }: StepsOptions): void {
  const film = find<HTMLElement>(page, "#street-film");
  const pushes = createPushes();
  let isSpent = false;

  function isInQuestions(way: Way): boolean {
    const end = film.offsetHeight;
    const place = glide.goal ?? window.scrollY;
    if (way < 0) return place > end + 1;
    return place > end - 1 && end - window.scrollY < almostThere;
  }

  function step(way: Way): Shown {
    const { gap, scenes } = getMap();
    const at = (glide.goal ?? window.scrollY) / gap;
    const last = scenes.length - 1;
    const next = way > 0 ? Math.floor(at + 0.01) + 1 : Math.min(last, Math.ceil(at - 0.01) - 1);
    const to = next > last ? undefined : scenes[Math.max(0, next)];
    glide.to(to === undefined ? film.offsetHeight : Math.max(0, next) * gap);
    return to?.name ?? "questions";
  }

  /** A key would scroll past the beginning of the list and leave the page between it and the last scene. */
  function goUpToFilm(event: KeyboardEvent): void {
    const [end, from] = [film.offsetHeight, glide.goal ?? window.scrollY];
    if (from > end + 2 * window.innerHeight) return;
    event.preventDefault();
    const way = event.key === "ArrowUp" ? oneLine : onePage * window.innerHeight;
    glide.to(Math.max(end, from - way));
  }

  function scrollUpToFilm(event: WheelEvent, delta: number): void {
    const [end, from] = [film.offsetHeight, glide.goal ?? window.scrollY];
    if (!event.cancelable || from > end + 1.5 * window.innerHeight) return;
    event.preventDefault();
    const place = Math.max(end, from + delta);
    if (glide.goal !== undefined || -delta >= oneNotch) glide.to(place);
    else jumpTo(place);
  }

  page.addEventListener(
    "wheel",
    (event) => {
      const { deltaX, deltaY, deltaMode, ctrlKey, metaKey, timeStamp, cancelable } = event;
      if (ctrlKey || metaKey || deltaY === 0 || Math.abs(deltaX) > Math.abs(deltaY)) return;
      const delta = deltaY * (pixelsOf[deltaMode] ?? 1);
      const way = pushes.read(delta, timeStamp);
      if (isInQuestions(delta > 0 ? 1 : -1)) {
        if (delta < 0) return scrollUpToFilm(event, delta);
        if (way !== undefined || pushes.isWheelTurning) isSpent = false;
        if (!cancelable || !(isSpent || glide.goal !== undefined)) return;
        event.preventDefault();
        if (!isSpent) glide.stopAt(film.offsetHeight + delta);
        return;
      }
      if (!cancelable) return;
      event.preventDefault();
      if (way === undefined) return;
      isSpent = true;
      onLead(step(way));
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
      if (way === undefined) return;
      if (isInQuestions(way)) {
        if (way < 0) goUpToFilm(event);
        return;
      }
      event.preventDefault();
      onLead(step(way));
    },
    { signal },
  );
}

const oneNotch = 50;
const oneLine = 60;
const onePage = 0.9;
const almostThere = 24;

const pixelsOf: readonly number[] = [1, 16, 400];

const wayOfKey: ReadonlyMap<string, Way> = new Map([
  ["ArrowDown", 1],
  ["PageDown", 1],
  [" ", 1],
  ["ArrowUp", -1],
  ["PageUp", -1],
]);
