import { busStation } from "./bus-station.js";

let step = 10; // places a tenth of a unit apart, in the small tile half a unit, which keeps it light
const f1 = (v) => Math.round(v * step) / step;
const pt = (p) => `${f1(p[0])} ${f1(p[1])}`;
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
const blob = (P) => `M${pt(P[0])}${curve(P, true)}Z`;
const fill = (d, c, more = "") => `<path d="${d}" fill="${c}"${more}/>`;
// a polygon with soft corners: r for all, or a third number for one corner
const poly = (P, r = 0) => {
  const n = P.length;
  let d = "";
  P.forEach((p, i) => {
    const a = P[(i + n - 1) % n],
      b = P[(i + 1) % n],
      R = p[2] ?? r,
      go = (q) => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
          t = Math.min(R / l, 0.5);
        return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      };
    d += R ? `${i ? "L" : "M"}${pt(go(a))}Q${pt(p)} ${pt(go(b))}` : `${i ? "L" : "M"}${pt(p)}`;
  });
  return d + "Z";
};
const line = (d, w, c) =>
  `<path d="${typeof d === "string" ? d : `M${d.map(pt).join("L")}`}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const put = (x, y, html, rot = 0, k = 1) =>
  `<g transform="translate(${f1(x)} ${f1(y)})${rot ? ` rotate(${f1(rot)})` : ""}${k === 1 ? "" : ` scale(${+k.toFixed(2)})`}">${html}</g>`;
const part = (name, x, y, html, rot = 0) => put(x, y, `<g data-part="${name}">${html}</g>`, rot);
const egg = (x, y, rx, ry, c) =>
  `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${c}"/>`;

// ---- things that come back
const net = (list) =>
  [1, -1]
    .flatMap((m) =>
      list.map((c) => {
        // chords over an egg of 9.6 x 13, bent like its surface
        const a = 1 / 92 + 0.5625 / 169,
          b = (1.5 * c) / 169,
          q = (c * c) / 169 - 1,
          r = Math.sqrt(b * b - 4 * a * q),
          x1 = (-b - r) / 2 / a,
          x2 = (-b + r) / 2 / a,
          y = (x) => 0.75 * x + c;
        return `M${f1(x1 * m)} ${f1(y(x1))}Q${f1(((x1 + x2) / 2) * m - m * 1.5)} ${f1(y((x1 + x2) / 2) + 2.5)} ${f1(x2 * m)} ${f1(y(x2))}`;
      }),
    )
    .join("");
const NET = net([-12, -6, 0, 6, 12]);
const leaf = (a, l, w, bend = 0) => {
  const t = (a * Math.PI) / 180,
    x = Math.sin(t),
    y = -Math.cos(t),
    tip = [x * l + bend, y * l - 10 + Math.abs(bend) * 0.7],
    m = [x * l * 0.55, y * l * 0.6 - 10];
  return `M${pt([w * y * 0.6, -10 - w * x * 0.6])}Q${pt([m[0] + y * w, m[1] - x * w])} ${pt(tip)}Q${pt([m[0] - y * w, m[1] + x * w])} ${pt([-w * 0.6 * y, -10 + w * 0.6 * x])}Z`;
};
const CROWN1 = [
  [-62, 11, 2.4, -2],
  [-34, 16, 2.8, -2],
  [4, 19, 2.8, 0],
  [36, 16, 2.8, 2],
  [64, 11, 2.4, 2],
]
  .map((a) => leaf(...a))
  .join("");
const CROWN2 = [
  [-46, 11, 2.3, -2.5],
  [-14, 15, 2.5, -1],
  [20, 14, 2.5, 1.5],
  [50, 10, 2.3, 2.5],
]
  .map((a) => leaf(...a))
  .join("");
const PINE = blob([
  [0, -12.6],
  [6.3, -10.8],
  [9.6, -3.5],
  [9.8, 5],
  [6.2, 12],
  [0, 13.4],
  [-6.2, 12],
  [-9.8, 5],
  [-9.6, -3.5],
  [-6.3, -10.8],
]);
const pine = (C, x, y, k, rot) =>
  put(
    x,
    y,
    fill(CROWN1, C.g1) +
      fill(PINE, C.p1) +
      fill("M-2.5-12.4C-12-11.5-13.5 7-6.2 12-3.5 13.6-1.5 13.4 0 13.4-7 8-7.5-6-2.5-12.4Z", C.p2) +
      fill("M5-11.5C13-5 11.5 9 4.5 12.8 8.5 6 8.5-4 5-11.5Z", C.p3) +
      put(0, 0, line(NET, 0.8, C.p4), 0, 0.94) +
      fill(CROWN2, C.g2),
    rot,
    k,
  );
// the seller's scale, the same thing as in profiles.js: a blue-green body with a flared foot, a cream dial that is
// wider than the body, a flat steel pan. Only its light side is turned to our sun, to the right
const scale = (C, x, y, k) =>
  put(
    x,
    y,
    fill("M-28-12H28L34 0H-34Z", C.s1) +
      fill("M-28-12H-12L-15 0H-34Z", C.s2) +
      fill("M13-12H28L34 0H17Z", C.s3) +
      fill("M-22-86H22L28-12H-28Z", C.s1) +
      fill("M-22-86H-12L-17-12H-28Z", C.s2) +
      fill("M11-86H22L28-12H16Z", C.s3) +
      fill("M-12-93H12L22-84H-22Z", C.s2) +
      fill("M-47-99H47Q42-88 25-88H-25Q-42-88-47-99Z", C.steel2) +
      fill("M-6-99H47Q42-88 25-88H-6Z", C.steel3) +
      fill("M-48-102H48V-96.5H-48Z", C.steel) +
      egg(0, -41, 32, 32, C.steel2) +
      fill("M0-73A32 32 0 0 1 0-9Z", C.steel) +
      egg(0, -41, 26.5, 26.5, C.dial) +
      line(
        [0, 1, 2, 3, 4, 5, 6]
          .map((i) => {
            const a = (i * Math.PI) / 3.5,
              X = Math.sin(a),
              Y = -Math.cos(a);
            return `M${f1(X * 17.5)} ${f1(Y * 17.5 - 41)}L${f1(X * 24.5)} ${f1(Y * 24.5 - 41)}`;
          })
          .join(""),
        3.4,
        C.ink,
      ) +
      part(
        "hand",
        0,
        -41,
        fill("M-4 9L-2.3-16 0-24.5 2.3-16 4 9Z", C.hand) + egg(0, 0, 4.6, 4.6, C.ink),
        17,
      ),
    0,
    k,
  );

// umbrellas: a round edge of 100 x 12, a tip, and the lining that we see from below
const Q = (c, p) => `Q${pt(c)} ${pt(p)}`,
  RIM = [180, 144, 108, 72, 36, 0].map((a) => [
    100 * Math.cos((a * Math.PI) / 180),
    -12 * Math.sin((a * Math.PI) / 180),
  ]);
const hem = (A) =>
  A.slice(1)
    .map((p, i) => Q([(p[0] + A[i][0]) / 2, (p[1] + A[i][1]) / 2 - 3], p))
    .join("");
const seam = ([x, y]) => [x * 0.62, -43 + y * 0.3];
const dome = (tones) =>
  RIM.slice(1)
    .map((b, i) =>
      fill(
        `M${pt(RIM[i])}${Q(seam(RIM[i]), [0, -46])}${Q(seam(b), b)}${hem([b, RIM[i]])}Z`,
        tones[i],
      ),
    )
    .join("");
const DOWN = RIM.map(([x, y]) => [x, -y]);
const far = (x, y, k, c, c2, pole) =>
  put(
    x,
    y,
    line(`M0-46V${pole}`, 4, c2) +
      fill(`M${pt(DOWN[0])}${hem(DOWN)}${Q([62, -43], [0, -46])}${Q([-62, -43], DOWN[0])}Z`, c) +
      fill(
        `M-100 0${Q([-62, -43], [0, -46])}${Q([-22, -38], [-31, 11])}${Q([-56, 6], [-81, 7])}Z`,
        c2,
      ),
    0,
    k,
  );
const HEAP = "M0 0Q-1-4 3-5 3-10 8-9 10-15 15-13 20-15 22-10 27-10 27-5 31-4 30 0Z",
  pile = (x, y, k, c) => put(x, y, fill(HEAP, c), 0, k);
