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
const NET = net([-9.5, 0, 9.5]),
  FINE = net([-12, -6, 0, 6, 12]);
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
const TUFT1 = [
    [-58, 8, 2.6, -2],
    [0, 11, 3.2, 0],
    [58, 8, 2.6, 2],
  ]
    .map((a) => leaf(...a))
    .join(""),
  TUFT2 = [
    [-28, 9, 2.6, -1],
    [30, 9, 2.6, 1],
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
const pine = (C, x, y, k, rot, tuft) =>
  put(
    x,
    y,
    fill(tuft ? TUFT1 : CROWN1, C.g1) +
      fill(PINE, C.p1) +
      fill("M-2.5-12.4C-12-11.5-13.5 7-6.2 12-3.5 13.6-1.5 13.4 0 13.4-7 8-7.5-6-2.5-12.4Z", C.p2) +
      fill("M5-11.5C13-5 11.5 9 4.5 12.8 8.5 6 8.5-4 5-11.5Z", C.p3) +
      line(tuft ? NET : FINE, 0.8, C.p4) +
      fill(tuft ? TUFT2 : CROWN2, C.g2),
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
    t5: "#79bdb8",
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
    rim: "#f4fbf8",
    lid: "#cfe6ea",
    floor: "#a8cdd2",
    ray: "#ffffff",
    leaf: "#7fa53e",
    leaf2: "#6b8f3c",
    cream: "#fffefa",
    cream2: "#d9dfee",
    taro: "#c3aee6",
    taro2: "#8f78c4",
    plum: "#663572",
    plum2: "#48245a",
    bulb: "#fffbe6",
    rope: "#fff0e2",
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
    t5: "#6ba79d",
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
    rim: "#ffeed2",
    lid: "#7fa9a8",
    floor: "#4f848a",
    ray: "#fffbe6",
    leaf: "#86a548",
    leaf2: "#577e44",
    cream: "#fffaea",
    cream2: "#efc8b0",
    taro: "#b7a0de",
    taro2: "#7d66b4",
    plum: "#74407f",
    plum2: "#4a2358",
    bulb: "#fffbe6",
    glow: "#4b8480",
    glow2: "#8fae90",
    rope: "#ffd6ae",
  },
};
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

// tako: a cushion of coconut cream that swells out of a small leaf cup; six to a clear box
const tako = (C, plum) =>
  fill("M-11.5-2L-14-5.5C-13 4-11 9-7.5 11.5Q0 13.5 7.5 11.5C11 9 13 4 14-5.5L11.5-2Z", C.leaf) +
  fill("M-14-5.5C-13 4-11 9-7.5 11.5L-3 12.4C-7 8-8 4-8.5 0Z", C.leaf2) +
  fill(
    "M-11.8 1.5C-14-5-8.5-10 0-10 8.5-10 14-5 11.8 1.5 10.5 6.5 5 7.5 0 7.5-5 7.5-10.5 6.5-11.8 1.5Z",
    plum ? C.plum : C.cream,
  ) +
  fill(
    "M-11.8 1.5C-13.5-4-11-7.5-8.5-8.8-11.8-4-10.5 1-5.5 3.8 0 5.8 7.5 5.4 11 3.3 9.5 7 5 7.5 0 7.5-5 7.5-10.5 6.5-11.8 1.5Z",
    plum ? C.plum2 : C.cream2,
  ) +
  (plum
    ? line(
        "M-7-3.5Q-3-7.5 1-5.5M-5.5-1Q-2-5 3-2.5M-3-7.3Q1-5 5-7M-1.5.3Q2-4 7-2.8M-6.5-5.8Q-3-2.5 1-3.3M2-6.8Q4-4 7.5-4.8M-4 .4Q-3-3-.5-6M3.5.2Q3-3 5-6",
        0.65,
        C.cream,
      )
    : fill("M-3.2-4.3L1.2-5.8 4.3-3.8 0-2Z", C.taro) +
      fill("M-3.2-4.3L0-2V1.3L-3.2-.8ZM0-2L4.3-3.8V-.6L0 1.3Z", C.taro2));
