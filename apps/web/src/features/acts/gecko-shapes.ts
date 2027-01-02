export type Point = readonly [x: number, y: number];

/** A point of a spine, with how thick the body is there. */
export type Bone = readonly [x: number, y: number, thick: number];

export interface Spine {
  /** `along` from 0 to 1, `across` from -1 to 1, and `further` units along it. */
  at(along: number, across: number, further?: number): Bone;
  /** The outline between two lines across it. */
  strip(from: number, to: number, left: Across, right: Across, steps?: number): string;
  readonly start: Bone;
  readonly end: Bone;
}

export type Across = number | ((along: number) => number);

export interface Limb {
  /** Shoulder or hip, elbow or knee, and the foot. */
  readonly bones: readonly [Bone, Bone, Bone];
  /** Where its toes point, in degrees. */
  readonly toes: number;
  readonly size: number;
}

export type Foot = keyof typeof limbs;

/** The gecko as he stands on his wall and asks. He looks along x, and his near side is below. */
export const limbs = {
  armNear: {
    bones: [
      [-40, 7, 13],
      [-24, 36, 10.5],
      [6, 52, 7.6],
    ],
    toes: 26,
    size: 1.12 * 1.06,
  },
  armFar: {
    bones: [
      [-40, -2, 15],
      [-54, -31, 11],
      [-38, -54, 8],
    ],
    toes: -62,
    size: 1.12,
  },
  legNear: {
    bones: [
      [-120, 6, 16],
      [-97, 35, 12],
      [-115, 61, 8],
    ],
    toes: 108,
    size: 1.12,
  },
  legFar: {
    bones: [
      [-118, -3, 17],
      [-142, -31, 12],
      [-170, -40, 8],
    ],
    toes: -170,
    size: 1.12,
  },
} as const satisfies Readonly<Record<string, Limb>>;

export const back: readonly Bone[] = [
  [0, 0, 18.5],
  [-24, 0, 18.5],
  [-52, 0, 24],
  [-84, 1, 27],
  [-114, 2, 24],
  [-142, 5, 17],
];

/** From its root, which is the end of the back. */
export const tailRoot: readonly Bone[] = [
  [0, 0, 17],
  [-14, 3, 15.8],
  [-30, 10, 15.6],
  [-50, 23, 15],
  [-68, 43, 13.5],
  [-73, 68, 11.5],
  [-62, 92, 9.4],
];

export const tailTip: readonly Bone[] = [
  [-38, 106, 7.6],
  [-8, 109, 6.2],
  [16, 104, 5],
  [33, 95, 4.2],
];

/** The pale marks on his small drawing: where on the back, and how large. */
export const backMarks: readonly Bone[] = [
  [0.37, 0.5, 5],
  [0.51, 0.55, 6.2],
  [0.655, 0.56, 5.6],
  [0.785, 0.7, 4.2],
  [0.58, -0.08, 5],
];

/** The rings of his small drawing: where on the tail, and how wide. */
export const tailRings: readonly Point[] = [
  [0.16, 0.05],
  [0.32, 0.05],
  [0.47, 0.048],
  [0.61, 0.045],
  [0.74, 0.04],
];

export const headTilt = -3;
export const headSize = 1.2;

export function outline(points: readonly (Point | Bone)[]): string {
  return `M${written(nth(points, 0))}${curve(points, true)}Z`;
}

export function between(one: readonly (Point | Bone)[], other: readonly (Point | Bone)[]): string {
  return `M${written(nth(one, 0))}${curve(one, false)}L${written(nth(other, 0))}${curve(other, false)}Z`;
}

export function turned([x, y]: Point, degrees: number): Point {
  const angle = (degrees * Math.PI) / 180;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [x * c - y * s, x * s + y * c];
}

export function spine(bones: readonly Bone[], soft = 24): Spine {
  const line = softened(sampled(bones, 10), soft);
  const across = line.map((_, i): Point => {
    const a = nth(line, Math.max(0, i - 1));
    const b = nth(line, Math.min(line.length - 1, i + 1));
    const [x, y] = [b[0] - a[0], b[1] - a[1]];
    const long = Math.hypot(x, y) || 1;
    return [-y / long, x / long];
  });
  const last = line.length - 1;

  function at(along: number, side: number, further = 0): Bone {
    const place = Math.max(0, Math.min(last, along * last));
    const i = Math.min(last - 1, Math.floor(place));
    const k = place - i;
    const [a, b] = [nth(line, i), nth(line, i + 1)];
    const [m, n] = [nth(across, i), nth(across, i + 1)];
    const thick = mix(a[2], b[2], k);
    const [nx, ny] = [mix(m[0], n[0], k), mix(m[1], n[1], k)];
    const long = Math.hypot(nx, ny) || 1;
    return [
      mix(a[0], b[0], k) + (nx / long) * thick * side + (ny / long) * further,
      mix(a[1], b[1], k) + (ny / long) * thick * side - (nx / long) * further,
      thick,
    ];
  }

  function edge(from: number, to: number, side: Across, steps: number): readonly Bone[] {
    return Array.from({ length: steps + 1 }, (_, i) =>
      at(from + ((to - from) * i) / steps, typeof side === "function" ? side(i / steps) : side),
    );
  }

  return {
    at,
    strip: (from, to, left, right, steps = 7) =>
      between(edge(from, to, left, steps), edge(from, to, right, steps).toReversed()),
    start: nth(line, 0),
    end: nth(line, last),
  };
}

export interface LimbDrawn {
  readonly skin: string;
  readonly shade: string;
  /** From the joint. */
  readonly foot: Point;
}