// a bare bulb on a cord of the length l
const bulb = (x, y, k, l, cord, glass) =>
  part(
    "bulb",
    x,
    y,
    `<g transform="scale(${k})">${line(`M0 0V${l}`, 1.1, cord)}${put(0, l - 9, fill("M-1.8 8H1.8V11C5 13 4.5 19 0 19-4.5 19-5 13-1.8 11Z", glass) + fill("M-2 7H2V11H-2Z", cord))}</g>`,
  );

// ---- MARKET. You stand at the seller's table behind a pickup that is piled full of pineapples. The sun is low on the right
const MARKET = {
  light: {
    sky: "#d5e6ea",
    sky2: "#eaeee0",
    sky3: "#fbf1d6",
    far: "#c9bfe6",
    far2: "#dcd4f0",
    far3: "#a99fd3",
    hp1: "#f3d4a0",
    hp2: "#eab8c4",
    lit: "#fde6c8",
    shade: "#e2b5a8",
    t1: "#8fd6cb",
    t2: "#4faeae",
    t3: "#35868f",
    t4: "#c9eee2",
    t6: "#2c717e",
    tin: "#1f4f62",
    lamp: "#e2604f",
    cabin: "#8dbccb",
    seat: "#5e90ab",
    belt: "#2c3560",
    hub: "#dbe8ec",
    navy: "#2d4f74",
    hand: "#d8452f",
    u1: "#ee8fa0",
    u2: "#f7a9b0",
    u3: "#d86f88",
    u6: "#fdc5bf",
    u4: "#a34666",
    u5: "#853354",
    edge: "#fff0e2",
    p1: "#f7bd42",
    p2: "#dd8f35",
    p3: "#ffe388",
    p4: "#b9672c",
    q1: "#eaaa42",
    q2: "#cc7f37",
    r1: "#d2923f",
    r2: "#b36d3c",
    g1: "#3f9187",
    g2: "#8fb04a",
    h1: "#7a9f5a",
    h2: "#4a8878",
    g4: "#3a7076",
    s1: "#125a66",
    s2: "#0c4351",
    s3: "#1b7a82",
    wall: "#63b3b3",
    dial: "#fffaf0",
    ink: "#3a1f35",
    steel: "#ffffff",
    steel2: "#a9b3c9",
    steel3: "#dfe4ee",
    cloth: "#e86a58",
    cloth2: "#f58b70",
    cloth3: "#c84d50",
    sh: "#d45a50",
    bulb: "#fffbe6",
    rope: "#fff0e2",
    b1: "#dba565",
    b2: "#a9683f",
    b3: "#f6d79c",
    b4: "#7c4636",
    leaf: "#2f7a72",
    w1: "#f3ecfc",
    w2: "#bcaede",
    w3: "#ffffff",
    e1: "#eda33f",
    e2: "#c8742f",
    e3: "#a65527",
  },
  dark: {
    sky: "#12334a",
    sky2: "#194459",
    sky3: "#22586a",
    far: "#2b6277",
    far2: "#397689",
    far3: "#1f5065",
    hp1: "#7d6478",
    hp2: "#6c5078",
    lit: "#2a5f6e",
    shade: "#0f2a3c",
    t1: "#86ccbd",
    t2: "#3f9a9b",
    t3: "#286f7c",
    t4: "#c4dcbc",
    t6: "#1f5a6a",
    tin: "#0d2739",
    lamp: "#8f3a4c",
    cabin: "#245a70",
    seat: "#1a4459",
    belt: "#0f2136",
    hub: "#a9c0cc",
    navy: "#1b2c56",
    hand: "#d8452f",
    u1: "#9c4472",
    u2: "#b15479",
    u3: "#7c3668",
    u6: "#c56582",
    u4: "#f79a82",
    u5: "#d06b6c",
    edge: "#ffd6ae",
    p1: "#f3d75c",
    p2: "#c67d3c",
    p3: "#fff3a6",
    p4: "#9a4f2d",
    q1: "#cf9a55",
    q2: "#9e5b3a",
    r1: "#a8694c",
    r2: "#7c4344",
    g1: "#2f7c79",
    g2: "#8cab4a",
    h1: "#547c58",
    h2: "#376a68",
    g4: "#2c5060",
    s1: "#125a66",
    s2: "#0c4351",
    s3: "#1b7a82",
    wall: "#4b9a9b",
    dial: "#fffaf0",
    ink: "#3a1f35",
    steel: "#fff6e4",
    steel2: "#a9b3c9",
    steel3: "#dfe4ee",
    cloth: "#b8485a",
    cloth2: "#ef8a6e",
    cloth3: "#8a3352",
    sh: "#9a3c50",
    bulb: "#fffbe6",
    rope: "#ffd6ae",
    b1: "#c98d58",
    b2: "#8a4f3c",
    b3: "#f3c98e",
    b4: "#5a2f38",
    leaf: "#2c7560",
    w1: "#d9d0ef",
    w2: "#8b80b8",
    w3: "#fff6e4",
    e1: "#e79a55",
    e2: "#bf6c34",
    e3: "#8f4828",
  },
};
// small pineapple pies, each in its own clear bag with pressed ends, upright in a flat bamboo basket with a banana leaf
const TEETH = [-9, -6, -3, 0, 3, 6, 9],
  BAG = `M${TEETH.map((x, i) => `${x} ${i % 2 ? -12 : -13.6}`).join("L")}Q8-10 9.4 0T9 13.6H-9Q-8 10-9.4 0T-9-13.6Z`;
const pie = (C, x, y, k, rot) =>
  put(
    x,
    y,
    fill(BAG, C.w1) +
      fill("M-9-13.6L-6-12Q-5 0-6 13.6H-9Q-8 10-9.4 0T-9-13.6Z", C.w2) +
      line("M-8.2-9.6H8.2", 1, C.w2) +
      fill("M0-7.6C5-7.6 7-4.5 7 1S5 9 0 9-7 6.5-7 1-5-7.6 0-7.6Z", C.e2) +
      fill(
        "M.8-7.4C5-7.2 7-4.5 7 1 7 4.6 5.6 7.2 2.6 7.6-3 7.8-5.2 5-5.2.4-5.2-4.6-3-7.4.8-7.4Z",
        C.e1,
      ) +
      line("M-6.2-2.4L1.8 7.6M-1.8-7L6.4 3M6.2-2.4L-1.8 7.6M1.8-7L-6.4 3", 0.9, C.e3) +
      fill("M5.6-8.4H7.8Q8.6-3 8 3L6.8 1.4Q7-4 5.6-8.4Z", C.w3),
    rot,
    k,
  );
/** One of these pies in its bag, as large as it lies on a table. 0 0 is the middle of its foot. */
export const pieInBag = (theme, turn) => {
  step = 10;
  return pie(MARKET[theme], 0, -8.2, 0.6, turn);
};
const basket = (C, x, y, k) =>
  put(
    x,
    y,
    egg(0, -10, 38, 5.6, C.b4) +
      egg(0, -10.4, 34, 4.6, C.leaf) +
      [
        [-12, -23.5, -6],
        [11, -23.5, 5],
        [-21.5, -17, -9],
        [0, -16, 1],
        [21.5, -17, 9],
      ]
        .map(([X, Y, a]) => pie(C, X, Y, 1.12, a))
        .join("") +
      fill("M-38-10Q-36-1-27 1H27Q36-1 38-10 24-4.6 0-4.6T-38-10Z", C.b1) +
      line(
        "M-33-7L-29 .5M-23-5.5L-20 1M-11.5-4.5L-10 1M0-4.5V1M11.5-4.5L10 1M23-5.5L20 1M33-7L29 .5",
        3,
        C.b2,
      ) +
      line("M-38-10Q-24-4.6 0-4.6T38-10", 2.8, C.b3),
    0,
    k,
  );
// far rows of the heap: two flat tones and a crown
const SHADE = "M-2.5-12.4C-12-11.5-13.5 7-6.2 12-3.5 13.6-1.5 13.4 0 13.4-7 8-7.5-6-2.5-12.4Z",
  MARKS =
    "M-7.8-5L-5-2.5-2-5 1-2.5 4-5 7.5-2.8M-9.4 2L-6.5 4.5-3.3 2 0 4.5 3.3 2 6.5 4.5 9.5 2.2M-8 8.5L-5 11-2 8.5 1 11 4 8.5 7 10.5";
