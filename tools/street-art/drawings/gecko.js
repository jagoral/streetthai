// The gecko. It sets one function, which returns one whole <svg> as text:
//
//   draw({ place, size, mood, theme })
//
//   place  "wall"        he is large on the wall, with lamp, moth and door (342 x 262)
//          "wall-small"  a plain wall, he is on its left and about 120 px long on a phone of 390 px. What may stand on it is in wall.js
//          "picture"     his round picture; under 60 px it has fewer spots and a larger eye
//          "alone"       only he, on no background, in a square
//   size   the width in px (342, 342, 56 and 240 if you leave it out)
//   mood   "asks", "sure", "wrong", "right", "asleep"
//   theme  "light", "dark"
//
// To move him, give a CSS transform to a part. Each one turns around its own joint, so leave transform-origin alone:
//   [data-part=eyes] scaleY(.08) is a blink, [data-part=head] rotate(3deg) a nod, [data-part=tail] rotate(-5deg) a swing.
//   Other parts: lids, brow, trunk, arm-near, arm-far, leg-near, leg-far. On the wall his shadow has the same parts and moves along.

const f1 = (v) => +v.toFixed(1);
const pt = (p) => `${f1(p[0])} ${f1(p[1])}`;
const turn = ([x, y], a) => {
  const t = (a * Math.PI) / 180,
    c = Math.cos(t),
    s = Math.sin(t);
  return [x * c - y * s, x * s + y * c];
};
const curve = (P, closed, k = 1 / 6) => {
  const n = P.length,
    at = (i) => (closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]);
  let d = "";
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      e = at(i + 2);
    d += `C${f1(b[0] + (c[0] - a[0]) * k)} ${f1(b[1] + (c[1] - a[1]) * k)} ${f1(c[0] - (e[0] - b[0]) * k)} ${f1(c[1] - (e[1] - b[1]) * k)} ${pt(c)}`;
  }
  return d;
};
export const blob = (P) => `M${pt(P[0])}${curve(P, true)}Z`;
const band = (A, B) => `M${pt(A[0])}${curve(A)}L${pt(B[0])}${curve(B)}Z`;
const sample = (P, m) => {
  const o = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(0, i - 1)],
      b = P[i],
      c = P[i + 1],
      e = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < m; k++) {
      const t = k / m,
        g = (q) =>
          0.5 *
          (2 * b[q] +
            (c[q] - a[q]) * t +
            (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * t * t +
            (3 * b[q] - a[q] - 3 * c[q] + e[q]) * t ** 3);
      o.push([g(0), g(1), g(2)]);
    }
  }
  o.push(P[P.length - 1]);
  return o;
};
// a spine: points with a thickness. at(t, u, s): t along it (0..1), u across it (-1..1), s further along it
const spine = (P, soft = 24) => {
  let S = sample(P, 10);
  for (let j = 0; j < soft; j++)
    S = S.map((p, i) =>
      i && i < S.length - 1 ? p.map((v, q) => (S[i - 1][q] + 2 * v + S[i + 1][q]) / 4) : p,
    );
  const N = S.map((_, i) => {
      const a = S[Math.max(0, i - 1)],
        b = S[Math.min(S.length - 1, i + 1)],
        x = b[0] - a[0],
        y = b[1] - a[1],
        l = Math.hypot(x, y) || 1;
      return [-y / l, x / l];
    }),
    n = S.length - 1;
  const at = (t, u, s = 0) => {
    const q = Math.max(0, Math.min(n, t * n)),
      i = Math.min(n - 1, Math.floor(q)),
      k = q - i,
      mix = (a, b) => a + (b - a) * k,
      r = mix(S[i][2], S[i + 1][2]),
      nx = mix(N[i][0], N[i + 1][0]),
      ny = mix(N[i][1], N[i + 1][1]),
      l = Math.hypot(nx, ny) || 1;
    return [
      mix(S[i][0], S[i + 1][0]) + (nx / l) * r * u + (ny / l) * s,
      mix(S[i][1], S[i + 1][1]) + (ny / l) * r * u - (nx / l) * s,
      r,
    ];
  };
  const side = (a, b, u, c) =>
    Array.from({ length: c + 1 }, (_, i) =>
      at(a + ((b - a) * i) / c, typeof u === "function" ? u(i / c) : u),
    );
  return {
    at,
    strip: (a, b, u, v, c = 7) => band(side(a, b, u, c), side(a, b, v, c).toReversed()),
    end: S[n],
    start: S[0],
  };
};
export const dot = ([x, y], r, fill) =>
  `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${fill}"/>`;
