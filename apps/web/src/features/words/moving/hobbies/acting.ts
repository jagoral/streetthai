/** Where a part of a drawing is. What a key leaves out stays as it was. */
export interface Pose {
  readonly x?: number;
  readonly y?: number;
  /** Degrees, clockwise. */
  readonly r?: number;
  readonly sx?: number;
  readonly sy?: number;
  /** How much of it one sees, from 0 to 1. */
  readonly o?: number;
}

export type Ease = keyof typeof eases;

/** A moment in milliseconds from the start of the voice, the pose at that moment, and how the part gets there. */
export type Key = readonly [at: number, pose: Pose, ease?: Ease];

/** What one part does. `0` is its place before the voice, `1` and `2` are the two steps of the picture. */
export interface Act {
  readonly 0?: Pose;
  readonly 1?: readonly Key[];
  readonly 2?: readonly Key[];
}

/** The acts of a drawing by the names of its parts. */
export type Acts = Readonly<Record<string, Act>>;

/**
 * Writes the styles of one word. At rest a part stands where its step ends, so with reduced motion the still
 * picture says the word, and each movement only begins somewhere else.
 */
export function actingStyles(word: string, acts: Acts): string {
  const still: string[] = [];
  const moving: string[] = [];
  const frames: string[] = [];
  for (const [part, act] of Object.entries(acts)) {
    const name = `.${partClass(part)}`;
    const { start, first, second } = momentsOf(act);
    still.push(`${name}{${declare(start)}}`);
    let end = start;
    for (const [step, moments] of [
      [1, first],
      [2, second],
    ] as const) {
      end = moments.at(-1)?.pose ?? end;
      still.push(`[data-step="${step}"] ${name}{${declare(end)}}`);
      const length = moments.at(-1)?.at ?? 0;
      if (length === 0) continue;
      const keyframes = `${word}-${step}-${part}`;
      moving.push(
        `[data-step="${step}"]:not([data-next]) ${name}{animation:${keyframes} ${length}ms var(--voice-at) backwards}`,
      );
      frames.push(
        `@keyframes ${keyframes}{${moments
          .map(
            ({ at, pose, ease }) =>
              `${round((at / length) * 100)}%{${declare(pose)};animation-timing-function:${ease}}`,
          )
          .join("")}}`,
      );
    }
  }
  return `[data-picture="${word}"]{${still.join("")}@media (prefers-reduced-motion:no-preference){${moving.join("")}}}${frames.join("")}`;
}

export function partClass(part: string): string {
  return `act-${part}`;
}

/** The same keys again and again, `every` milliseconds apart. */
export function again(times: number, every: number, keys: readonly Key[], from = 0): Key[] {
  return Array.from({ length: times }, (_, turn) =>
    keys.map(([at, pose, ease]): Key => [
      from + turn * every + at,
      pose,
      ...(ease === undefined ? [] : ([ease] as const)),
    ]),
  ).flat();
}

const atRest: Required<Pose> = { x: 0, y: 0, r: 0, sx: 1, sy: 1, o: 1 };

const eases = {
  linear: "linear",
  in: "cubic-bezier(.5,0,.9,.6)",
  out: "cubic-bezier(.15,.65,.4,1)",
  inOut: "cubic-bezier(.45,0,.4,1)",
  over: "cubic-bezier(.3,1.5,.5,1)",
  hold: "steps(1,end)",
} as const;

/** A moment of a part with nothing left out, and the easing that leads to the next one. */
interface Moment {
  readonly at: number;
  readonly pose: Required<Pose>;
  readonly ease: string;
}

/** The moments of both steps. The second step begins where the first one ends. */
function momentsOf(act: Act) {
  const start = { ...atRest, ...act[0] };
  const first = follow(start, act[1]);
  const second = follow(first.at(-1)?.pose ?? start, act[2]);
  return { start, first, second };
}

function follow(start: Required<Pose>, keys: readonly Key[] = []): Moment[] {
  if (keys.length === 0) return [];
  const moments: Moment[] = [];
  let pose = start;
  if (keys[0]?.[0] !== 0) moments.push({ at: 0, pose, ease: eases.inOut });
  for (const [at, change, ease = "inOut"] of keys) {
    pose = { ...pose, ...change };
    const before = moments.at(-1);
    if (before) moments[moments.length - 1] = { ...before, ease: eases[ease] };
    moments.push({ at, pose, ease: eases.inOut });
  }
  return moments;
}

function declare({ x, y, r, sx, sy, o }: Required<Pose>): string {
  const turn = r === 0 ? "" : ` rotate(${round(r)}deg)`;
  const size = sx === 1 && sy === 1 ? "" : ` scale(${round(sx)},${round(sy)})`;
  return `transform:translate(${round(x)}px,${round(y)}px)${turn}${size};opacity:${o}`;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