const block = (C, x, y, k, rot, deep) =>
  put(
    x,
    y,
    fill(CROWN1, deep ? C.g4 : C.h2) +
      fill(PINE, deep ? C.r1 : C.q1) +
      fill(SHADE, deep ? C.r2 : C.q2) +
      line(MARKS, 1.3, deep ? C.r2 : C.q2) +
      fill(CROWN2, deep ? C.h2 : C.h1),
    rot,
    k,
  );

const fl = (x, h) => [x, 62 + (h * (x + 163)) / 313];
const over = (html) => put(212, 49, html, 5, 0.98);
const post = (x0, x1, a, b) =>
  poly(
    [
      [x0, a],
      [x1, a - 0.5],
      [x1, b - 0.5],
      [x0, b],
    ],
    1.5,
  );
const market = ({ format, theme }) => {
  const C = MARKET[theme],
    wide = format === "wide",
    [W, H] = wide ? [342, 168] : [164, 112];
  // the truck stands in the places of the wide picture; the tile takes a part of it, with the cab moved closer to the tailgate
  const X = wide ? 104 : 135;
  let s =
    `<rect width="${W}" height="${H}" fill="${C.sky}"/>` +
    (wide
      ? fill("M70 0H342V120H0V70Z", C.sky2) + fill("M210 0H342V120H130Z", C.sky3)
      : fill("M50 0H164V80H0V46Z", C.sky2) + fill("M104 0H164V80H52Z", C.sky3)) +
    fill(wide ? "M0 92H342V168H0Z" : "M0 66H164V112H0Z", C.lit);
  if (wide)
    s +=
      far(10, 54, 0.44, C.far2, C.far, 60) +
      pile(-6, 80, 0.9, C.hp2) +
      pile(16, 80, 0.8, C.hp1) +
      fill("M0 0H78L58 17Q30 9 0 24Z", C.far) +
      fill("M0 24Q30 9 58 17L56 20Q28 13 0 29Z", C.far3) +
      far(340, 70, 0.5, C.far2, C.far, 70) +
      pile(309, 101, 0.9, C.hp2) +
      pile(328, 101, 0.9, C.hp1) +
      fill("M304 99H342V124H308Z", C.far) +
      fill("M304 99H342V103H305Z", C.far2);
  else
    s +=
      far(160, 46, 0.3, C.far2, C.far, 90) +
      pile(150, 68, 0.7, C.hp2) +
      fill("M146 66H164V84H148Z", C.far);

  // the ground beside the truck: its shadow, and the light beyond it
  s += fill(wide ? "M0 104L104 140 120 168H26L0 150Z" : "M0 84L60 104V112H14L0 104Z", C.shade);

  const wx = wide ? 309 : 296,
    K = wide ? 1.16 : 1.24;
  // [x, y, turn, deep]: the heap in the shade of the umbrella, its back row deeper
  const heap = wide
    ? [
        [150, 53, -6, 1],
        [179, 51, 6, 1],
        [209, 54, -4, 1],
        [137, 80, -9],
        [166, 79, 5],
        [195, 80, -5],
        [224, 82, 6, 1],
        [250, 86, -5, 1],
        [157, 109, 6],
        [186, 108, -4],
        [271, 106, 6],
      ]
    : [
        [176, 52, -6, 1],
        [206, 54, 6, 1],
        [161, 80, 7],
        [190, 82, -6],
        [219, 83, 4],
        [166, 106, -5],
        [226, 106, 5],
      ];
  let t =
    fill(
      poly(
        [
          [X - 6, 37],
          [wide ? 234 : 224, 43],
          [wide ? 236 : 226, 92],
          [X - 6, 92],
        ],
        2,
      ),
      C.t6,
    ) +
    fill(`M${pt(fl(X - 9, 20))}L${wx + 4} 84V122L150 128Z`, C.tin) +
    fill(
      poly([
        [wx - 46, 98],
        [wx + 1, 85],
        [wx + 1, 121],
        [wx - 46, 123],
      ]),
      C.wall,
    );
  t += over(
    fill(`M-100 0${hem(DOWN)}L0-40Z`, C.u4) +
      line(
        DOWN.slice(1, 5)
          .map((p) => `M${pt(p)}L0-30`)
          .join(""),
        1.2,
        C.u5,
      ),
  );
  t += line("M214 20L211 50", 3, C.steel2);
  for (const [x, y, a, deep] of heap) t += block(C, x, y, K, a, deep);
  t += over(
    dome([C.u3, C.u1, C.u2, C.u6, C.u2]) +
      line(`M-100 0${hem(RIM)}`, 1.6, C.edge) +
      fill("M-1.9-49.5H1.9V-43H-1.9Z", C.hub) +
      fill("M-9-43.3Q-4-46.8 0-46.8T9-43.3Q0-41.5-9-43.3Z", C.u4),
  );
  // flank of the bed, the post with its lamp, the tailgate as a counter
  t +=
    fill(poly([fl(X - 2, 34), [150, 96], [150, 160], fl(X - 2, 98)], 0), C.t2) +
    fill(poly([fl(X - 2, 72), [150, 134], [150, 160], fl(X - 2, 98)], 0), C.t3) +
    fill(poly([fl(X - 2, 34), [150, 96], [150, 101], fl(X - 2, 39)], 0), C.t1);
  t += fill(post(150, 163, 96, 160), C.t1) + (wide ? fill(post(153, 160, 99, 108), C.lamp) : "");
  t +=
    fill(post(wx, wx + 11, 82, 124), C.t2) +
    fill(
      poly([
        [wx, 82],
        [wx + 11, 81.5],
        [wx + 11, 85.5],
        [wx, 86],
        [wx - 46, 101],
        [wx - 46, 97.5],
      ]),
      C.t1,
    );
  t +=
    fill(
      poly(
        [
          [160, 128],
          [wx + 1, 116.5],
          [338, 129],
          [176, 143],
        ],
        1,
      ),
      C.t4,
    ) +
    fill(
      poly(
        [
          [176, 143],
          [338, 129],
          [338, 134],
          [176, 148],
        ],
        1,
      ),
      C.t2,
    );
  // the cab: the best pineapple rides in front, with its belt on
  const win = poly(
    [
      [15, 83],
      [47, 47, 6],
      [92, 43, 5],
      [96, 87, 3],
    ],
    3,
  );
  t += `<g transform="${wide ? "translate(0 0)" : "matrix(1.116 0 0 1.116 18.9 -7.2)"}">${
    fill(win, C.cabin) +
    fill("M76 92L72 62Q72 55 79 55H88Q94 55 94 62V92Z", C.seat) +
    pine(C, 57, 74, 1, -5) +
    line(
      wide ? "M99 42Q83 53 71 57.5 55 63.5 47.5 73.5M45 80Q57 89 80 82" : "M99 41L46 76",
      3.6,
      C.belt,
    ) +
    put(
      45.5,
      76,
      fill("M-2.2-6H2.2V0H-2.2Z", C.steel2) +
        fill("M-4-2.5Q-4-3.5-3-3.5H3Q4-3.5 4-2.5V7H-4Z", C.belt) +
        fill("M-2.4-1.8H2.4V1.4H-2.4Z", C.lamp),
      wide ? 32 : 56,
    ) +
    fill(
      poly(
        [
          [-6, 80],
          [6, 80],
          [40, 41, 9],
          [99, 36, 6],
          [104, 91],
          [104, 146],
          [-6, 112],
        ],
        0,
      ) + win,
      C.t2,
      ' fill-rule="evenodd"',
    ) +
    fill("M-6 99L104 125.5V146L-6 112Z", C.t3) +
    fill("M-6 96L104 121.5V125.5L-6 99Z", C.t1) +
    line("M104 92V146", 1.2, C.t3) +
    fill("M84 97L95 99V103L84 101Z", C.t3)
  }</g>`;
  t += bulb(wide ? 258 : 262, 43, 1, 7, C.navy, C.bulb);
  t += wide
    ? line("M115 41Q121 66 124 92Q129 95 128 103", 1.3, C.rope) + egg(124, 92, 2, 2, C.rope)
    : line("M134 36Q142 66 142 95Q147 98 145 107", 1.6, C.rope) + egg(142, 95, 2.5, 2.5, C.rope);
  s += wide ? t : `<g transform="matrix(.66 0 0 .66 -37 2)">${t}</g>`;

  // the small table that stands nearest to you: the finest ones, and the scale
  s += wide
    ? fill("M108 137H326L348 160H82Z", C.cloth) +
      fill("M190 137H326L348 160H152Z", C.cloth2) +
      fill("M82 160H348V168H82Z", C.cloth3) +
      egg(117, 150, 24, 3.2, C.sh) +
      egg(197, 156.5, 50, 3.2, C.sh) +
      egg(274, 155, 24, 3, C.sh) +
      pine(C, 133, 122, 2.1, -4) +
      basket(C, 212, 155.5, 1.28) +
      scale(C, 296, 155, 0.58)
    : fill("M34 85H156L172 106H18Z", C.cloth) +
      fill("M82 85H156L172 106H66Z", C.cloth2) +
      fill("M18 106H172V112H18Z", C.cloth3) +
      egg(66, 103.5, 42, 2.6, C.sh) +
      egg(126, 102, 18, 2.4, C.sh) +
      basket(C, 78, 102.5, 1.08) +
      scale(C, 137, 102, 0.47);
  return `<svg viewBox="0 0 ${W} ${H}">${s}</svg>`;
};