export const egg = ([x, y], rx, ry, a, fill) =>
  `<ellipse rx="${f1(rx)}" ry="${f1(ry)}" fill="${fill}" transform="translate(${f1(x)} ${f1(y)})${a ? ` rotate(${f1(a)})` : ""}"/>`;
const line = (P, fill, w = 1) =>
  `<path d="${spine(
    P.map(([x, y, r]) => [x, y, r * w]),
    3,
  ).strip(0, 1, -1, 1, 6)}" fill="${fill}"/>`;
const part = (name, [x, y], html, more = "") =>
  `<g transform="translate(${f1(x)} ${f1(y)})${more}"><g data-part="${name}">${html}</g></g>`;
const wave = (t) => Math.sin(Math.PI * t) ** 0.6;

const COLOURS = {
  light: {
    b: "#f07a5f",
    l: "#e2694f",
    d: "#d65d49",
    u: "#bb4a3f",
    p: "#fbb598",
    q: "#f29c80",
    s: "#b4e6df",
    i: "#ffdf9c",
    ink: "#3a1f35",
    in: "#8a3040",
    hi: "#fff",
  },
  dark: {
    b: "#f07a5f",
    l: "#e0664f",
    d: "#d25b48",
    u: "#b3463c",
    p: "#f6ac90",
    q: "#ea9379",
    s: "#aee2db",
    i: "#ffe0a2",
    ink: "#311a31",
    in: "#7f2b3b",
    hi: "#fff",
  },
};

// one toe: narrow, then a broad flat pad like a small paddle. Used twenty times
const mirror = (P) => [...P, ...[...P].toReversed().map(([x, y]) => [x, -y])];
const TOE = blob(
    mirror([
      [0, 5.2],
      [8, 4.8],
      [11.5, 3.1],
      [14.3, 3.1],
      [18, 5.2],
      [21.6, 5.1],
      [23.8, 2.8],
    ]),
  ),
  PAD = blob(
    mirror([
      [16.4, 1.8],
      [18.5, 3.5],
      [21.2, 3.4],
      [22.3, 1.7],
    ]),
  );
const foot = (C, p, dir, far, k = 1, tone = C.b) =>
  `<g transform="translate(${pt(p)}) rotate(${dir}) scale(${k})" fill="${tone}"><ellipse cx="1.500" rx="8.500" ry="8.800"/>${[
    [-84, 0.8],
    [-43, 0.94],
    [-4, 1.02],
    [35, 0.96],
    [77, 0.8],
  ]
    .map(
      ([a, l]) =>
        `<g transform="rotate(${a}) scale(${l})"><path d="${TOE}"/>${C.flat ? "" : `<path d="${PAD}" fill="${far ? C.q : C.p}"/>`}</g>`,
    )
    .join("")}</g>`;
const leg = (C, name, P, dir, { far, spots = [], k, soft = 16, deep } = {}) => {
  const tone = far ? C.d : C.b,
    shade = deep ? C.d : C.l;
  const [x, y] = P[0],
    L = spine(
      P.map((p) => [p[0] - x, p[1] - y, p[2]]),
      soft,
    );
  return part(
    name,
    P[0],
    `${dot(L.start, L.start[2], tone)}<path d="${L.strip(0, 1, -1, 1)}" fill="${tone}"/>${far || C.flat ? "" : `<path d="${L.strip(0.2, 0.9, 1, (t) => 1 - 0.42 * wave(t), 6)}" fill="${shade}"/>`}${C.flat ? "" : spots.map(([t, u, r]) => dot(L.at(t, u), r, C.s)).join("")}${foot(C, L.end, dir, far, k, tone)}`,
  );
};