export function limbDrawn(bones: readonly Bone[], soft = 16): LimbDrawn {
  const [x, y] = nth(bones, 0);
  const line = spine(
    bones.map(([a, b, thick]) => [a - x, b - y, thick]),
    soft,
  );
  return {
    skin: line.strip(0, 1, -1, 1),
    shade: line.strip(0.2, 0.9, 1, (t) => 1 - 0.42 * swell(t), 6),
    foot: [line.end[0], line.end[1]],
  };
}

/** The corner between the near arm and the body. */
export function armpit(arm: readonly Bone[], along: number): string {
  const line = spine(arm, 16);
  const [p, q] = [line.at(along, -1), line.at(along + 0.02, -1)];
  const x = p[0] + ((18.4 - p[1]) * (q[0] - p[0])) / (q[1] - p[1]);
  return `M${short(x + 15)} 18.400Q${short(x)} 18.400 ${written(p)}L${written(line.at(along, 0.3))}L${written(line.at(0.1, 0))}L${short(x + 15)} 8Z`;
}

export function belly(body: Spine): string {
  return body.strip(0.3, 0.86, -1, (t) => -1 + 0.4 * swell(t));
}

export function tailShade(tail: Spine): string {
  return tail.strip(0.03, 0.95, -1, (t) => -1 + 0.36 * Math.min(1, swell(t) * 1.3), 13);
}

/** A band around the tail: curved across it, and flush with its edge. */
export function ring(tail: Spine, [along, wide]: Point): string {
  const end = along + wide;
  const bow = tail.at(along, 0)[2] * 0.6;
  const over = (t: number) => written(tail.at(t, 0, bow));
  const side = (u: number, a: number, b: number) => {
    const [from, to, middle] = [tail.at(a, u), tail.at(b, u), tail.at((a + b) / 2, u)];
    const bent: Point = [
      2 * middle[0] - (from[0] + to[0]) / 2,
      2 * middle[1] - (from[1] + to[1]) / 2,
    ];
    return `Q${written(bent)} ${written(to)}`;
  };
  return `M${written(tail.at(along, -1))}Q${over(along)} ${written(tail.at(along, 1))}${side(1, along, end)}Q${over(end)} ${written(tail.at(end, -1))}${side(-1, end, along)}Z`;
}

/** The head with its mouth shut. The neck stays where the body is, however the head turns. */
export function skull(tilt: number, size: number): string {
  const neck = (x: number, y: number): Point => {
    const [a, b] = turned([x, y], -tilt);
    return [a / size, b / size];
  };
  return outline([
    neck(-36, -15),
    neck(-23, -18.4),
    ...crown,
    ...chin,
    [20, 26.5],
    [4, 23.5],
    neck(-20, 18.4),
    neck(-36, 15),
  ]);
}

export const crown: readonly Point[] = [
  [-3, -21.5],
  [8, -30],
  [21, -41],
  [37, -45.5],
  [53, -41],
  [66, -32.5],
  [79, -26],
  [90, -19],
  [97, -9],
  [96, 0.5],
];

export const chin: readonly Point[] = [
  [89, 8.5],
  [74, 14.5],
  [56, 19.5],
  [38, 24.5],
];

export function short(value: number): number {
  return Number(value.toFixed(1));
}

export function written([x, y]: Point | Bone): string {
  return `${short(x)} ${short(y)}`;
}

export function swell(t: number): number {
  return Math.sin(Math.PI * t) ** 0.6;
}

export function mix(from: number, to: number, k: number): number {
  return from + (to - from) * k;
}

function curve(points: readonly (Point | Bone)[], isClosed: boolean, k = 1 / 6): string {
  const { length } = points;
  const at = (i: number) =>
    nth(points, isClosed ? (i + length) % length : Math.max(0, Math.min(length - 1, i)));
  let d = "";
  for (let i = 0; i < (isClosed ? length : length - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${short(b[0] + (c[0] - a[0]) * k)} ${short(b[1] + (c[1] - a[1]) * k)} ${short(c[0] - (e[0] - b[0]) * k)} ${short(c[1] - (e[1] - b[1]) * k)} ${written(c)}`;
  }
  return d;
}

function sampled(bones: readonly Bone[], steps: number): readonly Bone[] {
  const points: Bone[] = [];
  const last = bones.length - 1;
  for (let i = 0; i < last; i++) {
    const a = nth(bones, Math.max(0, i - 1));
    const b = nth(bones, i);
    const c = nth(bones, i + 1);
    const e = nth(bones, Math.min(last, i + 2));
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      points.push([
        through(a[0], b[0], c[0], e[0], t),
        through(a[1], b[1], c[1], e[1], t),
        through(a[2], b[2], c[2], e[2], t),
      ]);
    }
  }
  points.push(nth(bones, last));
  return points;
}

function through(a: number, b: number, c: number, e: number, t: number): number {
  return (
    0.5 *
    (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3)
  );
}

function softened(points: readonly Bone[], times: number): readonly Bone[] {
  let line = points;
  for (let n = 0; n < times; n++) {
    const before = line;
    line = before.map((point, i) => {
      const [a, c] = [before[i - 1], before[i + 1]];
      if (a === undefined || c === undefined) return point;
      return [
        (a[0] + 2 * point[0] + c[0]) / 4,
        (a[1] + 2 * point[1] + c[1]) / 4,
        (a[2] + 2 * point[2] + c[2]) / 4,
      ];
    });
  }
  return line;
}

function nth<Item>(list: readonly Item[], index: number): Item {
  const item = list[index];
  if (item === undefined) throw new RangeError(`there is no point ${index} of ${list.length}`);
  return item;
}