// ---- SEA. You stand under a sea almond tree on an empty beach, before the swing. The low sun is on the right
const SEA = {
  light: {
    sky: "#cbbfea",
    sky2: "#e6cfe6",
    sky3: "#fbdcc8",
    sun: "#fff8e2",
    sun2: "#fdeccd",
    isle: "#a9a3dc",
    isle2: "#c3b6e4",
    sea: "#46aebb",
    sea2: "#6fc6c8",
    sea3: "#a5dfd6",
    path: "#fdf0d0",
    foam: "#ffffff",
    wet: "#e9c3a4",
    sand: "#fbe3c0",
    shade: "#dcb0a8",
    wood: "#c98462",
    wood2: "#eab58c",
    wood3: "#94584f",
    rope: "#c9986c",
    rope2: "#98674f",
    c1: "#f28a72",
    c2: "#c9484a",
    c3: "#fff3e0",
    c4: "#ecd2c0",
    c5: "#2b6c7a",
    cup: "#e9e4f8",
    cup2: "#a497d6",
    milk: "#fff3e0",
    mid: "#e0a06f",
    cof: "#b76a48",
    cof2: "#9d563d",
    ice: "#ffffff",
    ice2: "#cfdcf7",
    lid: "#ffffff",
    lid2: "#dcd5f2",
    straw: "#f0664a",
    straw2: "#ffd6bd",
    ray: "#ffffff",
    trunk: "#8a5862",
    trunk2: "#684259",
    trunk3: "#c08a78",
    cord: "#4a3a55",
    glass: "#eef3f4",
    l1: "#4a9a86",
    l2: "#93b957",
    l3: "#37807f",
    r1: "#ec6a55",
    r2: "#f7957a",
  },
  dark: {
    sky: "#12334a",
    sky2: "#1d5064",
    sky3: "#7d4f7c",
    sun: "#ec8a70",
    isle: "#0f2c41",
    isle2: "#174358",
    sea: "#14485d",
    sea2: "#1c5b6e",
    sea3: "#1f6371",
    path: "#b5668a",
    foam: "#dcebe2",
    wet: "#776472",
    sand: "#ab8672",
    sand2: "#cfa57f",
    shade: "#85656a",
    hull: "#0a2133",
    squid: "#5cff86",
    squid2: "#3fb487",
    wood: "#b96e58",
    wood2: "#f0b48c",
    wood3: "#6f4450",
    rope: "#e0bd94",
    rope2: "#9a6f66",
    c1: "#f8977a",
    c2: "#c94a4f",
    c3: "#fff4d8",
    c4: "#dcb49c",
    c5: "#1f5c6c",
    cup: "#7f79b8",
    cup2: "#cdbde6",
    milk: "#fbe6d2",
    mid: "#d49160",
    cof: "#ab6241",
    cof2: "#8c4b38",
    ice: "#f6f2ff",
    ice2: "#c6bcec",
    lid: "#ffe9c6",
    lid2: "#a69cd8",
    straw: "#f0664a",
    straw2: "#ffd6b8",
    ray: "#fff3e0",
    trunk: "#5a3f56",
    trunk2: "#33304a",
    trunk3: "#c98468",
    cord: "#0f2136",
    glass: "#fffbe6",
    lit: "#f0a67c",
    lit2: "#ffd6a2",
    glow2: "#c3bd8c",
    l1: "#2a6570",
    l2: "#4a8570",
    l3: "#1e4a5e",
    r1: "#c9525a",
    r2: "#e37f72",
  },
};
const LEAF = "M-.8 0C-1 7-7.5 13-7 21-6.5 27-2.5 30 0 32 2.5 30 6.5 27 7 21 7.5 13 1 7 .8 0Z",
  HALF = "M.8 0C1 7 7.5 13 7 21 6.5 27 2.5 30 0 32L.3 4Z";
// leaves of a sea almond stand in a ring at the end of a branch: [turn, length, coral]
const spray = (C, x, y, k, rot, red) =>
  put(
    x,
    y,
    [-96, -50, -12, 31, 72]
      .map((a) => `<path d="${LEAF}" fill="${C.l3}" transform="rotate(${a})"/>`)
      .join("") +
      SPRAY.map(
        ([a, l], i) =>
          `<g transform="rotate(${a}) scale(${i === red ? 1.05 : l})">${fill(LEAF, i === red ? C.r1 : C.l1) + fill(HALF, i === red ? C.r2 : C.l2)}</g>`,
      ).join(""),
    rot,
    k,
  );