// mouth lines: round the tip of the snout, far back under the eye, to the corner
const MOUTH = {
  asks: [
    [96.5, -1, 0.3],
    [90, 2.8, 0.9],
    [78, 5.5, 1.2],
    [58, 9.5, 1.4],
    [38, 11.5, 1.5],
    [22, 9.5, 1.4],
    [13, 3.5, 0.3],
  ],
  sure: [
    [96.5, -1, 0.3],
    [90, 2.8, 0.9],
    [78, 6.2, 1.2],
    [58, 11.5, 1.5],
    [40, 12.5, 1.8],
    [25, 7, 1.7],
    [17, -1, 0.4],
  ],
  right: [
    [96.5, -1.5, 0.3],
    [90, 2.5, 1],
    [78, 5.5, 1.2],
    [58, 9, 1.3],
    [38, 10, 1.4],
    [22, 6.5, 1.5],
    [12, -2.5, 0.3],
  ],
  wrong: [
    [96.5, 0, 0.3],
    [90, 3, 0.9],
    [78, 5, 1.2],
    [60, 7.5, 1.4],
    [45, 9, 1.5],
    [32, 12.5, 1.4],
    [25, 17.5, 0.3],
  ],
  asleep: [
    [96.5, 0, 0.3],
    [90, 3.3, 0.9],
    [78, 6, 1.2],
    [60, 9.5, 1.3],
    [45, 11.5, 1.3],
    [32, 12, 1.2],
    [23, 10.5, 0.3],
  ],
};
// tilt: of the head. look: where the pupil goes. lid: 0 open .. 1 shut, slant: + lifts its end at the nose. open: how far the jaw drops. brow: its turn. hip: how much the back end hangs (+) or stands up (-)
const MOOD = {
  asks: { tilt: -3, look: [-3, 1], lid: 0, brow: -3, hip: 0, tail: 0 },
  sure: {
    tilt: -17,
    look: [-2, 1.5],
    shine: -0.14,
    lid: 0.3,
    brow: -9,
    hip: 15,
    tail: 0,
    chest: 5,
    arm: "up",
  },
  wrong: {
    tilt: 19,
    look: [3.5, 3],
    pupil: 0.92,
    lid: 0.22,
    slant: 7.5,
    brow: -17,
    hip: -9,
    tail: 6,
    arm: "low",
  },
  right: { tilt: -15, shut: -1, open: 9, brow: -3, hip: 4, tail: -8 },
  asleep: { tilt: 20, shut: 1, brow: 7, hip: -3, tail: 4, arm: "rest" },
};
const eye = (C, M, lite, level) => {
  const r = lite ? 17 : 14.8,
    R = r + 1.8,
    w = lite ? 1.7 : 1.05,
    k = r / 14.8,
    Z = R + 0.5,
    half = (h) => Math.sqrt(Math.max(0, Z * Z - h * h)),
    s = M.shut;
  if (s)
    return `<g data-part="eyes"></g><g data-part="lids">${line(
      [
        [-13 * k, (s > 0 ? -1 : 5) * k, 0.4],
        [-6.5 * k, (s > 0 ? 5 : -2.5) * k, 1.5 * w],
        [5 * k, (s > 0 ? 6 : -3.5) * k, 1.6 * w],
        [13 * k, (s > 0 ? 1 : 3.5) * k, 0.4],
      ],
      C.ink,
    )}${
      s < 0
        ? line(
            [
              [-10 * k, 13 * k, 0.2],
              [0, 9.5 * k, 0.9 * w],
              [10 * k, 11.5 * k, 0.2],
            ],
            C.l,
          )
        : ""
    }</g>`;
  const [lx, ly] = M.look,
    up = -r + M.lid * 2 * r,
    sl = M.slant || 0,
    ar = sl ? 3 : 7,
    L = half(up + sl),
    Q = half(up - sl),
    pr = r * 0.67 * (M.pupil || 1);
  return `<g data-part="eyes">${dot([0, 0], R, C.l)}${dot([0, 0], r, C.i)}<g transform="translate(${f1(lx * k)} ${f1(ly * k)})"><ellipse rx="${f1(pr * 0.96)}" ry="${f1(pr * 1.06)}" fill="${C.ink}"/>${dot([r * 0.26, r * (M.shine || -0.3)], r * 0.2, C.hi)}</g></g><g${M.slant || !M.lid ? "" : ` transform="rotate(${f1(level)})"`}><g data-part="lids">${
    M.lid
      ? `<path d="M${f1(-L)} ${f1(up + sl)}A${f1(Z)} ${f1(Z)} 0 0 1 ${f1(Q)} ${f1(up - sl)}Q0 ${f1(up - ar * k)} ${f1(-L)} ${f1(up + sl)}Z" fill="${C.b}"/>${line(
          [
            [-L + 1.5, up + sl - 0.4, 0.2],
            [-L * 0.4, up + sl * 0.4 - ar * 0.43 * k, w],
            [Q * 0.4, up - sl * 0.4 - ar * 0.43 * k, w],
            [Q - 1.5, up - sl - 0.4, 0.2],
          ],
          C.ink,
        )}`
      : ""
  }</g></g>`;
};
// his own mark: one pale leaf over the eye, blunt at the nose, always the same
const BROW = blob([
  [-17, 7.5],
  [-12.5, 0.5],
  [-4, -4.6],
  [5, -5.8],
  [13, -3.6],
  [16.5, 1.2],
  [13, 4.2],
  [5, 2.9],
  [-4, 3],
  [-12, 6],
]);
const head = (C, mood, lite, more, big, lean, axis = 0) => {
  const M = MOOD[mood],
    m = MOUTH[mood],
    tilt = M.tilt + more,
    neck = (p) => turn(p, axis - tilt).map((v) => v / big),
    E = [37, lite ? -12.2 : -12];
  const top = [
      neck([-36, -15]),
      neck([-23, -18.4]),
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
    ],
    back = [[20, 26.5], [4, 23.5], neck([-20, 18.4]), neck([-36, 15])],
    low = [
      [89, 8.5],
      [74, 14.5],
      [56, 19.5],
      [38, 24.5],
    ];
  const skull = blob(
    M.open
      ? [...top, [90, 3.5], [78, 7], [58, 10.5], [38, 12], [27, 17], ...back]
      : [...top, ...low, ...back],
  );
  const drop = ([x, y]) => {
      const q = turn([x - 16, y - 8], M.open);
      return [q[0] + 16, q[1] + 8];
    },
    lips = m.slice(1, 6),
    fall = lips.map(drop);
  const jaw = M.open
    ? `<path d="${band(lips, fall.slice().toReversed())}" fill="${C.in || C.b}"/><path d="${blob([...fall, [16, 17], [15, 25], [24, 28], ...low.slice().toReversed().map(drop)])}" fill="${C.p}"/>`
    : "";
  const open = ` rotate(${f1(tilt)})${big === 1 ? "" : ` scale(${big})`}`;
  if (C.flat) return part("head", [0, 0], `${jaw}<path d="${skull}" fill="${C.b}"/>`, open);
  const chin = M.open
    ? ""
    : `<path d="${blob([[94.5, 3], ...m.slice(2, 5), [m[4][0] - 9, m[4][1] + 3.5], [20, 20.5], [13, 25.3], [20, 26.5], ...low.slice().toReversed()])}" fill="${C.p}"/>`;
  const spots = lite
    ? [
        [1, -15, 4],
        [-12, -4, 3.8],
      ]
    : [
        [3, -17, 3.2],
        [-8, -9, 3.6],
        [-12, 3.5, 2.8],
        [74, -17, 2.4],
        [82, -10.5, 1.8],
      ];
  const on =
    M.arm === "rest"
      ? `<path d="${blob([
          [0, 18],
          [8, 28.5],
          [22, 31.5],
          [38, 29],
          [50, 22],
          [40, 16],
        ])}" fill="${C.d}"/>`
      : "";
  return part(
    "head",
    [0, 0],
    `${on}${jaw}<path d="${skull}" fill="${C.b}"/>${chin}${spots.map(([x, y, r]) => dot([x, y], r, C.s)).join("")}${line(m, C.ink, lite ? 1.7 : 1.05)}${egg([89, -11], lite ? 2.2 : 1.7, lite ? 1.7 : 1.2, 32, C.ink)}<g transform="translate(${pt(E)})">${eye(C, M, lite, -tilt - lean)}</g>${part("brow", [37, lite ? -35.5 : -35.8], `<path d="${BROW}" fill="${C.s}"/>`, ` rotate(${M.brow})`)}`,
    open,
  );
};

