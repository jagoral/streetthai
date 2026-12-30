import { find, findAll } from "./film-error.ts";

export interface LightKeysOptions {
  readonly page: HTMLElement;
  readonly signal: AbortSignal;
  getChosen(): number;
  onChoose(at: number): void;
}

/** The Tab key reaches the chosen light, and the arrow keys go along the string. */
export function listenToLightKeys({ page, signal, getChosen, onChoose }: LightKeysOptions): void {
  const lights = findAll<HTMLElement>(page, ".bulb");
  find<HTMLElement>(page, "#street-bulbs").addEventListener(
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
