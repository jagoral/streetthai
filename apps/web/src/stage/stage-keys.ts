import { useLayoutEffect, useRef, type MouseEvent } from "react";

/** What each key does on the stage, by `KeyboardEvent.key`. */
export type StageKeys = Readonly<Record<string, (() => void) | undefined>>;

/** The event on the window just before a key acts on the stage. Its `detail` is the key. */
export const stageKeyEvent = "stagekey";

/**
 * The keys of a list and its stage. They are off in fields and in dialogs, with Ctrl, Alt or Cmd held, and
 * while a key is held down unless `held` has it. A control that has the focus keeps the keys that it uses
 * itself: a button Space and Enter, a link Enter, a tick box and a radio button Space, Enter and the
 * arrows. The rail keeps Enter and the arrows. Inside `[data-stage-keys]`, as on the open row of a list,
 * Space and Enter belong to the stage, inside `[data-stage-space]` only Space does, and a dialog with that mark leaves the keys on. Space on a radio button or a
 * polite word that is already chosen would do nothing, so the stage takes it. `takes` can leave a key alone
 * at the moment it is pressed, and `held` says what a key does again and again while it is held down.
 * The keys work from the moment the stage is drawn. An effect after that would leave a gap in which a key
 * goes to nobody, or to the stage that this one took the place of.
 */
export function useStageKeys(
  keys: StageKeys,
  takes: (key: string) => boolean = () => true,
  held: StageKeys = {},
): void {
  const current = useRef({ keys, takes, held });
  useLayoutEffect(() => {
    current.current = { keys, takes, held };
  });
  useLayoutEffect(() => {
    let isOnChosenWord = false;
    const look = ({ key, target }: KeyboardEvent) => {
      const word = target instanceof Element ? target.closest("[data-chosen-word]") : null;
      isOnChosenWord = key === " " && word !== null;
    };
    const press = (event: KeyboardEvent) => {
      const { key } = event;
      const action = current.current.keys[key];
      if (
        action === undefined ||
        !(isOnChosenWord || isForStage(event)) ||
        !current.current.takes(key)
      )
        return;
      event.preventDefault();
      if (event.repeat) {
        current.current.held[key]?.();
        return;
      }
      window.dispatchEvent(new CustomEvent(stageKeyEvent, { detail: key }));
      action();
    };
    const listening = new AbortController();
    const { signal } = listening;
    document.addEventListener("keydown", look, { capture: true, signal });
    document.addEventListener("keydown", press, { signal });
    return () => listening.abort();
  }, []);
}

/**
 * Give it to a switch or a rail item as `onMouseDown`: a mouse click then leaves the focus where it was,
 * and the keys of the stage keep working.
 */
export function keepFocus(event: MouseEvent): void {
  event.preventDefault();
}

/** Where every key belongs to something else. */
const fields = 'input:not([type="radio"], [type="checkbox"]), textarea, select, [contenteditable]';
const ticks = 'input[type="radio"], input[type="checkbox"]';
/** The strokes at the top of a page of steps are no such menu: they leave the keys on. */
const menus = 'nav:not([data-slot="trail"])';
/** The stroke of the open step, a button that does nothing. It keeps the focus after a step back. */
const openStroke = '[data-slot="trail"] [aria-current="step"]';
const pressesControls = new Set([" ", "Enter"]);
const movesInControls = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

/** Give it to a button that must not work again and again while Enter or Space is held, as `onKeyDown`. */
export function ignoreHeldKey(
  event: Pick<KeyboardEvent, "key" | "repeat" | "preventDefault">,
): void {
  if (event.repeat && pressesControls.has(event.key)) event.preventDefault();
}

function isForStage(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return false;
  if (document.querySelector('[role="dialog"]:not([data-stage-keys])') !== null) return false;
  const { target } = event;
  if (!(target instanceof Element)) return true;
  if (target.closest(fields) !== null) return false;
  if (event.key === " " && target.matches('input[type="radio"]:checked')) return true;
  if (event.key === " " && target.closest("[data-stage-space]") !== null) return true;
  const presses = pressesControls.has(event.key);
  const moves = movesInControls.has(event.key);
  if (target.matches(ticks)) return !presses && !moves;
  if (moves) return target.closest(menus) === null;
  if (!presses) return true;
  if (target.closest(openStroke) !== null) return true;
  return (
    target.closest("[data-stage-keys]") !== null ||
    target.closest(event.key === " " ? "button" : "a, button") === null
  );
}
