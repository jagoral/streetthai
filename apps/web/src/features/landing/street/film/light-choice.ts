import { find, findAll } from "./film-error.ts";

export interface LightChoiceOptions {
  readonly page: HTMLElement;
  readonly signal: AbortSignal;
  getChosen(): number;
  onChoose(at: number): void;
  /** The light under the mouse, or none. */
  onPoint(at: number | undefined): void;
}

/**
 * The Tab key reaches the chosen light, and the arrow keys go along the string. A mouse over a light only shows
 * that it can be clicked: the page would change on every way across the string.
 */
export function listenToLights(options: LightChoiceOptions): void {
  const { page, signal, getChosen, onChoose, onPoint } = options;
  const string = find<HTMLElement>(page, "#street-bulbs");
  const lights = findAll<HTMLElement>(page, ".bulb");
  string.addEventListener(
    "pointerover",
    ({ target, pointerType }) => {
      const at = lights.findIndex((light) => light === target);
      if (pointerType === "mouse") onPoint(at === -1 ? undefined : at);
    },
    { signal, passive: true },
  );
  string.addEventListener("pointerout", () => onPoint(undefined), { signal, passive: true });
  string.addEventListener(
    "keydown",
    (event) => {
      const to = nextLight(event.key, getChosen(), lights.length);
      if (to === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      onChoose(to);
      lights[to]?.focus({ preventScroll: true });
    },
    { signal },
  );
}

function nextLight(key: string, at: number, count: number): number | undefined {
  if (key === "ArrowRight") return Math.min(at + 1, count - 1);
  if (key === "ArrowLeft") return Math.max(at - 1, 0);
  if (key === "Home") return 0;
  return key === "End" ? count - 1 : undefined;
}
