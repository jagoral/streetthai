import type { Shown } from "./bar.ts";
import { find, findAll } from "./film-error.ts";
import { jumpTo } from "./glide.ts";
import { stopOfLight } from "./light-stops.ts";
import type { SceneMap } from "./scene-map.ts";
import { stopNames, type StopName } from "./times.ts";
import { isSceneOf } from "./watch-scenes.ts";

export interface FocusOptions {
  readonly page: HTMLElement;
  readonly signal: AbortSignal;
  getMap(): SceneMap;
  /** Where the visitor is. The lights have three stops on a phone, and all belong to one scene. */
  getScene(): StopName | undefined;
  isPhone(): boolean;
}

export function listenToFocus(options: FocusOptions): void {
  const { page, signal, getMap, getScene, isPhone } = options;
  page.addEventListener(
    "focusin",
    ({ target }) => {
      if (!(target instanceof HTMLElement)) return;
      const scene = target.closest<HTMLElement>(".scene");
      if (target.matches(belowFilm) && target.matches(":focus-visible"))
        target.scrollIntoView({ block: "nearest", behavior: "instant" });
      if (scene === null || scene === target) return;
      const isElsewhere = scene.classList.contains("is-gone");
      if (!isElsewhere && !target.matches(":focus-visible")) return;
      const { at, to } = target.dataset;
      if (!isElsewhere && to !== undefined) return;
      const bulb = isPhone() && at !== undefined ? stopOfLight(Number(at)) : undefined;
      const here = isElsewhere ? undefined : getScene();
      const place = getMap().placeOf(stopNamed(to ?? bulb ?? here ?? scene.dataset["stop"]));
      holdAgainstFocusScroll(place);
    },
    { signal },
  );
}

export function sceneInFocus(page: HTMLElement): StopName | undefined {
  const { activeElement } = document;
  const scene = activeElement?.closest<HTMLElement>(".scene");
  if (!activeElement || !scene || scene === activeElement || !page.contains(scene))
    return undefined;
  const { top, bottom } = activeElement.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight ? stopNamed(scene.dataset["stop"]) : undefined;
}

/**
 * The bar stands before all scenes, and the list is long. Tab goes on from what the visitor sees, not from the
 * first scene or the first row.
 */
export function listenToTab({ page, signal, getShown }: TabOptions): void {
  const bar = find<HTMLElement>(page, "#street-bar");
  page.addEventListener(
    "keydown",
    (event) => {
      const { key, target, shiftKey } = event;
      if (key !== "Tab" || shiftKey || !(target instanceof HTMLElement)) return;
      const isEndOfBar = target === findAll<HTMLElement>(bar, "a, button").filter(isSeen).at(-1);
      if (!isEndOfBar && target.id !== "all-topics") return;
      const shown = getShown();
      if (shown !== "questions") return focusScene(page, shown);
      const next = findAll<HTMLElement>(page, belowFilm).find(
        (one) => one.getBoundingClientRect().top > bar.offsetHeight,
      );
      if (next === undefined) return;
      event.preventDefault();
      next.focus();
    },
    { signal },
  );
}

export interface TabOptions extends Pick<FocusOptions, "page" | "signal"> {
  getShown(): Shown;
}

const belowFilm = ":is(#street-topics, #street-questions, #street-foot) :is(a, button)";

function isSeen(one: HTMLElement): boolean {
  return one.offsetWidth > 0 && getComputedStyle(one).visibility === "visible";
}

/** Tab and a screen reader then go on from the scene that a key or the wheel has led to. */
export function focusScene(page: HTMLElement, shown: Shown): void {
  const scene =
    shown === "questions"
      ? page.querySelector<HTMLElement>("#all-topics")
      : findAll<HTMLElement>(page, "section.scene").find((one) => isSceneOf(one, shown));
  scene?.focus({ preventScroll: true });
}

function holdAgainstFocusScroll(place: number): void {
  jumpTo(place);
  requestAnimationFrame(() => jumpTo(place));
}

function stopNamed(name: string | undefined): StopName {
  return stopNames.find((stop) => stop === name) ?? "glass";
}
