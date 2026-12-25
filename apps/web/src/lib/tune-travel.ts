/**
 * The tune that a screen change carries along. The words, the tone strokes and the ring of the row that was
 * tapped fly to their place on the next screen, syllable by syllable, and Back brings them home. Both places
 * name what they show in `data-tune`, and a ball that stands outside of it has the same name in `data-tune-ball`. Every part flies by itself, so its two pictures keep one shape. A part
 * that stands in another row of the line there stays with its own screen, because it would cross the others.
 */
let carried: Carried | undefined;

/**
 * Marks the parts that leave, before the old screen is captured. Nothing travels unless the whole line is
 * in sight. To Home only the ball flies, which then rides the stroke of the phrase there.
 * @returns whether a tune travels.
 */
export function leaveWithTune(from: string, to: string, isDeeper: boolean): boolean {
  if (from === "/hello") return false;
  const tune = tuneOf(isDeeper ? to : from);
  if (tune === undefined) return false;
  const line = partsOf(placeInSight(tune));
  const parts = to === "/" ? line.filter(({ name }) => name === ballPart) : line;
  if (parts.length === 0) return false;
  mark(parts);
  const syllables = parts.filter(({ name }) => name.startsWith("tune-stroke-")).length;
  const leads = isDeeper && !to.endsWith("/replies");
  const step = leads ? Math.min(longestStep, longestWait / Math.max(1, syllables - 1)) : 0;
  document.documentElement.style.setProperty("--tune-step", `${step}ms`);
  carried = { tune, toHome: to === "/", rows: new Map(parts.map(({ name, row }) => [name, row])) };
  return true;
}

/** Marks the parts that arrive. Call it when the new screen is in the page and before it is captured. */
export function landWithTune(): void {
  if (carried === undefined) return;
  const { tune, toHome, rows } = carried;
  carried = undefined;
  unmark();
  if (toHome) {
    const ball = document.querySelector<HTMLElement>(ballOfHome);
    if (ball !== null) mark([{ name: ballPart, row: 0, element: ball }]);
    return;
  }
  const isNewRing = (name: string) => name === ballPart && !rows.has(name);
  mark(
    partsOf(placeInSight(tune)).filter(
      ({ name, row }) => rows.get(name) === row || isNewRing(name),
    ),
  );
}

/** Forgets the last tune. Call it before every screen change. */
export function settleTune(): void {
  carried = undefined;
  unmark();
  document.documentElement.style.removeProperty("--tune-step");
}

/** What a screen is about, as `data-tune` names it. A Build-up has no tune, because its row shows no words. */
export function tuneOf(path: string): string | undefined {
  if (path === "/hello") return "hello";
  const [, kind, id] = /^\/(phrases|topics|food)\/(?!build\/)([^/]+)/.exec(path) ?? [];
  return kind === undefined || id === undefined ? undefined : `${kind}/${id}`;
}

interface Carried {
  readonly tune: string;
  readonly toHome: boolean;
  /** The row of the line that each part left from. */
  readonly rows: ReadonlyMap<string, number>;
}

interface Part {
  readonly name: string;
  readonly row: number;
  readonly element: HTMLElement;
}

const partMark = "data-tune-part";

/** In ms: how much later each syllable leaves than the one before it, and the last one than the first. */
const longestStep = 20;
const longestWait = 50;

const ballPart = "tune-ball-0";

/** The ball on Home: the one that still has to leave the row of the last phrase, or the only one. */
const ballOfHome = ':is([data-slot="path-ball-leaving"], [data-slot="path-ball"])';

/** What flies, by the name of its part. On Home a phrase is one stroke with the ball. */
const slots = {
  "tune-word": '[data-slot="tone-syllable-text"]',
  "tune-stroke":
    '[data-slot="tone-stroke"], [data-slot="path-stroke-done"], [data-slot="path-stroke"]:only-of-type',
  "tune-ball": '[data-slot="ring"], [data-slot="ball"], [data-slot="path-ball"]',
} as const;

function mark(parts: readonly Part[]): void {
  for (const { name, element } of parts) {
    element.setAttribute(partMark, "");
    element.style.setProperty("--tune", name);
  }
}

function unmark(): void {
  for (const part of document.querySelectorAll<HTMLElement>(`[${partMark}]`)) {
    part.removeAttribute(partMark);
    part.style.removeProperty("--tune");
  }
}

function placeInSight(tune: string): HTMLElement | undefined {
  const top = edgeOf('[data-slot="status-bar-ground"]', "bottom") ?? 0;
  const bottom = Math.min(
    edgeOf('[data-slot="tab-bar"]', "top") ?? window.innerHeight,
    edgeOf('[data-slot="screen-footer"]', "top") ?? window.innerHeight,
  );
  return [...document.querySelectorAll<HTMLElement>("[data-tune]")].find((place) => {
    const box = place.getBoundingClientRect();
    return (
      place.dataset["tune"] === tune && box.height > 0 && box.top >= top && box.bottom <= bottom
    );
  });
}

/** Where a bar that covers the screen starts or ends, or `undefined` when it does not show. */
function edgeOf(bar: string, side: "top" | "bottom"): number | undefined {
  const box = document.querySelector(bar)?.getBoundingClientRect();
  return box === undefined || box.height === 0 ? undefined : box[side];
}

function partsOf(place: HTMLElement | undefined): readonly Part[] {
  if (place === undefined) return [];
  const ball = document.querySelector<HTMLElement>(`[data-tune-ball="${place.dataset["tune"]}"]`);
  const tops = [...place.querySelectorAll("[data-tone]")].map(topOf);
  const rows = [...new Set(tops)];
  return Object.entries(slots).flatMap(([slot, selector]) =>
    (slot === "tune-ball" && ball !== null
      ? [ball]
      : [...place.querySelectorAll<HTMLElement>(selector)]
    )
      .filter((element) => element.getClientRects().length > 0)
      .map((element, index) => ({
        name: `${slot}-${index}`,
        row: slot === "tune-ball" ? 0 : Math.max(0, rows.indexOf(tops[index] ?? 0)),
        element,
      })),
  );
}

function topOf(element: Element): number {
  return Math.round(element.getBoundingClientRect().top);
}