const SPRAY = [
  [-76, 1.05],
  [-31, 1.2],
  [9, 1.05],
  [51, 1.25],
  [94, 1],
];
// Ploy's iced coffee as at her desk (ploy): milk below, coffee above, ice, a flat lid and a coral straw
const coffee = (C, x, y, k, side) => {
  const turn = (h) => (side > 0 ? `<g transform="scale(-1 1)">${h}</g>` : h),
    ice = (P) =>
      fill(poly(P, 1.8), C.ice2) +
      fill(
        poly(
          P.map(([X, Y]) => [X, Y - 1.5]),
          1.8,
        ),
        C.ice,
      );
  return part(
    "coffee",
    x,
    y,
    `<g transform="scale(${k})">${
      egg(side * 9, -1, 15, 2.8, C.wood) +
      fill("M-14.6-43H14.6L10.9-1Q10 1.6 0 1.6T-10.9-1Z", C.cup2) +
      fill("M-13.3-43H13.3L9.8-1.8Q9 .3 0 .3T-9.8-1.8Z", C.cup) +
      fill("M.2-43H4.2L2.4-33H-1.6Z", C.straw) +
      fill("M-12.5-33H12.5L9.8-1.8Q9 .3 0 .3T-9.8-1.8Z", C.milk) +
      fill("M-12.5-33H12.5L10.7-12.5Q5-8 0-12T-10.6-11Z", C.mid) +
      fill("M-12.5-33H12.5L11.4-20.5Q6-16 0-20T-11.3-19.5Z", C.cof) +
      turn(fill("M-12.5-33H-8.6L-7.6-18.3Q-9.5-18-11.3-19.5Z", C.cof2)) +
      ice([
        [-11, -36],
        [-4.5, -37.5],
        [-3.3, -31],
        [-9.8, -29.5],
      ]) +
      ice([
        [3.8, -37.5],
        [10.3, -36],
        [9.2, -29.5],
        [2.7, -31],
      ]) +
      ice([
        [-3.6, -33.5],
        [3.4, -33.5],
        [3.2, -27],
        [-3.3, -27],
      ]) +
      turn(fill("M9.8-40H12.3L9.1-4H7.4Z", C.ray)) +
      egg(0, -43.6, 15.9, 3.1, C.cup2) +
      egg(0, -44.6, 15.9, 2.8, C.lid) +
      egg(0, -44.6, 13, 1.9, C.lid2) +
      fill("M.6-44.5L4.8-66H7L2.8-44.5Z", C.straw2) +
      fill("M2.8-44.5L7-66H9.3L5-44.5Z", C.straw)
    }</g>`,
  );
};
const all = (f, A) => A.map((a) => f(...a)).join("");
// a cotton cloth (pha khao ma), folded narrow: it lies over the plank and falls straight down. Coral bands, thin deep teal lines,
// dark where two coral bands cross, and a calm border at its end
const cloth = (C, w, h) => {
  const at = (u, v) => {
      const X = u * w + 7.8,
        Y = 9.8 - u * w * 0.05;
      return v < 0
        ? [X + v * 7.8, Y + v * 9.8]
        : [X + (u - 0.5) * v * 0.06, Y + v + Math.sin(u * 8 + 1) * v * 0.05];
    },
    N = [0, 0.25, 0.5, 0.75, 1]; // v from -1, the back edge, over the lip at 0 down to h
  const path = (A) => `M${A.map((a) => pt(at(...a))).join("L")}Z`,
    col = (a, b) =>
      path([
        [a, -1],
        [b, -1],
        [b, 0],
        [b, h],
        [a, h],
        [a, 0],
      ]),
    row = (a, b) => path([...N.map((u) => [u, a]), ...[...N].toReversed().map((u) => [u, b])]);
  const U = [
      [0.09, 0.19],
      [0.33, 0.43],
      [0.57, 0.67],
      [0.81, 0.91],
    ],
    R = [
      [-0.75, -0.4],
      [1, 4],
      [7.5, 10.5],
      [14, 17],
    ].filter(([v]) => v < h - 7);
  return (
    fill(
      all(row, [
        [-1, 0],
        [0, h],
      ]),
      C.c3,
    ) +
    fill(col(0, 0.2), C.c4) +
    fill(all(col, U) + all(row, [...R, [h - 3, h]]), C.c1) +
    fill(
      U.flatMap(([a, b]) =>
        R.map(([v, q]) =>
          path([
            [a, v],
            [b, v],
            [b, q],
            [a, q],
          ]),
        ),
      ).join(""),
      C.c2,
    ) +
    fill(
      all(col, [
        [0.25, 0.275],
        [0.49, 0.515],
        [0.73, 0.755],
      ]) +
        all(
          row,
          R.map(([, q]) => (q < 0 ? [-0.15, -0.05] : [q + 1.2, q + 2])),
        ),
      C.c5,
    )
  );
};
const l4 = (d, W, c) => line(d, f1(W), c);
// one rope: a flat tone with a narrow shaded side, slung twice around the branch and knotted below it. w thick, h is the branch there
const rope = (C, x, y, X, Y, w, h) => {
  const turns = (d) =>
    `M${f1(x - w * 1.3 + d)} ${y}Q${f1(x - w * 2 + d)} ${f1(y - h * 0.5)} ${f1(x - w * 1.1 + d)} ${f1(y - h)}M${f1(x + w * 0.5 + d)} ${y}Q${f1(x - w * 0.2 + d)} ${f1(y - h * 0.5)} ${f1(x + w * 0.7 + d)} ${f1(y - h)}`;
  return (
    l4(turns(0), w, C.rope) +
    l4(turns(-w * 0.35), w * 0.35, C.rope2) +
    l4(`M${f1(x)} ${y}L${f1(X)} ${f1(Y)}`, w, C.rope) +
    l4(`M${f1(x - w * 0.33)} ${y}L${f1(X - w * 0.33)} ${f1(Y)}`, w * 0.35, C.rope2) +
    l4(
      `M${f1(x + w * 0.4)} ${f1(y + w)}q${f1(w * 1.8)} ${f1(w)} ${f1(w * 1.3)} ${f1(w * 3.4)}`,
      w * 0.8,
      C.rope,
    ) +
    egg(x, y + w * 0.7, w * 1.35, w * 1.05, C.rope) +
    egg(x - w * 0.45, y + w * 0.9, w * 0.8, w * 0.8, C.rope2)
  );
};
// one leaf has turned red and fallen, as they do all winter: it lies flat on the sand
const fallen = (C, x, y, k) =>
  `<g transform="translate(${x} ${y}) scale(${k} ${f1(k * 0.72)}) rotate(-116)">${put(-2.5, -2, fill(LEAF, C.shade))}${fill(LEAF, C.r1) + fill(HALF, C.r2) + line("M0-3V4", 1.8, C.r1) + line("M0 4Q-.6 16 0 30", 1.1, C.c3) + line("M0 20L-5 23M0 14L-5.500 18M0 20L5 23M0 14L5.500 18", 0.7, C.c3)}</g>`;
// the shadow of such a ring of leaves, flat on the sand
const shadow = (C, x, y, k, rot) =>
  `<g transform="translate(${x} ${y}) scale(${k} ${f1(k * 0.4)}) rotate(${rot})" fill="${C.shade}">${SPRAY.map(([a, l]) => `<path d="${LEAF}" transform="rotate(${a}) scale(${l})"/>`).join("")}</g>`;