const BACK = [
  [0, 0, 18.5],
  [-24, 0, 18.5],
  [-52, 0, 24],
  [-84, 1, 27],
  [-114, 2, 24],
  [-142, 5, 17],
];
const ROOT = [
  [0, 0, 17],
  [-14, 3, 15.8],
  [-30, 10, 15.6],
  [-50, 23, 15],
  [-68, 43, 13.5],
  [-73, 68, 11.5],
  [-62, 92, 9.4],
];
const TIP = {
  asks: [
    [-38, 106, 7.6],
    [-8, 109, 6.2],
    [16, 104, 5],
    [33, 95, 4.2],
  ],
  sure: [
    [-38, 108, 7.8],
    [-6, 114, 6.6],
    [30, 112, 5.8],
    [60, 99, 5.2],
    [78, 78, 4.8],
    [81, 56, 4.5],
    [72, 42, 4.3],
    [60, 44, 4.1],
  ],
  right: [
    [-38, 107, 7.6],
    [-8, 111, 6.4],
    [20, 107, 5.4],
    [44, 92, 4.8],
    [55, 74, 4.2],
  ],
  wrong: [
    [-37, 104, 7.6],
    [-9, 108, 6.2],
    [14, 110, 5],
    [33, 113, 4.2],
  ],
  asleep: [
    [-38, 102, 7.6],
    [-14, 102, 6.2],
    [4, 98, 5],
    [17, 91, 4.2],
  ],
};
// the front arm that we see: shoulder, elbow, wrist; where the toes point. First on the wall, then in the round picture
const ARM = {
  wall: [
    [
      [-40, 7, 13],
      [-24, 36, 10.5],
      [6, 52, 7.6],
    ],
    26,
  ],
  up: [
    [
      [-42, 8, 14],
      [-30, 42, 10.5],
      [-3, 62, 7.6],
    ],
    34,
  ],
  low: [
    [
      [-40, 7, 13],
      [-34, 40, 10.5],
      [-8, 63, 7.6],
    ],
    36,
  ],
  rest: [
    [
      [-40, 7, 13],
      [-20, 38, 11],
      [31, 48, 8],
    ],
    74,
  ],
};
const HAND = {
  wall: [
    [
      [-30, 44, 17],
      [-5, 69, 11.5],
      [41, 58, 7.5],
    ],
    -26,
  ],
  up: [
    [
      [-28, 42, 18],
      [0, 69, 11.5],
      [44, 55, 7.5],
    ],
    -26,
  ],
  low: [
    [
      [-32, 48, 17],
      [-9, 76, 11.5],
      [38, 72, 7.5],
    ],
    -14,
  ],
  rest: [
    [
      [-36, 44, 17],
      [-10, 55, 14],
      [37, 51.5, 8.5],
    ],
    70,
  ],
};
// the round picture: head, chest and one arm
const bust = ({ mood, theme, lite }) => {
  const C = COLOURS[theme],
    M = MOOD[mood],
    c = M.chest || 0,
    A = HAND[M.arm || "wall"],
    rest = M.arm === "rest";
  const front = [
    [12, 14],
    [5 + c * 0.6, 32],
    [6 + c * 1.4, 50],
    [4 + c, 70],
    [-3, 94],
  ];
  return (
    part(
      "trunk",
      [0, 0],
      `<path d="${blob([[6, -12], [-12, -13.5], [-29.5, -2.5], [-47.5, 15.5], [-60.5, 41], [-66, 76], [-64, 116], [-14, 118], ...front.slice().toReversed()])}" fill="${C.b}"/>${rest ? "" : `<path d="${blob([[5, 27], ...front.slice(1), [-14, 94], [-7, 72], [-3 + c * 0.6, 50]])}" fill="${C.p}"/>`}`,
    ) +
    leg(C, "arm-near", A[0], A[1], {
      k: lite ? 1.36 : 1.2,
      soft: 7,
      deep: rest,
      spots: lite || rest ? [] : [[0.3, 0, 3.8]],
    }) +
    head(C, mood, lite, -2, lite ? 1.22 : 1.17, 0, -37.6) +
    dot([-36, 17], lite ? 5 : 4.4, C.s)
  );
};
const armpit = (P, t, fill) => {
  const L = spine(P, 16),
    p = L.at(t, -1),
    q = L.at(t + 0.02, -1),
    x = p[0] + ((18.4 - p[1]) * (q[0] - p[0])) / (q[1] - p[1]);
  return `<path d="M${f1(x + 15)} 18.400Q${f1(x)} 18.400 ${pt(p)}L${pt(L.at(t, 0.3))}L${pt(L.at(0.1, 0))}L${f1(x + 15)} 8Z" fill="${fill}"/>`;
};
const figure = ({ mood, theme, lite = false, big = 1, lean = 0, flat = "" }) => {
  const C = flat ? new Proxy({ flat }, { get: () => flat }) : COLOURS[theme],
    M = MOOD[mood],
    hang = (x) => M.hip * (Math.max(0, -x) / 142) ** 1.4,
    H = (P) => P.map(([x, y, r]) => [x, y + hang(x), r]),
    down = (P) => P.map(([x, y, r]) => [x, y + hang(P[0][0]), r]);
  const B = spine(
      H(
        M.chest
          ? BACK.map(([x, y, r], i) => [
              x,
              y + [0, 2.5, 2.5, 1, 0, 0][i],
              r + [0, 2.5, 3, 1, 0, 0][i],
            ])
          : BACK,
      ),
    ),
    T = spine([...ROOT, ...TIP[mood]]),
    A = ARM[M.arm || "wall"],
    rest = M.arm === "rest",
    k = lite ? 1.12 : 1,
    hip = [-142, 5 + M.hip];
  const trunk = `${dot([0, 0], 18.5, C.b)}<path d="${B.strip(0, 1, -1, 1)}" fill="${C.b}"/>${rest ? dot([-8, 19], 13, C.b) : armpit(down(A[0]), 0.56, C.b)}${flat ? "" : `<path d="${B.strip(0.3, 0.86, -1, (t) => -1 + 0.4 * wave(t))}" fill="${C.p}"/>`}`;
  const marks = flat
    ? ""
    : (lite
        ? [
            [0.37, 0.5, 5],
            [0.51, 0.55, 6.2],
            [0.655, 0.56, 5.6],
            [0.785, 0.7, 4.2],
            [0.58, -0.08, 5],
          ]
        : [
            [0.385, 0.6, 3.6],
            [0.49, 0.56, 4.8],
            [0.6, 0.62, 4.2],
            [0.7, 0.54, 4.6],
            [0.785, 0.74, 3.2],
            [0.45, 0.06, 3.4],
            [0.545, 0.02, 4.6],
            [0.65, -0.02, 3.8],
          ]
      )
        .map(([t, u, r]) => egg(B.at(t, u), r * 1.3, r, -6, C.s))
        .join("");
  const e2 = (q, u) => T.at(q, u);
  const edge = (u, a, b) => {
    const A2 = e2(a, u),
      Z = e2(b, u),
      m = e2((a + b) / 2, u);
    return `Q${pt([0, 1].map((q) => 2 * m[q] - (A2[q] + Z[q]) / 2))} ${pt(Z)}`;
  };
  // a band goes round the tail: curved across it, flush with its edge
  const ringAt = (t, w) => {
    const bow = T.at(t, 0)[2] * 0.6,
      g = (q) => T.at(q, 0, bow);
    return `<path d="M${pt(e2(t, -1))}Q${pt(g(t))} ${pt(e2(t, 1))}${edge(1, t, t + w)}Q${pt(g(t + w))} ${pt(e2(t + w, -1))}${edge(-1, t + w, t)}Z" fill="${C.s}"/>`;
  };
  const rings = flat
    ? ""
    : (lite
        ? [
            [0.16, 0.05],
            [0.32, 0.05],
            [0.47, 0.048],
            [0.61, 0.045],
            [0.74, 0.04],
          ]
        : [
            [0.14, 0.034],
            [0.25, 0.034],
            [0.36, 0.033],
            [0.465, 0.032],
            [0.565, 0.03],
            [0.66, 0.028],
            [0.75, 0.026],
            [0.83, 0.024],
          ]
      )
        .map(([t, w]) => ringAt(t, w))
        .join("");
  const tail = part(
    "tail",
    hip,
    `${dot([0, 0], 17, C.b)}<path d="${T.strip(0, 1, -1, 1, 13)}" fill="${C.b}"/>${dot(T.end, T.end[2], C.b)}${flat ? "" : `<path d="${T.strip(0.03, 0.95, -1, (t) => -1 + 0.36 * Math.min(1, wave(t) * 1.3), 13)}" fill="${C.l}"/>`}${rings}`,
    ` rotate(${M.tail})`,
  );
  return (
    leg(
      C,
      "arm-far",
      down([
        [-40, -2, 15],
        [-54, -31, 11],
        [-38, -54, 8],
      ]),
      -62,
      { far: 1, k },
    ) +
    leg(
      C,
      "leg-far",
      down([
        [-118, -3, 17],
        [-142, -31, 12],
        [-170, -40, 8],
      ]),
      -170,
      { far: 1, k },
    ) +
    part("trunk", [0, 0], trunk) +
    tail +
    marks +
    leg(
      C,
      "leg-near",
      down([
        [-120, 6, 16],
        [-97, 35, 12],
        [-115, 61, 8],
      ]),
      108,
      {
        k,
        spots: lite
          ? []
          : [
              [0.22, 0.1, 3.6],
              [0.45, -0.2, 2.8],
            ],
      },
    ) +
    leg(C, "arm-near", down(A[0]), A[1], {
      k: k * 1.06,
      deep: rest,
      spots: lite || rest ? [] : [[0.3, 0, 3.2]],
    }) +
    head(C, mood, lite, 0, big, lean)
  );
};