const box = (C, x, y, k, plum, gone) =>
  put(
    x,
    y,
    fill("M-36 4L-54 1-41-15H-34Z", C.sh) +
      fill(
        "M-35-38L-38-49Q-38-52-35-52H35Q38-52 38-49L35-38ZM-41 1L-36-39H36L41 1Q41 4 38 4H-38Q-41 4-41 1Z",
        C.rim,
      ) +
      fill("M-32-40L-34-49H34L32-40Z", C.lid) +
      fill("M-14-40L-9-49H-1L-6-40Z", C.rim) +
      fill("M-34-36H34L38.5 0H-38.5Z", C.floor) +
      [0, 1, 2, 3, 4, 5]
        .filter((i) => i !== gone)
        .map((i) =>
          put(
            ((i % 3) - 1) * (i < 3 ? 23 : 25),
            i < 3 ? -27 : -9,
            tako(C, plum),
            0,
            i < 3 ? 0.88 : 0.95,
          ),
        )
        .join("") +
      fill("M-41 1H41Q41 4 38 4H-38Q-41 4-41 1Z", C.ray),
    0,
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
    sx = wide ? 285 : 272,
    K = wide ? 1.16 : 1.24;
  // [x, y, turn, row]: row 0 is far and flat, 1 nearer, 2 stands on the tailgate in detail
  const heap = wide
    ? [
        [152, 50, -6, 0],
        [175, 49, 7, 0],
        [198, 53, -4, 0],
        [136, 70, -10, 0],
        [163, 69, 5, 0],
        [191, 71, -84, 0],
        [218, 73, 6, 0],
        [244, 76, -5, 0],
        [124, 90, -8, 1],
        [149, 91, 6, 1],
        [176, 92, -4, 1],
        [204, 93, 8, 1],
        [231, 92, -6, 1],
        [262, 95, -88, 1],
        [164, 113, 6, 2],
        [190, 114, -6, 2],
        [221, 114, -86, 2],
        [248, 109, 5, 2],
      ]
    : [
        [176, 50, -6, 0],
        [206, 52, 6, 0],
        [161, 74, 7, 1],
        [190, 76, -6, 1],
        [219, 77, 4, 1],
        [249, 80, -84, 1],
        [154, 102, -6, 2],
        [182, 103, 6, 2],
        [210, 104, -4, 2],
        [239, 104, 6, 2],
      ];
  let t =
    fill(
      poly(
        [
          [X - 6, 37],
          [X + 130, 43],
          [X + 132, 92],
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
  t += line("M214 20L209 100", 3, C.steel2);
  for (const [x, y, a, row] of heap)
    t += row > 1 ? pine(C, x, y, K, a, 1) : block(C, x, y, K, a, !row);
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
  t +=
    fill(
      poly(
        [
          [sx - 34, 122],
          [sx - 8, 119],
          [sx + 8, 125],
          [sx - 18, 128],
        ],
        2,
      ),
      C.t5,
    ) +
    scale(C, sx, 125, 0.41) +
    bulb(wide ? 258 : 262, 43, 1, 7, C.navy, C.bulb);
  t += wide
    ? line("M115 41Q121 66 124 92Q129 95 128 103", 1.3, C.rope) + egg(124, 92, 2, 2, C.rope)
    : line("M134 36Q142 66 142 95Q147 98 145 107", 1.6, C.rope) + egg(142, 95, 2.5, 2.5, C.rope);
  s += wide ? t : `<g transform="matrix(.66 0 0 .66 -37 2)">${t}</g>`;

  // the small table that stands nearest to you, with the sweets
  s += wide
    ? fill("M108 137H326L348 160H82Z", C.cloth) +
      fill("M190 137H326L348 160H152Z", C.cloth2) +
      fill("M82 160H348V168H82Z", C.cloth3) +
      box(C, 228, 153, 0.96, 1) +
      box(C, 146, 153, 0.96, 0, 4)
    : fill("M42 85H156L172 106H26Z", C.cloth) +
      fill("M88 85H156L172 106H72Z", C.cloth2) +
      fill("M26 106H172V112H26Z", C.cloth3) +
      box(C, 87, 100.5, 0.76, 0, 4);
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
    foot: "#cf9877",
    ball: "#fff0d4",
    hole: "#a8705f",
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
    foam: "#9fc8c8",
    wet: "#173f52",
    sand: "#1d4a5c",
    shade: "#102f42",
    foot: "#0f2e41",
    ball: "#6f9ea2",
    hole: "#0a2234",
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
// what the tiny sand crabs leave at low tide: rays of little sand balls around a hole
const star = (C, x, y, k, lit) =>
  put(
    x,
    y,
    [10, 52, 95, 140, 182, 228, 275, 318]
      .map((a, i) =>
        [9, 13.5, 18, 22.5]
          .slice(0, 3 + (i % 2))
          .map((d, n) => {
            const t = ((a + n * 5) * Math.PI) / 180,
              X = Math.cos(t) * d,
              Y = Math.sin(t) * d * 0.52,
              q = 1.35 + n * 0.14;
            return (
              egg(X, Y, q, q * 0.85, C.foot) +
              (lit ? egg(X + 0.4, Y - 0.4, q * 0.6, q * 0.5, C.ball) : "")
            );
          })
          .join(""),
      )
      .join("") + egg(0, 0, 3.4, 2, C.hole),
    0,
    k,
  );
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
            ([y, w2], i) =>
              `M${-w2} ${y}Q${i % 2 ? 3 : -4} ${y - 2.5} ${w2} ${y} ${i % 2 ? -4 : 3} ${y + 3} ${-w2} ${y}Z`,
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

  s += wide
    ? shadow(C, 8, 130, 1.4, 20) +
      shadow(C, 330, 134, 1.2, -30) +
      fill("M52 153L214 146 234 153 70 162Z", C.shade) +
      star(C, 270, 151, 1, 1)
    : fill("M12 101L98 96.5 111 101 24 106Z", C.shade) + star(C, 139, 100, 0.8);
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
    sky: "#c9ddec",
    sky2: "#eee0e4",
    sky3: "#fdebcb",
    sun: "#fffaf0",
    sun2: "#fff3d4",
    m1: "#a9c3d6",
    m1b: "#b8cfdc",
    mist: "#f8f1e8",
    m2: "#7fb2c2",
    m4: "#4c9a98",
    water: "#8fcbd8",
    water2: "#dff2ee",
    rice: "#c6dda6",
    rice2: "#a9cf9c",
    rail: "#cdb5a6",
    iron: "#5a5470",
    car: "#7d55a6",
    car2: "#a287c8",
    car3: "#6a3f88",
    pane: "#eef0fb",
    eng: "#f9a738",
    eng2: "#dd6f34",
    eng3: "#ffd27a",
    dark: "#243a5a",
    bridge: "#fffdf6",
    bridge2: "#cfd8e4",
    ban: "#3f8f83",
    ban2: "#8cbf86",
    ban3: "#6d8f6a",
    wall: "#e9ddd0",
    wall2: "#fcf0d8",
    frame: "#bcc6d6",
    frame2: "#f3f6f8",
    r1: "#d8424a",
    r2: "#f0695c",
    r3: "#a92f45",
    r4: "#ff947a",
    y1: "#eab03c",
    y2: "#c8862f",
    y3: "#ffd777",
    k1: "#ee6f55",
    k2: "#c94c48",
    k3: "#fff0d8",
    k4: "#7c3a4a",
    hook: "#5a6b86",
    table: "#dfc8ae",
    table2: "#a98d84",
    table3: "#cdb29b",
    cup: "#fffdf6",
    cup2: "#d3d9ea",
    cup3: "#3f9a9a",
    tea: "#a8633f",
    steam: "#ffffff",
    lamp: "#5a6b86",
    bulb: "#fff6d8",
  },
  dark: {
    side: 1,
    sky: "#0f2c41",
    sky2: "#1b4a5f",
    sky3: "#f0875f",
    m1: "#35627c",
    m1b: "#447790",
    mist: "#3f7482",
    m2: "#285a72",
    m4: "#153e50",
    water: "#3b8594",
    water2: "#79b3b4",
    rice: "#2f6a6c",
    rice2: "#245a60",
    rail: "#3f5f70",
    iron: "#8fb0b4",
    car: "#5a4690",
    car2: "#7a66b0",
    car3: "#43357a",
    pane: "#ffe3a0",
    eng: "#f0954a",
    eng2: "#b3543a",
    eng3: "#ffcf96",
    dark: "#0c2236",
    bridge: "#c3d9dc",
    bridge2: "#7fa3b0",
    ban: "#123748",
    ban2: "#2c6668",
    ban3: "#3d6a62",
    wall: "#173e55",
    wall2: "#28566b",
    frame: "#4a7d90",
    frame2: "#8fb6bd",
    r1: "#c23a48",
    r2: "#ee6a58",
    r3: "#7c2440",
    r4: "#ff9f7c",
    y1: "#e0bd58",
    y2: "#a8703c",
    y3: "#fbe49a",
    k1: "#e2634f",
    k2: "#a83c48",
    k3: "#fbe3c8",
    k4: "#3a2140",
    hook: "#8fb0b4",
    table: "#e9bf94",
    table2: "#3a4a5c",
    table3: "#8c6a70",
    cup: "#fff0d6",
    cup2: "#b894a8",
    cup3: "#35868c",
    tea: "#96553c",
    steam: "#a9cbcd",
    lamp: "#8fb0b4",
    bulb: "#fffbe6",
    pool: "#5f8f84",
  },
};
// a thick knitted hat with ear flaps: it hangs crooked, and one sees into it from below
const hat = (C) =>
  fill("M-20 40Q0 30 21 40 21 50 0 51-20 50-20 40Z", C.k4) +
  line("M-22 65Q-25 70-22 76M25 61Q28 66 26 72", 2.8, C.k1) +
  fill("M-21 40C-26 51-27 61-23 66-18 69-11 64-8 48Z", C.y2) +
  fill("M21 40C27 48 30 57 26 62 21 66 13 61 9 48Z", C.y1) +
  fill(
    "M-4 2C-12 1-16 8-17.5 15-20 21-20.5 28-20.5 39H20.5C20.5 26 18 18 12 11 8 6 3 2.5-4 2Z",
    C.y1,
  ) +
  fill("M-4 2C-12 1-16 8-17.5 15-20 21-20.5 28-20.5 39H-12C-12 24-10 12-4 2Z", C.y2) +
  fill("M3 4C12 8 19.5 19 20.5 39H14C13 22 9 11 3 4Z", C.y3) +
  line(
    "M-7 8l2 2.5 2-2.5M0 8l2 2.5 2-2.5M-10 14l2 2.5 2-2.5M-3 14l2 2.5 2-2.5M4 14l2 2.5 2-2.5",
    1.1,
    C.y2,
  ) +
  fill("M-18.3 19.5Q0 24 16.5 18L19.5 27Q0 33-20.2 28.5Z", C.k3) +
  line("M-18.5 25.5L-14 22 -9.5 28 -5 23 0 29 5 23 9.5 27.5 14 21.5 18.8 25", 2.2, C.k1) +
  fill("M-22.5 33Q0 39 22.5 33V44.5Q0 50.5-22.5 44.5Z", C.k1) +
  fill("M-22.5 33L-10 35.3V47.3L-22.5 44.5Z", C.k2) +
  line("M-17 35V46M-11.5 36V47M-6 36.5V48M-.5 37V48M5 36.5V48M10.5 36V47M16 35V46", 1.3, C.k2) +
  line("M-4 3Q-5-3-1-5 3-3 0 3", 1.5, C.k1);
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
const BLADE = "M0 0C-6-4-9-13-6.5-23-4-31 2-33 6-29 10-23 8-9 0 0Z",
  LIT = "M0 0C0-10 0-21 2.5-31 4-31.5 5-30.5 6-29 10-23 8-9 0 0Z",
  TORN =
    "M0 0C-4-3-6.5-7-7.3-11.5L-3-13.5-7.5-15.5C-7.5-18-7.2-20.5-6.5-23L-2-22.5-5.5-26C-3-32 3-33 6-29 7.5-26.5 8.2-23.5 8-20L3.5-18.5 7.5-16C6.5-9 4-4 0 0Z";
// a banana plant: a stem, and a few broad leaves that lean out of its top. The wind has torn one
const banana = (C, x, y, k) =>
  put(
    x,
    y,
    fill("M-3 0L-1.8-19H1.8L3 0Z", C.ban3) +
      [
        [-88, 0.8],
        [84, 0.85],
        [-46, 1],
        [42, 1],
        [-4, 1.05],
      ]
        .map(
          ([a, q], i) =>
            `<g transform="translate(0 -17) rotate(${a}) scale(${q})">${i === 3 ? fill(TORN, C.ban2) : fill(BLADE, C.ban) + fill(LIT, C.ban2)}</g>`,
        )
        .join(""),
    0,
    k,
  );
const ridge = (A, c) => fill(`M60 130L${pt(A[0])}${curve(A)}L340 130Z`, c);
// ---- your own train, seen out of your window: [x, height]. It starts beside you, takes the curve and the bridge, and the engine is ahead
const bow = (x, w, h, y, c, posts) =>
  line(
    `M${x} ${y}C${f1(x + w * 0.1)} ${f1(y - h * 1.33)} ${f1(x + w * 0.9)} ${f1(y - h * 1.33)} ${x + w} ${y}`,
    3,
    c,
  ) +
  line(
    posts
      .map((t) => {
        const q = t < 0.5 ? t : 1 - t;
        return `M${f1(x + w * t)} ${y}V${f1(y - h * (q < 0.2 ? 0.68 : q < 0.35 ? 0.9 : 1))}`;
      })
      .join(""),
    1.2,
    c,
  );
const wood = (A, h, c) =>
  fill(
    `M40 130V${A[0][1]}${A.slice(1)
      .map(([x, y], i) => `Q${f1((x + A[i][0]) / 2)} ${f1((y + A[i][1]) / 2 - h)} ${x} ${y}`)
      .join("")}V130Z`,
    c,
  );
const mai = ({ format, theme }) => {
  const C = MAI[theme],
    wide = format === "wide",
    dark = theme === "dark",
    [W, H] = wide ? [342, 168] : [164, 112];
  // ---- outside: a round wooded mountain in the haze, a nearer ridge, a wood, low mist between them
  let v =
    fill("M60-50H340V130H60Z", C.sky) +
    fill("M60 20Q150 8 210 14T340-8V130H60Z", C.sky2) +
    fill("M60 46Q150 38 220 34T340 14V130H60Z", C.sky3) +
    (dark ? "" : egg(238, 34, 17, 17, C.sun2) + egg(238, 34, 10.5, 10.5, C.sun));
  const cloud = (A) => fill(blob(A), C.mist);
  v +=
    wood(
      [
        [40, 62],
        [62, 58],
        [78, 54],
        [92, 49],
        [105, 43],
        [118, 36.5],
        [131, 31],
        [144, 27],
        [158, 24.5],
        [172, 23.5],
        [186, 25],
        [199, 28.5],
        [212, 33.5],
        [225, 39.5],
        [239, 45.5],
        [254, 50],
        [350, 56],
      ],
      3,
      C.m1,
    ) +
    fill(
      "M172 25Q196 29 214 38T262 53Q226 54 202 47T172 25ZM131 33Q140 44 160 51 134 51 114 44 122 37 131 33Z",
      C.m1b,
    );
  v +=
    cloud([
      [56, 62],
      [92, 54],
      [136, 58],
      [182, 54],
      [230, 59],
      [300, 56],
      [320, 66],
      [200, 70],
      [100, 70],
    ]) +
    ridge(
      [
        [50, 60],
        [80, 57],
        [110, 62],
        [142, 69],
        [176, 66],
        [206, 62],
        [240, 66],
        [350, 62],
      ],
      C.m2,
    );
  v += cloud([
    [70, 76],
    [104, 69],
    [146, 73],
    [192, 69],
    [236, 74],
    [250, 82],
    [150, 84],
  ]);
  v +=
    wood(
      [
        [40, 74],
        [68, 72],
        [80, 73],
        [92, 75],
        [104, 76],
        [116, 74],
        [128, 71],
        [140, 69],
        [152, 66],
        [164, 64],
        [176, 63],
        [188, 64],
        [200, 66],
        [212, 68],
        [224, 70],
        [236, 70],
        [248, 71],
        [340, 74],
      ],
      7,
      C.m4,
    ) +
    cloud([
      [60, 88],
      [88, 81],
      [122, 83],
      [160, 80],
      [214, 84],
      [226, 92],
      [140, 96],
      [70, 96],
    ]);
  // rice, and a small river: in the wide picture it comes out from under the bridge, in the tile it runs beside the track
  v +=
    fill("M56 95Q120 90 180 92T340 92V136H56Z", C.rice) +
    fill(
      "M56 106Q92 102 126 103L112 111Q84 110 56 114ZM204 104Q230 104 262 112V118Q232 110 202 111Z",
      C.rice2,
    );
  v += !wide
    ? fill("M100 103Q150 99 186 106 216 113 236 134H190Q166 115 100 114Z", C.water) +
      fill(
        "M140 107Q158 104 176 108 158 110 140 107ZM178 113Q190 113 204 120 190 119 178 113Z",
        C.water2,
      )
    : fill("M164 92H194Q203 104 196 116L190 134H104Q112 118 140 112 172 106 164 92Z", C.water) +
      fill(
        "M150 113Q168 108 186 110 172 113 150 113ZM126 121Q150 116 178 119 152 123 126 121ZM170 103Q182 101 192 103 182 105 170 103Z",
        C.water2,
      );
  const way = !wide
      ? [
          [322, 132],
          [262, 68],
          [255, 62],
          [230, 44],
          [224, 40.5],
          [204, 33],
          [199, 31.5],
          [177, 27.5],
          [172, 27],
          [139, 24.5],
        ]
      : [
          [322, 132],
          [262, 68],
          [255, 62],
          [229, 43],
          [223, 39.5],
          [201, 32],
          [196, 30.5],
          [167, 26],
          [159, 25.5],
          [122, 23],
        ],
    at = (i, t7, h) => {
      const [x, H2] = way[i],
        [X, K] = way[i + 1],
        q = H2 + (K - H2) * t7;
      return [x + (X - x) * t7, 77.5 + q * (0.6 - h)];
    },
    quad = (i, a, b, lo, hi) =>
      `M${[
        [a, lo],
        [b, lo],
        [b, hi],
        [a, hi],
      ]
        .map((c) => pt(at(i, ...c)))
        .join("L")}Z`;
  v += !wide
    ? fill(
        "M330 168L262 118 229 103.5 201 97 172 93.5 56 87V90.5L172 97.5 201 101.5 228 109 258 128V168Z",
        C.rail,
      )
    : fill(
        "M330 168L262 118 229 103 201 96.5V101L228 109 258 128V168ZM159 92.5L56 87V90.5L159 97Z",
        C.rail,
      );
  // the bridge: piers and deck behind, two white bows with their posts in front
  if (wide)
    v +=
      bow(150, 51, 34, 92, C.bridge2, [0.14, 0.31]) +
      fill("M158 95H163V105H158ZM199 97H204V109H199Z", C.bridge2) +
      fill("M152 92L210 95.5V99.7L152 96Z", C.bridge);
  v += fill(
    [1, 3, 5].map((i) => quad(i, 0, 1, 0.12, 0.84)).join("") +
      `M${[at(6, 1, 0.12), at(8, 0, 0.12), at(8, 0, 0.8), at(6, 1, 0.8)].map(pt).join("L")}Z`,
    C.dark,
  );
  [
    [
      [0.3, 0.5],
      [0.58, 0.75],
      [0.82, 0.94],
    ],
    [
      [0.1, 0.44],
      [0.56, 0.88],
    ],
    [
      [0.12, 0.44],
      [0.56, 0.88],
    ],
    [
      [0.12, 0.44],
      [0.56, 0.88],
    ],
  ].forEach((panes, n) => {
    const i = n * 2;
    v +=
      fill(quad(i, 0, 1, 0.06, 1), C.car) +
      fill(quad(i, 0, 1, 0.06, 0.2), C.car3) +
      fill(quad(i, 0, 1, 0.9, 1), C.car2) +
      fill(panes.map(([a, b]) => quad(i, a, b, 0.42, 0.78)).join(""), C.pane);
  });
  // the engine goes away from us: its side, its roof, a window at each end
  const loco = (A) => `M${A.map((c) => pt(at(8, ...c))).join("L")}Z`;
  v +=
    fill(quad(8, 0.1, 0.32, -0.02, 0.14) + quad(8, 0.66, 0.88, -0.02, 0.14), C.iron) +
    fill(
      loco([
        [-0.1, 0.12],
        [0, 0.08],
        [0, 0.88],
        [-0.1, 0.84],
      ]),
      C.eng2,
    ) +
    fill(
      loco([
        [0, 0.08],
        [0, 0.88],
        [0.9, 0.88],
        [1, 0.5],
        [1, 0.08],
      ]),
      C.eng,
    ) +
    fill(
      loco([
        [-0.08, 0.86],
        [-0.05, 1],
        [0.84, 1],
        [0.92, 0.86],
      ]) + quad(8, 0.32, 0.6, 0.56, 0.76),
      C.eng2,
    ) +
    fill(quad(8, 0, 1, 0.28, 0.4), C.eng3) +
    fill(
      quad(8, 0.08, 0.22, 0.52, 0.78) +
        loco([
          [0.7, 0.52],
          [0.7, 0.78],
          [0.87, 0.78],
          [0.93, 0.52],
        ]),
      C.dark,
    );
  if (wide) v += bow(155, 52, 35, 95.5, C.bridge, [0.14, 0.28, 0.42, 0.56, 0.7, 0.84]);
  // two banana plants at the near bank
  v += wide ? banana(C, 129, 113, 0.46) + banana(C, 112, 117, 0.58) : banana(C, 146, 121, 0.62);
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
  const [hx, hy, hk] = wide ? [309, 34, 0.7] : [142.5, 22, 0.43];
  t +=
    put(hx, hy, fill("M-4-12H4V0Q4 5-2 4L-2 1Q1 1 1-1H-4Z", C.hook), 0, hk) +
    part("hat", hx, hy, `<g transform="rotate(-3) scale(${hk})">${hat(C)}</g>`);
  return `<svg viewBox="0 0 ${W} ${H}">${t}</svg>`;
};

const DRAW = { market, sea, "chiang-mai": mai };
export default {
  names: Object.keys(DRAW),
  draw: ({ name, format, theme }) => {
    step = format === "wide" ? 10 : 4;
    return DRAW[name]?.({ format, theme });
  },
};