const edge = (A) => `M${pt(A[0])}${curve(A)}`;
const sea = ({ format, theme }) => {
  const C = SEA[theme],
    wide = format === "wide",
    dark = theme === "dark",
    [W, H] = wide ? [342, 168] : [164, 112],
    hz = wide ? 66 : 44,
    sx = wide ? 286 : 142,
    sh = wide ? 116 : 81,
    k = wide ? 1 : 0.68;
  let s =
    `<rect width="${W}" height="${H}" fill="${C.sky}"/>` +
    fill(
      `M0 ${hz * 0.5}Q${W * 0.3} ${hz * 0.3} ${W * 0.55} ${hz * 0.42}T${W} ${hz * 0.2}V${hz}H0Z`,
      C.sky2,
    ) +
    fill(
      `M0 ${hz * 0.86}Q${W * 0.35} ${hz * 0.68} ${W * 0.6} ${hz * 0.72}T${W} ${hz * 0.5}V${hz}H0Z`,
      C.sky3,
    );
  s += dark
    ? fill(`M${W * 0.2} ${hz}Q${W * 0.7} ${hz * 0.86} ${W} ${hz * 0.8}V${hz}Z`, C.sun)
    : put(sx, hz - 17 * k, egg(0, 0, 21, 21, C.sun2) + egg(0, 0, 12.5, 12.5, C.sun), 0, k);
  s += put(
    wide ? 54 : 16,
    hz,
    fill("M-60 0Q-40-8-26-10-14-17 4-13 22-11 30-5L44 0Z", C.isle) +
      fill("M36 0Q46-7 62-7 78-8 92 0Z", C.isle2),
    0,
    k,
  );
  s +=
    `<rect y="${hz}" width="${W}" height="${H}" fill="${C.sea}"/>` +
    fill(
      `M0 ${hz + 15 * k}Q${W * 0.25} ${hz + 11 * k} ${W * 0.5} ${hz + 15 * k}T${W} ${hz + 12 * k}V${H}H0Z`,
      C.sea2,
    ) +
    fill(
      `M0 ${hz + 31 * k}Q${W * 0.3} ${hz + 24 * k} ${W * 0.6} ${hz + 30 * k}T${W} ${hz + 24 * k}V${H}H0Z`,
      C.sea3,
    );
  if (!dark)
    s += put(
      sx,
      hz,
      fill(
        [
          [2, 11],
          [7, 16],
          [13, 12],
          [18, 24],
          [25, 17],
          [31, 30],
          [38, 22],
        ]
          .map(
            ([y, w4], i) =>
              `M${-w4} ${y}Q${i % 2 ? 3 : -4} ${y - 2.5} ${w4} ${y} ${i % 2 ? -4 : 3} ${y + 3} ${-w4} ${y}Z`,
          )
          .join(""),
        C.path,
      ),
      0,
      k,
    );
  // in the evening the squid boats stand far out: a small dark hull, and above it the green lamps
  if (dark)
    s += (
      wide
        ? [
            [112, 0.9],
            [268, 0.8],
            [322, 1.05],
          ]
        : [
            [44, 1.15],
            [146, 1],
          ]
    )
      .map(([x, q]) =>
        put(
          x,
          hz,
          fill("M-4 4.5Q0 3 4 4.5 0 6-4 4.5ZM-3 8.5Q0 7.3 3 8.5 0 9.7-3 8.5Z", C.squid2) +
            fill(
              "M-8-2H8L6 1.5H-6.5ZM3-5H6V-2H3ZM-.4-8H.400V-2H-.4ZM-6.5-7H6.5V-6.3H-6.5Z",
              C.hull,
            ) +
            [-5.7, -1.9, 1.9, 5.7].map((X) => egg(X, -5.6, 1.1, 1.1, C.squid)).join(""),
          0,
          q,
        ),
      )
      .join("");
  // the beach, with leaf shadows, the shadow of the swing, and the star of a sand crab
  s += put(
    0,
    sh,
    fill("M0-3Q60-11 130-2T342-8V60H0Z", C.foam) +
      fill("M0 1Q60-7 130 2T342-4V60H0Z", C.wet) +
      fill("M0 8Q60-2 130 7T342 2V60H0Z", C.sand),
    0,
    k,
  );
  const lamp = wide ? [174, 14] : [80, 9.5];

  if (dark) s += wide ? egg(176, 176, 200, 38, C.sand2) : egg(84, 117, 96, 25, C.sand2);
  s += wide
    ? shadow(C, 8, 130, 1.4, 20) +
      shadow(C, 330, 134, 1.2, -30) +
      fill("M52 153L214 146 234 153 70 162Z", C.shade) +
      fallen(C, 254, 147, 1.1)
    : fill("M12 101L98 96.5 111 101 24 106Z", C.shade) + fallen(C, 124, 100, 0.85);
  // ---- the branch of the sea almond, and the bulb that hangs from it. The sun lights it from below
  const [ox, oy, m] = wide ? [58, 90, 1.3] : [10, 61, 0.74],
    on = (x, y) => [ox + x * m, oy + y * m],
    bough = wide
      ? [
          [
            [-9, -5],
            [50, -4],
            [110, -6],
            [180, -4],
            [260, -6],
            [351, -9],
          ],
          [
            [351, 5],
            [300, 9],
            [244, 12],
            [180, 14],
            [130, 13],
            [82, 17],
            [30, 21],
            [-9, 27],
          ],
        ]
      : [
          [
            [-9, -5],
            [40, -4],
            [90, -5],
            [173, -8],
          ],
          [
            [173, 3],
            [116, 8],
            [80, 9.5],
            [50, 9],
            [22, 12],
            [-9, 17],
          ],
        ],
    under = bough[1].map(([x, y]) => [x, y - 4 * k]);
  if (dark) s += put(lamp[0], lamp[1] + 15 * k, egg(0, 0, 11, 10.5, C.glow2), 0, k * 1.1);
  s +=
    fill(`${edge(bough[0])}L${pt(bough[1][0])}${curve(bough[1])}Z`, C.trunk) +
    fill(
      `${edge(bough[0])}L${pt(under[0])}${curve(under.map(([x, y], i) => [x, y - (2 + (i % 3)) * k]))}Z`,
      C.trunk2,
    ) +
    line(edge(bough[1].map(([x, y]) => [x, y - 0.8])), f1(1.8 * k), C.trunk3);
  // in the evening the bulb warms what is near it: the underside of the branch, the plank, the cloth, one side of the cup
  if (dark) {
    const [x, y] = lamp,
      a = wide ? 40 : 25;
    s += fill(
      `M${x - a} ${y - 1}Q${x} ${f1(y - 8 * k)} ${x + a} ${y - 1.5}Q${x} ${y + 1} ${x - a} ${y - 1}Z`,
      C.lit,
    );
  }
  // ---- leaves beside the ropes, never on them
  s += (
    wide
      ? [
          [24, 18, 1.15, 10, 9],
          [132, 9, 1, 4, 1],
          [330, 4, 1.05, 10, 3],
        ]
      : [
          [0, 12, 0.66, -14, 9],
          [51, 6, 0.74, 2, 1],
          [162, 0, 0.7, 16, 9],
        ]
  )
    .map((a) => spray(C, ...a))
    .join("");
  // ---- the swing hangs from the branch on two ropes
  const end =
      fill("M-2 0H2Q3 2 1.5 3.5L3.5 8 1 7-.5 9.5-1.5 7-4 8-1.5 3.5Q-3 2-2 0Z", C.rope) +
      fill("M-2 0H-.3L0 3.5-.5 9.5-1.5 7-4 8-1.5 3.5Q-3 2-2 0Z", C.rope2),
    w = wide ? 2.7 : 1.9;
  const swing =
      put(
        ox,
        oy,
        put(13, 14.5, end) +
          put(147, 7, end) +
          fill("M0 0L150-7 158 2 8 10Z", C.wood2) +
          (dark
            ? fill("M40-1.9L122-5.7 135 3.2 36 8.5Z", C.lit2)
            : fill("M76 2.5L128-.5 150-2.5 152 0 112 3Z", C.wood)) +
          fill("M8 10L158 2V8.5L8 16.5Z", C.wood) +
          fill("M0 0L8 10V16.5L0 6.5Z", C.wood3) +
          put(30, -1.2, cloth(C, 34, wide ? 22 : 20)),
        0,
        m,
      ) +
      (wide
        ? rope(C, 82, 17, ...on(13, 5), w, 16) +
          rope(C, 244, 12, ...on(146, -2), w, 14) +
          coffee(C, 212, 89.5, 0.95, dark ? 1 : -1)
        : rope(C, 22, 12, ...on(13, 5), w, 12) +
          rope(C, 116, 8, ...on(146, -2), w, 10) +
          coffee(C, 98, 60, 0.6, dark ? 1 : -1)),
    [jx, jy] = wide ? [163, 14] : [69, 10];
  s += part("swing", jx, jy, put(-jx, -jy, swing)); // it swings around the branch
  s += bulb(...lamp, wide ? 1 : 0.68, 10, C.cord, C.glass);
  return `<svg viewBox="0 0 ${W} ${H}">${s}</svg>`;
};

