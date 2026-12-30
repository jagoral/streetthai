import { find, findAll } from "./film-error.ts";

export interface LightChoiceOptions {
  readonly page: HTMLElement;
  readonly signal: AbortSignal;
  getChosen(): number;
  onChoose(at: number): void;
}

/**
 * The Tab key reaches the chosen light, and the arrow keys go along the string. A mouse has to stay on a light
 * for a moment, because the way from a light to its phrase leads over other lights.
 */
export function listenToLights({ page, signal, getChosen, onChoose }: LightChoiceOptions): void {
  const string = find<HTMLElement>(page, "#street-bulbs");
  const lights = findAll<HTMLElement>(page, ".bulb");
  let pointedAt: number | undefined;
  let staying: ReturnType<typeof setTimeout> | undefined;
  let mouse: Pick<PointerEvent, "clientX" | "clientY"> | undefined;

  function pointAt(at: number | undefined): void {
    if (at === pointedAt) return;
    pointedAt = at;
    clearTimeout(staying);
    if (at !== undefined && at !== getChosen()) staying = setTimeout(() => onChoose(at), aMoment);
  }

  page.addEventListener(
    "pointermove",
    ({ target, pointerType, clientX, clientY }) => {
      if (pointerType !== "mouse" || !(target instanceof Element)) return;
      // PLATFORM: Safari sends a pointermove when the page slides under a mouse that rests.
      if (mouse?.clientX === clientX && mouse.clientY === clientY) return;
      mouse = { clientX, clientY };
      const at = lights.findIndex((light) => light === target);
      pointAt(at === -1 ? undefined : at);
    },
    { signal, passive: true },
  );
  string.addEventListener("pointerout", () => pointAt(undefined), { signal });
  signal.addEventListener("abort", () => clearTimeout(staying));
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

const aMoment = 90;

function nextLight(key: string, at: number, count: number): number | undefined {
  if (key === "ArrowRight") return Math.min(at + 1, count - 1);
  if (key === "ArrowLeft") return Math.max(at - 1, 0);
  if (key === "Home") return 0;
  return key === "End" ? count - 1 : undefined;
}