const PLACE = {
  light: {
    wall: "#9fd2da",
    l1: "#c5e5d9",
    l2: "#f0f2cb",
    floor: "#5b9dad",
    skirt: "#dff1ee",
    frame: "#eaf5f2",
    door: "#2d607e",
    panel: "#3d7896",
    knob: "#ffd76a",
    lamp: "#2d4f74",
    lit: "#4a7099",
    glow: "#fffbe6",
    moth: "#8d84c4",
    wing: "#b9b1e2",
    shade: "#123a52",
  },
  dark: {
    wall: "#173e55",
    l1: "#22586a",
    l2: "#4b8480",
    floor: "#0f2a3c",
    skirt: "#28566b",
    frame: "#2e6076",
    door: "#122f49",
    panel: "#1e4766",
    knob: "#e9c874",
    lamp: "#0f2639",
    lit: "#214763",
    glow: "#fff0b8",
    moth: "#7f78b8",
    wing: "#b0a9da",
    shade: "#03121d",
  },
};
const cone = (x, r, a, b, y) =>
  `M${x - r} ${y}C${x - r - 12} ${y + 50} ${x - a} 150 ${x - b} 231H${x + b}C${x + a} 150 ${x + r + 12} ${y + 50} ${x + r} ${y}Z`;
const scene = ({ mood, theme }) => {
  const W = PLACE[theme];
  const moth = `<g transform="translate(300 42) rotate(-28)"><path d="M0 -4C-4 -3 -11 3 -13 9C-8 11 -3 9 0 5C3 9 8 11 13 9C11 3 4 -3 0 -4Z" fill="${W.wing}"/><path d="M-9 5.500Q-5 5 -1.500 2M9 5.500Q5 5 1.500 2" stroke="${W.moth}" stroke-width="1.200" fill="none"/><ellipse cy="1.500" rx="1.900" ry="6" fill="${W.moth}"/><path d="M-.8 -4L-4 -8M.8 -4L4 -8" stroke="${W.moth}" stroke-width=".9"/></g>`;
  const shoe = (x, a) =>
    `<g transform="translate(${x} 250) rotate(${a})"><path d="${blob([
      [0, -10.5],
      [5, -7.5],
      [5.9, -2],
      [4.7, 4],
      [3.8, 8.5],
      [0, 10.5],
      [-3.8, 8.5],
      [-4.7, 4],
      [-5.9, -2],
      [-5, -7.5],
    ])}" fill="${W.moth}"/><path d="M-5.300 1.500Q-3.500 -4 0 -6Q3.500 -4 5.300 1.500" fill="none" stroke="${W.wing}" stroke-width="2.600"/></g>`;
  const light = `<path d="${cone(240, 27, 112, 182, 36)}" fill="${W.l1}"/><path d="${cone(240, 18, 62, 112, 36)}" fill="${W.l2}"/>`;
  const lamp = `<path d="M238.200 0H241.800V16H238.200Z" fill="${W.lamp}"/><path d="M226 36H254C254 44 248 48.500 240 48.500S226 44 226 36Z" fill="${W.glow}"/><path d="M211 37C211 21 224 12 240 12S269 21 269 37Z" fill="${W.lamp}"/><path d="M211 37C211 21 224 12 240 12C228 16 221 25 221 37Z" fill="${W.lit}"/>`;
  const door = `<path d="M287 238V74Q287 68 293 68H402V238Z" fill="${W.frame}"/><path d="M295 238V76H402V238Z" fill="${W.door}"/><rect x="305" y="88" width="80" height="58" rx="3" fill="${W.panel}"/><rect x="305" y="170" width="80" height="54" rx="3" fill="${W.panel}"/>${dot([303, 158], 4, W.knob)}`;
  const him = ([dx, dy], flat) =>
    `<g${flat ? ' opacity=".14"' : ""} transform="translate(${188 + dx} ${f1(108 + dy - Math.max(0, MOOD[mood].hip) * 0.7)}) rotate(-10) scale(.75)">${figure({ mood, theme, lite: false, big: 1, lean: -10, flat })}</g>`;
  return `<rect width="342" height="262" fill="${W.wall}"/>${light}<rect y="231" width="342" height="7" fill="${W.skirt}"/><rect y="238" width="342" height="24" fill="${W.floor}"/>${door}${shoe(255, -5)}${shoe(270, 6)}${lamp}${moth}${him([-5, 7], W.shade)}${him([0, 0])}`;
};
const PLAIN = {
  light: {
    wall: "#e0e9f5",
    floor: "#c9d7ea",
    beam: "#f6efcf",
    soft: 0.16,
    lamp: "#35506f",
    door: "#506e98",
  },
  dark: {
    wall: "#173e55",
    floor: "#28566b",
    beam: "#ffe3b3",
    soft: 0.043,
    lamp: "#0f2639",
    door: "#35557a",
  },
};
const slipper = (x, a) =>
  `<g transform="translate(${x} 250) rotate(${a})"><ellipse rx="6.500" ry="9.500" fill="#8a6bb0"/><path d="M-4 -1L0 -6L4 -1" fill="none" stroke="#fdf0d8" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></g>`;