// ---- CHIANG MAI. Your seat in the night train in the morning. The first sun comes over the mountains on the right
const MAI = {
  light: {
    side: -1, // where the shadows on the table fall: away from the sun, in the evening away from the lamp
    sky: "#bfe0ea",
    sky2: "#e4ecdf",
    sky3: "#fdeecb",
    sun: "#fffaf0",
    sun2: "#fff3d4",
    m1: "#a5cfc0",
    m1b: "#b9dac6",
    mist: "#fdf8ee",
    mist2: "#dcebe4",
    m2: "#74b595",
    m2b: "#8fc79c",
    m4: "#3f9379",
    rice: "#c9dd83",
    rice2: "#8fbd62",
    rice3: "#dfe99c",
    c1: "#f490ae",
    c2: "#fbbccb",
    c3: "#dc6c93",
    bark: "#7b4a58",
    thatch: "#c89a62",
    thatch2: "#9a6c4c",
    hut: "#7a5347",
    glow: "#f3d7a0",
    ban: "#38877c",
    ban2: "#86bf5f",
    ban3: "#a3b56a",
    wall: "#e9ddd0",
    wall2: "#fcf0d8",
    frame: "#bcc6d6",
    frame2: "#f3f6f8",
    r1: "#d8424a",
    r2: "#f0695c",
    r3: "#a92f45",
    r4: "#ff947a",
    k1: "#ee6f55",
    hook: "#5a6b86",
    table: "#dfc8ae",
    table2: "#a98d84",
    table3: "#cdb29b",
    cup: "#fffdf6",
    cup2: "#d3d9ea",
    cup3: "#3f9a9a",
    tea: "#a8633f",
    rack: "#94a2bb",
    steam: "#ffffff",
    b1: "#3b3f6e",
    b2: "#2a2c54",
    b3: "#e2574c",
    b4: "#f58b70",
    b5: "#fff0d8",
    b6: "#f5bd45",
    lamp: "#5a6b86",
    bulb: "#fff6d8",
  },
  dark: {
    side: 1,
    sky: "#12334a",
    sky2: "#1d5064",
    sky3: "#f0875f",
    m1: "#2c6473",
    m1b: "#37727c",
    mist: "#6fa3a4",
    mist2: "#4b8489",
    m2: "#235a62",
    m2b: "#2f6b6b",
    m4: "#174a50",
    rice: "#4d8566",
    rice2: "#2d6358",
    rice3: "#6a9c70",
    c1: "#cb6a8b",
    c2: "#eb98a8",
    c3: "#984a74",
    bark: "#3a2a44",
    thatch: "#a06f52",
    thatch2: "#6b4a4a",
    hut: "#3d2e40",
    glow: "#ffd98a",
    ban: "#1d5a55",
    ban2: "#3f8260",
    ban3: "#56805a",
    wall: "#173e55",
    wall2: "#28566b",
    frame: "#4a7d90",
    frame2: "#8fb6bd",
    r1: "#c23a48",
    r2: "#ee6a58",
    r3: "#7c2440",
    r4: "#ff9f7c",
    k1: "#e2634f",
    hook: "#8fb0b4",
    table: "#e9bf94",
    table2: "#3a4a5c",
    table3: "#8c6a70",
    cup: "#fff0d6",
    cup2: "#b894a8",
    cup3: "#35868c",
    tea: "#96553c",
    rack: "#6c9aa6",
    steam: "#a9cbcd",
    b1: "#5d5a96",
    b2: "#433f74",
    b3: "#d8524f",
    b4: "#f0866c",
    b5: "#ffe9c6",
    b6: "#f6d9a0",
    lamp: "#8fb0b4",
    bulb: "#fffbe6",
    pool: "#5f8f84",
  },
};
// a cotton shoulder bag as the hill people weave it: the broad strap runs down both sides, a red band with a pattern, tassels.
// It hangs from its strap, so its mouth is drawn together and its foot is wide
const TASSEL = "M-1.8 0H1.8L3.4 12 1.3 10.5 0 13-1.3 10.5-3.4 12Z";
const bag = (C) =>
  fill("M-4-1H1.5L-5.500 31H-13Z", C.b3) +
  fill("M-1.5-1H4L13 31H5.500Z", C.b4) +
  put(-17, 72, fill(TASSEL, C.b3), 7) +
  put(-6, 74, fill(TASSEL, C.b4), 2) +
  put(6, 74, fill(TASSEL, C.b3), -2) +
  put(17, 72, fill(TASSEL, C.b4), -7) +
  fill("M-13 30Q-6 34 0 32T13 30C15 45 19 58 20 71Q0 77-20 71C-19 58-15 45-13 30Z", C.b1) +
  fill("M-13 30L-7 32.500C-10 46-12 60-12.500 72.600L-20 71C-19 58-15 45-13 30Z", C.b2) +
  fill(
    "M-1 33Q-4 40-3.500 47H-1.500Q-1 40 1.500 32.500ZM8 32Q7 40 9 47H10.500Q9.500 39 10 31.500Z",
    C.b2,
  ) +
  fill("M-16.400 48Q0 52.500 16.400 48L19 64.500Q0 69.500-19 64.500Z", C.b3) +
  fill(
    "M-14.500 57L-9.800 51.500-5 58-9.800 64ZM-5 58L0 52.500 5 58 0 64.500ZM5 58L9.800 51.500 14.500 57 9.800 64Z",
    C.b5,
  ) +
  line("M-16.600 48.500Q0 53 16.600 48.500M-18.800 64Q0 69 18.800 64", 1.6, C.b6);
// a paper cup with a sleeve, filled to the rim
const paper = (C, x, y, k, band) =>
  put(
    x,
    y,
    egg(C.side * 7, 0, 10.5, 2.4, C.table2) +
      fill("M-10-24H10L7.5-1Q7 1.5 0 1.5T-7.5-1Z", C.cup) +
      fill("M-10-24H-4L-3.5 1.4Q-7 1.2-7.5-1Z", C.cup2) +
      fill("M-9.3-17Q0-15 9.3-17L8.2-6.5Q0-4.5-8.2-6.5Z", band) +
      egg(0, -24, 10.8, 2.9, C.cup) +
      egg(0, -23.8, 8.8, 2, C.tea),
    0,
    k,
  );
const steam = (C, x, y, k) =>
  part(
    "steam",
    x,
    y,
    `<g transform="scale(${k})">${fill("M-2.5 0C-6-5 1-8-1-15 5-10 1-6 4-1Z", C.steam)}</g>`,
  );
// a banana plant: a few broad leaves on long stalks, with a pale rib, and torn by the wind: [turn, length, torn]
const LEAF1 = "M0 0C-5-4-9-11-9.500-20L-5.500-21-9.700-24C-9.500-33-5-42 3-47 2-30 1-15 0 0Z",
  LEAF2 =
    "M0 0C4-4 9-9 10.500-17L5.500-18.500 10.800-21C11-25 10.700-28 10-31L6-30.500 9.300-34C8-39 6-43 3-47 2-30 1-15 0 0Z";
const banana = (C, x, y, k, few) =>
  put(
    x,
    y,
    egg(6, -12, 30, 17, C.m4) +
      [
        [-78, 0.8],
        [-38, 0.95],
        [74, 0.9],
        [44, 1],
        [4, 1.1],
      ]
        .slice(few ? 2 : 0)
        .map(
          ([a, q]) =>
            `<g transform="rotate(${a}) scale(${a < 0 ? -q : q} ${q})">${line("M0 6L0-8", 2, C.ban3)}<g transform="translate(0 -6)">${fill(LEAF1, a < 0 ? C.ban2 : C.ban) + fill(LEAF2, a < 0 ? C.ban : C.ban2) + fill("M-.7 0H.9C1.500-15 2.500-30 3-47 1.200-30 0-15-.7 0Z", C.ban3)}</g></g>`,
        )
        .join(""),
    0,
    k,
  );
// a wooded slope: [x, y] of its line, d wide and h high are its trees. Short steps from tree to tree keep it light
const woods = (A, d, h, c) => {
  const at = (x3) => {
      const i = Math.max(
          1,
          A.findIndex((p5) => p5[0] >= x3),
        ),
        [a, b] = [A[i - 1], A[i]],
        t = (x3 - a[0]) / (b[0] - a[0]);
      return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t);
    },
    end = A[A.length - 1][0];
  let [x, y] = A[0],
    p = `M${x} 140V${y}`;
  for (let i = 0; x < end; i++) {
    const w = Math.round(d * [1, 0.7, 1.25, 0.85][i % 4]),
      v = Math.round(at(Math.min(x + w, end))) - y;
    p += `q${f1(w / 2)} ${Math.round(v / 2 - h * [1, 0.8, 1.3, 0.9][i % 4])} ${w} ${v}`;
    x += w;
    y += v;
  }
  return fill(p + "V140Z", c);
};
// a wild Himalayan cherry in January: several stems, a wide loose crown, pink all over, and not a leaf on it
const ruff = (x, y, rx, ry, n, h) => {
  const P = [...Array(n)].map((_, i) => {
    const t = (i / n) * 6.283,
      q = 1 + Math.sin(i * 2.4) * 0.08;
    return [
      Math.round(2 * (x + Math.cos(t) * rx * q)) / 2,
      Math.round(2 * (y + Math.sin(t) * ry * q)) / 2,
    ];
  });
  return `M${P[0].join(" ")}${P.map((a, i) => {
    const b = P[(i + 1) % n],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) / h;
    return `Q${Math.round((a[0] + b[0]) / 2 + (b[1] - a[1]) / l)} ${Math.round((a[1] + b[1]) / 2 - (b[0] - a[0]) / l)} ${b.join(" ")}`;
  }).join("")}Z`;
};
const CROWN = ruff(0, -28, 24, 12, 13, 5),
  LOW = ruff(-8, -22.5, 13, 4.5, 8, 3),
  TOP = ruff(8, -35, 12, 4, 8, 3);
const cherry = (C, x, y, k) =>
  put(
    x,
    y,
    fill(CROWN, C.c1) +
      fill(LOW, C.c3) +
      fill(TOP, C.c2) +
      fill(
        "M-2.800 2C-2.300-5-5.500-12-11-17L-20-24-19.500-24.700-10-19-9.800-31-8.800-31-8-17C-5-13-3-10-1.500-9-1-14-1-18-3-34L-2-34.300 1.500-20 9-34 10-33.500 3.500-18C2-13 2-11 2.500-9L10-17 15-31 16-30.700 13.500-19 23-25 23.500-24 13-16C6.500-10 3.200-5 3 2Z",
        C.bark,
      ),
    0,
    k,
  );
const below = (A, c) => fill(`M60 140L${pt(A[0])}${curve(A)}L340 140Z`, c);
const mai = ({ format, theme }) => {
  const C = MAI[theme],
    wide = format === "wide",
    dark = theme === "dark",
    [W, H] = wide ? [342, 168] : [164, 112];
  // ---- outside: wooded hills in a sea of mist, terraces of rice with a hut, a wild cherry in flower, banana leaves beside the track
  let v =
    fill("M60-50H340V130H60Z", C.sky) +
    fill("M60 20Q150 8 210 14T340-8V130H60Z", C.sky2) +
    fill("M60 46Q150 38 220 34T340 14V130H60Z", C.sky3) +
    (dark ? "" : egg(238, 34, 17, 17, C.sun2) + egg(238, 34, 10.5, 10.5, C.sun));
  const u = wide ? 92 : 104,
    z = wide ? 1 : 1.5;
  v +=
    woods(
      [
        [u, 46],
        [118, 33],
        [160, 25],
        [214, 42],
        [306, 52],
      ],
      9 * z,
      2.5 * z,
      C.m1,
    ) +
    woods(
      [
        [166, 58],
        [180, 41],
        [212, 43],
        [260, 54],
        [306, 58],
      ],
      9 * z,
      2.5 * z,
      C.m1b,
    ) +
    woods(
      [
        [u, 55],
        [160, 57],
        [215, 54],
        [306, 60],
      ],
      24,
      5,
      C.mist2,
    );
  v +=
    woods(
      [
        [188, 84],
        [216, 64],
        [256, 47],
        [306, 37],
      ],
      10 * z,
      4 * z,
      C.m2,
    ) +
    woods(
      [
        [246, 84],
        [262, 60],
        [306, 45],
      ],
      10 * z,
      4 * z,
      C.m2b,
    ) +
    woods(
      [
        [u, 68],
        [150, 70],
        [196, 72],
        [240, 76],
        [306, 75],
      ],
      21,
      7,
      C.mist,
    ) +
    woods(
      [
        [u, 66],
        [150, 79],
        [190, 86],
        [250, 87],
        [306, 82],
      ],
      11 * z,
      6 * z,
      C.m4,
    );
  // the terraces: a light field, its dark bank, the next field
  v +=
    below(
      [
        [u, 98],
        [140, 97],
        [176, 92],
        [212, 92],
        [246, 85],
        [276, 85],
        [306, 79],
      ],
      C.rice,
    ) +
    below(
      [
        [u, 102],
        [142, 102],
        [180, 96],
        [214, 96],
        [250, 89],
        [280, 89],
        [306, 83],
      ],
      C.rice2,
    ) +
    below(
      [
        [u, 104],
        [144, 105],
        [184, 99],
        [216, 98],
        [254, 91],
        [282, 91],
        [306, 85],
      ],
      C.rice3,
    );
  v +=
    below(
      [
        [u, 111],
        [152, 113],
        [192, 107],
        [224, 107],
        [262, 99],
        [290, 100],
        [306, 96],
      ],
      C.rice2,
    ) +
    below(
      [
        [u, 114],
        [156, 117],
        [196, 111],
        [228, 111],
        [266, 102],
        [294, 103],
        [306, 99],
      ],
      C.rice,
    );
  v +=
    put(
      wide ? 268 : 270,
      wide ? 90 : 92,
      fill("M-9 0V-8H9V0H7V-3H-7V0Z", C.hut) +
        fill("M-3-8H3V-3.500H-3Z", C.glow) +
        fill("M-13-7L-6-17H8L13-7Z", C.thatch) +
        fill("M-13-7L-6-17H-1L-5-7Z", C.thatch2),
      0,
      wide ? 0.95 : 1.25,
    ) +
    cherry(C, wide ? 194 : 197, wide ? 104 : 106, wide ? 1.1 : 1.3) +
    banana(C, wide ? 126 : 132, wide ? 124 : 128, wide ? 0.95 : 1.15, !wide);
  let t = `<g transform="${wide ? "translate(-13 0)" : "matrix(.54 0 0 .54 -31.5 13)"}">${v}</g>`;
  // ---- the wall with its window. The light falls through it to the left, over wall, table and seat
  const hole = wide
    ? poly(
        [
          [84, -20],
          [289, -20],
          [289, 118],
          [84, 118],
        ],
        12,
      )
    : poly(
        [
          [27, -20],
          [129, -20],
          [129, 80],
          [27, 80],
        ],
        9,
      );
  t +=
    fill(`M-9-30H${W + 9}V${H + 9}H-9Z${hole}`, C.wall, ' fill-rule="evenodd"') +
    (dark ? "" : fill(wide ? "M150 118H278L204 168H96Z" : "M64 80H126L86 112H30Z", C.wall2)) +
    line(hole, wide ? 8 : 5.5, C.frame) +
    line(hole, 1.5, C.frame2);
  const seat =
    fill("M-20 24Q-8 14 8 15L48 19Q63 20 66 34L88 126-20 142Z", C.r1) +
    fill("M20 15.5L48 19Q63 20 66 34L88 126 62 130 40 62Z", C.r2) +
    fill("M58 23Q64 26 66 34L88 126 82 127 61 36Q60 28 58 23Z", C.r4) +
    line("M-20 62L71 54", 1.6, C.r3) +
    line("M-20 70L73 62", 1.6, C.r3) +
    fill("M-20 138L88 125Q94 124 100 126L146 136Q153 138 153 144V150L-20 178Z", C.r1) +
    fill("M50 129.5L88 125Q94 124 100 126L146 136Q153 138 153 144V150L62 165 10 152Z", C.r2) +
    fill("M-20 176L153 149V160L-20 190Z", C.r3) +
    fill("M132 153L140 152V180H132Z", C.frame);
  // the small lamp at the seat: off by day, before sunrise it is the only light inside
  const lamp =
    (dark ? fill(`M39 16L58 19 ${wide ? 79 : 60} 62V120H-4L14 52Z`, C.pool) : "") +
    line("M80 44Q88 8 66 6T52 12", 2.6, C.lamp) +
    fill("M76 40H84V50H76Z", C.lamp) +
    egg(48, 20, 6.5, 4.5, C.bulb) +
    fill("M38 15Q42 4 52 6T62 19Q54 24 38 15Z", C.lamp);
  const inside =
    put(0, 0, dark ? lamp : "") +
    put(0, 12, seat) +
    (dark
      ? line("M80 44Q88 8 66 6T52 12", 2.6, C.lamp) +
        egg(48, 20, 6.5, 4.5, C.bulb) +
        fill("M38 15Q42 4 52 6T62 19Q54 24 38 15Z", C.lamp)
      : lamp);
  t += `<g transform="${wide ? "translate(0 0)" : "matrix(.58 0 0 .58 -11 8)"}">${inside}</g>`;
  // the folding table with two cups
  t += wide
    ? fill("M178 128L300 121 326 138 172 149Z", C.table3) +
      fill("M178 128L300 121 314 130 196 148 172 149Z", C.table) +
      fill("M172 149L326 138V143L172 155Z", C.table2)
    : fill("M70 86L146 81 158 91 66 98Z", C.table3) +
      fill("M70 86L146 81 152 86 80 97 66 98Z", C.table) +
      fill("M66 98L158 91V94.5L66 102Z", C.table2);
  t += wide
    ? steam(C, 194, 109, 0.72) +
      steam(C, 222, 108, 0.54) +
      paper(C, 194, 136, 1.05, C.k1) +
      paper(C, 222, 134.5, 1.05, C.cup3)
    : steam(C, 83, 72.5, 0.56) +
      steam(C, 103, 71.5, 0.42) +
      paper(C, 83, 92.5, 0.78, C.k1) +
      paper(C, 103, 91, 0.78, C.cup3);
  const [hx, hy, hk] = wide ? [314, 30, 0.88] : [145, 19, 0.6];
  t +=
    part("bag", hx, hy, `<g transform="rotate(-2) scale(${hk})">${bag(C)}</g>`) +
    put(hx, hy, fill("M-4-12H4V1Q4 5.500 0 5.500T-4 1Z", C.hook), 0, hk);
  return `<svg viewBox="0 0 ${W} ${H}">${t}</svg>`;
};

const DRAW = {
  market,
  sea,
  "chiang-mai": mai,
  "bus-station": ({ theme }) => `<svg viewBox="0 0 164 112">${busStation(theme)}</svg>`,
};
export default {
  names: Object.keys(DRAW),
  draw: ({ name, format, theme }) => {
    step = format === "wide" ? 10 : 4;
    return DRAW[name]?.({ format, theme });
  },
};