// One lamp, one door and the slippers on a plain wall. The light lies there in thin layers that end higher and higher.
// He sits on the left, because between him and the door stands what the Learner has on their table.
const plainScene = ({ mood, theme }) => {
  const W = PLAIN[theme];
  const beams = Array.from({ length: 12 }, (_, i) => {
    const [top, low, end] = [25 - i * 1.3, 80 - i * 4.8, 238 - Math.max(0, i - 2) * 9];
    return `<path d="M${f1(204 - top)} 46H${f1(204 + top)}L${f1(204 + low)} ${end}Q204 ${end + (end < 238 ? 14 : 0)} ${f1(204 - low)} ${end}Z" fill="${W.beam}" opacity="${W.soft}"/>`;
  }).join("");
  const lamp = `<rect x="202" width="4" height="22" fill="${W.lamp}"/><path d="M190 47H218C218 57 190 57 190 47Z" fill="${PLACE[theme].glow}"/><path d="M174 47C174 27 188 19 204 19S234 27 234 47Z" fill="${W.lamp}"/>`;
  const door = `<path d="M257 238V90Q257 86 261 86H342V238Z" fill="${W.door}"/>${dot([273, 158], 4, PLACE[theme].knob)}`;
  const him = (x, y, flat) =>
    `<g${flat ? ' opacity=".12"' : ""} transform="translate(${x} ${f1(y - Math.max(0, MOOD[mood].hip) * 0.25)}) rotate(-12) scale(.36)">${figure({ mood, theme, lite: true, big: 1.2, lean: -12, flat })}</g>`;
  return `<rect width="342" height="262" fill="${W.wall}"/><rect y="238" width="342" height="24" fill="${W.floor}"/>${beams}${lamp}${door}${slipper(274, -5)}${slipper(290, 6)}${him(103.5, 108, PLACE[theme].shade)}${him(106, 104)}`;
};
const ROUND = {
  light: ["#24667b", "#357d8b", "#569b98"],
  dark: ["#173e55", "#235a6b", "#4b8480"],
};
const picture = ({ mood, theme, size }) => {
  const [wall, soft, light] = ROUND[theme];
  return `<rect width="100" height="100" fill="${wall}"/><path d="M40 0H68Q76 42 112 100H-4Q32 42 40 0Z" fill="${soft}"/><path d="M46 0H62Q68 42 92 100H16Q40 42 46 0Z" fill="${light}"/><g transform="translate(${MOOD[mood].tilt < -5 ? 29 : 28} ${MOOD[mood].tilt > 5 ? 42 : MOOD[mood].tilt < -5 ? 50 : 47}) scale(.56)">${bust({ mood, theme, lite: size < 60 })}</g>`;
};
const alone = ({ mood, theme }) =>
  `<g transform="translate(160 93) rotate(-14) scale(.7)">${figure({ mood, theme, lean: -14 })}</g>`;
const PLACES = {
  wall: { w: 342, h: 262, size: 342, draw: (o) => scene(o) },
  "wall-small": { w: 342, h: 262, size: 342, draw: plainScene },
  picture: { w: 100, h: 100, size: 56, draw: picture, css: "clip-path:circle(50%)" },
  alone: { w: 240, h: 240, size: 240, draw: alone },
};
export default ({ place = "wall", size, mood = "asks", theme = "light" } = {}) => {
  const P = PLACES[place];
  if (!P || !MOOD[mood] || !COLOURS[theme])
    throw new Error(`drawGecko: unknown place, mood or theme: ${place}, ${mood}, ${theme}`);
  const width = size ?? P.size;
  return `<svg viewBox="0 0 ${P.w} ${P.h}" width="${width}" height="${f1((width * P.h) / P.w)}" style="display:block${P.css ? `;${P.css}` : ""}" aria-hidden="true">${P.draw({ mood, theme, size: width })}</svg>`;
};
