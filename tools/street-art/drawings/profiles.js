// Nine people, and nobody is seen: each one's thing sits for its portrait in the cone of an evening lamp.
// `draw` gives the round pictures. `things` gives each thing whole, on no ground, for other drawings.

const f1 = (v) => +v.toFixed(1);
// a closed outline through points. A point with a third value is a corner, all others are smooth
const shape = (P, k = 1 / 6) => {
  const n = P.length,
    at = (i) => P[(i + n) % n];
  let d = `M${f1(P[0][0])} ${f1(P[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      e = at(i + 2);
    if (b[2] && c[2]) {
      d += `L${f1(c[0])} ${f1(c[1])}`;
      continue;
    }
    const p = b[2]
        ? [b[0] + (c[0] - b[0]) * k, b[1] + (c[1] - b[1]) * k]
        : [b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k],
      q = c[2]
        ? [c[0] - (c[0] - b[0]) * k, c[1] - (c[1] - b[1]) * k]
        : [c[0] - (e[0] - b[0]) * k, c[1] - (e[1] - b[1]) * k];
    d += `C${f1(p[0])} ${f1(p[1])} ${f1(q[0])} ${f1(q[1])} ${f1(c[0])} ${f1(c[1])}`;
  }
  return `${d}Z`;
};
const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const blob = (P, fill) => path(shape(P), fill);
const oval = (x, y, rx, ry, fill) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const box = (x, y, w, h, r, fill) =>
  `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${r}" fill="${fill}"/>`;
const put = (t, html) => `<g transform="${t}">${html}</g>`;
const trace = (html) => `<g data-part="trace">${html}</g>`;

const INK = "#3a1f35",
  CREAM = "#fff6e2",
  STEEL = { l: "#ffffff", b: "#dfe4ee", s: "#a9b3c9", d: "#6b7791" };

const hw = (y, i = 3) => f1(21 - y * 0.1 - i);
const L2 = (y) => `${-hw(y)} ${y}`;
const R2 = (y) => `${hw(y)} ${y}`;
// ---- the nine things. Light comes from above left. [0, 0] is the middle of the foot, or the point a thing hangs on

const cup = (dark) => {
  const C = {
    edge: dark ? "#e6dff8" : "#f4f0fd",
    in: dark ? "#8f80c0" : "#b3a6dc",
    a: "#8c5342",
    s: "#6f3e3c",
    m: "#c78c5c",
    ms: "#ab7049",
    cream: "#f8dcb0",
    creams: "#deb07c",
    ice: "#ffffff",
    iceb: "#c3cdec",
    tape: "#2fa79f",
    tapes: "#1f7f80",
  };
  const cube = (x, y, a, n) =>
    put(
      `translate(${x} ${y}) rotate(${a})`,
      box(-n / 2, -n / 2, n, n, 3, C.iceb) + box(-n / 2, -n / 2, n * 0.68, n * 0.72, 2.5, C.ice),
    );
  return (
    oval(0, -92, 32, 8, C.edge) +
    oval(0, -91.5, 28.5, 6, C.in) +
    oval(0, -90, 27.6, 5, C.s) +
    put(
      "translate(9 -84) rotate(19)",
      path("M-4.600 0V-52H4.600V0Z", "#fff3e6") + path("M.4 0V-52H4.600V0Z", "#e8664c"),
    ) +
    cube(-15, -94, -15, 17) +
    cube(1, -91, 16, 15) +
    cube(19, -92, -8, 14) +
    path("M-30.200 -92L-21 0Q0 5 21 0L30.200 -92Q28 -84 0 -84T-30.200 -92Z", C.edge) +
    path(`M${L2(-87)}Q-20 -80 0 -80T${R2(-87)}L${R2(-4)}Q0 0 ${L2(-4)}Z`, C.cream) +
    path(`M${R2(-60)}L${R2(-4)}Q12 -2 8 -2L12 -60Z`, C.creams) +
    path(
      `M${L2(-87)}Q-20 -80 0 -80T${R2(-87)}L${R2(-43)}C18 -45 17 -35 8 -35S-4 -43 -10 -39S-17 -32 ${L2(-35)}Z`,
      C.m,
    ) +
    path(`M${R2(-60)}L${R2(-43)}C19 -44 17 -39 10.600 -35.500L12 -60Z`, C.ms) +
    path(
      `M${L2(-87)}Q-20 -80 0 -80T${R2(-87)}L${R2(-54)}C20 -56 16 -46 8 -47S-3 -54 -9 -51S-18 -44 ${L2(-46)}Z`,
      C.a,
    ) +
    path(`M${R2(-87)}L${R2(-54)}C20.500 -55.500 18 -50 11.400 -47.500L14 -82Z`, C.s) +
    path("M-23.500 -78L-19 -77.500L-15 -10L-18 -10Z", C.edge) +
    path("M-32 -92A32 9.500 0 0 0 32 -92L28.500 -93.500A28.500 7 0 0 1 -28.500 -93.500Z", "#ffffff")
  );
};

// from the side: [0, 0] is the rib under its hook
const ladle = () =>
  path("M1 32C1 45 7 52 17 52S33 45 33 32Z", STEEL.b) +
  path("M24 33H33C33 45 27 52 17 52Q24 45 24 33Z", STEEL.s) +
  path("M1 32C1 45 7 52 17 52Q8 45 7 34Z", STEEL.l) +
  oval(17, 32, 16, 4.4, STEEL.l) +
  oval(17, 32.4, 13, 2.8, STEEL.d) +
  path("M.5 -14H7.500L6.500 34H-.5Z", "#7f93b8") +
  path("M.5 -14H4.300L3 34H-.5Z", "#b9c9e4");
const xy = (p) => p.map(f1).join(" ");
const umbrella = (dark, lite) => {
  const C = {
    g: "#25a287",
    gl: "#4dbd9d",
    gs: "#1b8a78",
    gd: "#17776b",
    w: "#fff6e6",
    ws: "#e9dcd0",
    wd: "#eddcc8",
    in: "#0e4f4a",
    inw: "#5f8f8a",
  };
  const W = 58,
    H = 37,
    r = 10,
    top = -150,
    tip = (a) => [W * Math.cos((a * Math.PI) / 180), H - r * Math.sin((a * Math.PI) / 180)],
    near = [2, 48, 94, 140, 186].map(tip),
    far = [200, 232, 258, 291].map(tip);
  const d = lite ? 9 : 8,
    tone = [
      [C.gs, C.gd],
      [C.w, C.wd],
      [C.g, C.gd],
      [C.w, C.wd],
    ];
  const panels = near
    .slice(1)
    .map((b, i) => {
      const a = near[i],
        mx = (a[0] + b[0]) / 2,
        my = (a[1] + b[1]) / 2 - 2;
      return (
        path(
          `M0 0Q${f1(a[0] * 0.74)} ${f1(a[1] * 0.18)} ${xy(a)}Q${f1(mx)} ${f1(my)} ${xy(b)}Q${f1(b[0] * 0.74)} ${f1(b[1] * 0.18)} 0 0Z`,
          tone[i][0],
        ) +
        path(
          `M${xy(a)}Q${f1(mx)} ${f1(my)} ${xy(b)}V${f1(b[1] + d)}Q${f1(mx)} ${f1(my + d + 3)} ${f1(a[0])} ${f1(a[1] + d)}Z`,
          tone[i][1],
        )
      );
    })
    .join("");
  const facet = (a, fill, t) => {
    const p = tip(a),
      q = tip(a + (a > 90 ? -46 : 46)),
      m = [p[0] + (q[0] - p[0]) * (1 - t), p[1] + (q[1] - p[1]) * (1 - t) - 1.4];
    return path(
      `M0 0Q${f1(p[0] * 0.74)} ${f1(p[1] * 0.18)} ${xy(p)}L${xy(m)}Q${f1(m[0] * 0.8)} ${f1(m[1] * 0.3)} 0 0Z`,
      fill,
    );
  };
  return put(
    `translate(0 ${top})`,
    path(`M${-W} ${H}Q-52 ${H + r} 0 ${H + r + 1}T${W} ${H}L0 18Z`, C.in) +
      path(`M${xy(far[0])}L${xy(far[1])}L0 18ZM${xy(far[2])}L${xy(far[3])}L0 18Z`, C.inw) +
      path("M-4 24H4V150H-4Z", STEEL.s) +
      path("M-4 24H1V150H-4Z", "#f6f1f8") +
      trace(put("translate(20 41) rotate(-19) scale(.98)", ladle())) +
      panels +
      facet(140, C.gl, 0.62) +
      facet(48, C.ws, 0.7) +
      path("M-5 1Q0 -6 5 1Q0 3.500 -5 1Z", C.wd),
  );
};
// a large dome, a cream edge, a dark visor with one glint. [0, 0] is the middle of the head
const helmet = (dark) => {
  const C = dark
    ? { y: "#ffdb45", l: "#fff0a8", d: "#d98734" }
    : { y: "#ffd633", l: "#fff0a0", d: "#eda524" };
  const shell = shape([
    [31, -22, 1],
    [21, -35],
    [5, -42],
    [-14, -40],
    [-30, -29],
    [-40, -11],
    [-41, 9, 1],
    [-36, 26],
    [-28, 40, 1],
    [6, 41, 1],
    [3, 25],
    [-4, 8],
    [-5, -5],
    [2, -14],
    [15, -19],
    [31, -22, 1],
  ]);
  return (
    path("M1 35L7 34Q11 43 19.500 42Q27 40 30 30L36 31Q33 46 20 48Q6 50 1 35Z", INK) +
    put("rotate(-24 25 41)", box(20.5, 36.5, 9, 9, 1.5, STEEL.s) + box(23, 39, 4, 4, 0.8, INK)) +
    blob(
      [
        [0, -18, 1],
        [29, -25, 1],
        [41, -14],
        [46, 1],
        [44, 17],
        [37, 29],
        [28, 36, 1],
        [4, 39, 1],
        [-8, 8],
      ],
      "#4a2c4c",
    ) +
    blob(
      [
        [0, -18, 1],
        [29, -25, 1],
        [41, -14],
        [46, 1],
        [45, 10, 1],
        [22, 4],
        [-4, 8, 1],
      ],
      "#7b5a88",
    ) +
    path("M32 -18Q42 -8 42.500 9L36 6.500Q35 -6 26 -15Z", "#d9f3ef") +
    put("translate(4.500 2.500)", path(shell, CREAM)) +
    path(shell, C.y) +
    blob(
      [
        [-41, 9, 1],
        [-36, 26],
        [-28, 40, 1],
        [6, 41, 1],
        [3.5, 29, 1],
        [-14, 29],
        [-30, 21],
      ],
      C.d,
    ) +
    blob(
      [
        [-31, -12],
        [-25, -25],
        [-12, -34],
        [4, -35],
        [-6, -28],
        [-17, -19],
        [-25, -6],
      ],
      C.l,
    )
  );
};
// the orange vest of a motorbike taxi, folded soft under the helmet; it comes out on the right only
const vest = () =>
  trace(
    path("M-34 -9C-36 -2 -30 1 -22 0C0 2 20 -1 42 1S76 1 80 -4L78 -14H-28Z", "#a93c17") +
      path(
        "M8 -50C26 -53 48 -53 64 -50C70 -36 76 -20 80 -8C64 -5 48 -7 30 -5.500S-8 -6 -26 -4C-34 -4 -36 -8 -32 -14C-20 -26 -6 -38 8 -50Z",
        "#f4702c",
      ) +
      path(
        "M8 -50C14 -51 20 -52 26 -52C12 -38 -2 -22 -12 -5C-34 -3 -36 -8 -32 -14C-20 -26 -6 -38 8 -50Z",
        "#ff9250",
      ) +
      path(
        "M26 -52L36 -52.500C37.500 -37 38.500 -21 39 -6L39 1C34 .5 29 .2 25 .2L25 -5.500C25.500 -21 26 -37 26 -52ZM52 -51.500L61 -50.500C66 -36 70 -21 73 -7.500L73.500 .5C69 1.500 64 1.800 59.500 1.500L59 -6C57.500 -21 55 -37 52 -51.500Z",
        "#f9fbe0",
      ) +
      path(
        "M25 -5.500L39 -6V1C34 .5 29 .2 25 .2ZM59 -6L73 -7.500L73.500 .5C69 1.500 64 1.800 59.500 1.500Z",
        "#c9d2a4",
      ),
  );

const gloves = (dark, lite) => {
  const R = "#e0523f",
    D = "#b5343a",
    DD = "#84222c",
    L = "#fb957b",
    F = "#fdeed6",
    FS = "#d9b893";
  const hand = shape([
      [-11, -15, 1],
      [-14, -26],
      [-19, -40],
      [-23, -55],
      [-20, -68],
      [-9, -73],
      [7, -73],
      [18, -69],
      [22, -57],
      [20, -41],
      [15, -27],
      [12, -15, 1],
    ]),
    side = [
      [12, -15, 1],
      [15, -27],
      [20, -41],
      [22, -57],
      [18, -69],
      [7, -73, 1],
      [13, -60],
      [11, -44],
      [6, -28],
      [5, -15, 1],
    ],
    thumb = shape([
      [-4, -15, 1],
      [-17, -17],
      [-28, -26],
      [-32, -39],
      [-28, -49],
      [-20, -51],
      [-14, -44],
      [-10, -34],
      [-3, -25],
    ]);
  // light from above left on both: the left glove has its shade on the right, the right glove too, though it is the mirrored one
  const one = (body, edge, low, tip, cuff, cuffs, more = "") =>
    path(hand, body) +
    blob(side, edge) +
    blob(
      [
        [-22, -49, 1],
        [-17, -54],
        [-10, -46],
        [-6, -33],
        [1, -24, 1],
        [-6, -25],
        [-16, -40],
      ],
      low,
    ) +
    path(thumb, tip) +
    path("M-13 -18H13L16 2H-16Z", cuff) +
    cuffs +
    more;
  return (
    put(
      "translate(24 -6) rotate(6) scale(-.84 .84)",
      one(D, "#d2493f", DD, "#992b34", "#dfc19c", path("M-13 -18H-5L-6 2H-16Z", "#b5936e")),
    ) +
    path(
      "M-8 -12C4 -12 2 2 11 1S22 -6 34 0L31.500 6.500C23 2 19 8.500 11 8S-1 -3 -8 -4Z",
      "#fffdf4",
    ) +
    put(
      "translate(-17 0) rotate(4) scale(.96)",
      one(
        R,
        D,
        D,
        "#ef705a",
        F,
        path("M5 -18H13L16 2H6Z", FS),
        blob(
          [
            [-28, -31],
            [-28, -42],
            [-23, -47],
            [-23, -39],
          ],
          L,
        ) +
          trace(
            (lite
              ? ""
              : path("M-3 -72.500C3 -68 8 -58 8.500 -46C3 -50 -3.500 -62 -3 -72.500Z", "#6a2035")) +
              put(
                "translate(1 -60) rotate(-24)",
                path("M-9 -6Q-15 -6 -15 0T-9 6H9Q15 6 15 0T9 -6Z", "#f6cd98") +
                  path("M-5.500 -6H5.500V6H-5.500Z", "#fff3dd"),
              ),
          ),
      ),
    )
  );
};

const leaf = (x, y, a, k = 1) =>
  put(
    `translate(${x} ${y}) rotate(${a}) scale(${k})`,
    path(
      "M0 0Q-6 -1 -9 -6L-8.800 -7.500Q-11 -9.500 -11.500 -13L-11 -14.500Q-12 -17.500 -11 -20.500L-10 -21.500Q-9.500 -25 -7 -27.500L-5.800 -28Q-4 -32 0 -35V0Z",
      "#b4e27a",
    ) +
      path(
        "M0 0Q6 -1 9 -6L8.800 -7.500Q11 -9.500 11.500 -13L11 -14.500Q12 -17.500 11 -20.500L10 -21.500Q9.500 -25 7 -27.500L5.800 -28Q4 -32 0 -35Z",
        "#5fa63a",
      ) +
      path(
        "M0 -8L-7.500 -14L0 -11ZM0 -16L-7 -22L0 -19ZM0 -8L7.500 -14L0 -11ZM0 -16L7 -22L0 -19Z",
        "#82c04f",
      ),
  );
const mug = (dark) => {
  const C = dark
    ? { b: "#3a8ec4", l: "#8fcdf0", d: "#24608c", in: "#1c4a70" }
    : { b: "#2b7cb0", l: "#6db8e2", d: "#1d5a80", in: "#174763" };
  return (
    path("M24 -54H36Q52 -54 52 -35Q52 -12 24 -9V-19Q41 -21 41 -35Q41 -44 34 -44H24Z", C.b) +
    path("M24 -54H36Q46 -54 50 -45Q45 -50 36 -50H24Z", C.l) +
    path("M24 -9V-13Q46 -15 51.500 -40Q56 -13 24 -9Z", C.d) +
    oval(0, -62, 30, 8, C.l) +
    oval(0, -61.5, 26.5, 6, C.in) +
    oval(0, -60, 24, 4.4, "#cfeab2") +
    trace(leaf(-15, -62, 62, 0.68) + leaf(-16, -63, 14, 0.82)) +
    path("M-30 -62A30 8 0 0 0 30 -62L28 -8Q27 0 18 0H-18Q-27 0 -28 -8Z", C.b) +
    path("M-30 -62Q-28 -57.500 -18 -55.500L-16 0H-18Q-27 0 -28 -8Z", C.l) +
    path("M14 -55Q28 -57 30 -62L28 -8Q27 0 18 0H12Z", C.d) +
    path("M-30 -62A30 8 0 0 0 30 -62L29.800 -58.500A30 8 0 0 1 -29.800 -58.500Z", "#d8effb") +
    trace(leaf(-17, -61, -42, 0.76) + leaf(-16, -61, -158, 0.78))
  );
};

const spine = (x, y, k = 1) =>
  `M${f1(x - 3.4 * k)} ${f1(y - 3 * k)}L${x} ${f1(y + 1.6 * k)}L${f1(x + 3.4 * k)} ${f1(y - 3 * k)}L${x} ${f1(y - 0.6 * k)}Z`;
const cactus = (dark) => {
  const C = dark
    ? { b: "#6fb35c", l: "#a7d77f", d: "#3f7f48" }
    : { b: "#6db05a", l: "#abdb80", d: "#4a8a2e" };
  const petal = [0, 72, 144, 216, 288]
    .map((a) => `<path d="M0 1C-6 -3 -5 -10 0 -11C5 -10 6 -3 0 1Z" transform="rotate(${a})"/>`)
    .join("");
  return (
    trace(oval(0, -36, 27, 6.5, STEEL.l) + oval(0, -35.5, 24, 4.8, "#5b3f4c")) +
    blob(
      [
        [-14, -40, 1],
        [-28, -43],
        [-37, -52],
        [-38, -66],
        [-31, -71],
        [-25, -65],
        [-24, -58],
        [-14, -55, 1],
      ],
      C.l,
    ) +
    blob(
      [
        [-14, -40, 1],
        [-28, -43],
        [-35, -50, 1],
        [-25, -49],
        [-14, -47, 1],
      ],
      C.d,
    ) +
    blob(
      [
        [14, -56, 1],
        [26, -58],
        [34, -66],
        [35, -80],
        [29, -85],
        [23, -80],
        [22, -73],
        [14, -70, 1],
      ],
      C.d,
    ) +
    blob(
      [
        [14, -66, 1],
        [24, -67],
        [28, -74],
        [29, -85, 1],
        [23, -80],
        [22, -73],
        [14, -70, 1],
      ],
      C.b,
    ) +
    blob(
      [
        [-15, -33],
        [-19, -50],
        [-19, -72],
        [-12, -87],
        [0, -92],
        [12, -87],
        [19, -72],
        [19, -50],
        [15, -33],
        [0, -31],
      ],
      C.b,
    ) +
    blob(
      [
        [-9, -32, 1],
        [-15, -33],
        [-19, -50],
        [-19, -72],
        [-12, -87],
        [0, -92, 1],
        [-8, -80],
        [-11, -62],
      ],
      C.l,
    ) +
    blob(
      [
        [10, -32, 1],
        [15, -33],
        [19, -50],
        [19, -72],
        [12, -87],
        [0, -92, 1],
        [8, -80],
        [11, -62],
      ],
      C.d,
    ) +
    blob(
      [
        [-4, -31.5, 1],
        [-4.5, -62],
        [0, -90, 1],
        [1.5, -62],
        [1, -31.5, 1],
      ],
      C.d,
    ) +
    path(
      [
        [-12, -74],
        [-13, -52],
        [5.5, -78],
        [6, -60],
        [5.5, -43],
        [15, -66],
        [15, -47],
        [-32, -60],
        [29, -73],
      ]
        .map(([x, y]) => spine(x, y, 1.1))
        .join(""),
      "#fffbe6",
    ) +
    `<g transform="translate(1 -93)" fill="#ff8fb0">${petal}</g>` +
    oval(1, -93, 3.4, 3.4, "#ffe07a") +
    trace(
      path("M-27 -36A27 6.500 0 0 0 27 -36V-3Q27 3.500 0 3.500T-27 -3Z", STEEL.s) +
        path("M-27 -28A27 6.500 0 0 0 27 -28V-7A27 6.500 0 0 1 -27 -7Z", "#e8664c") +
        path("M-27 -28Q-26 -25 -17 -23V-2Q-26 -4 -27 -7Z", "#ff9a7e") +
        path("M14 -22.500Q26 -24.500 27 -28V-7Q26 -3.500 14 -1.500Z", "#b93f33") +
        path("M-13 -11.500Q-3 -21 9 -12.500L16 -18V-5.500L9 -10.500Q-3 -3 -13 -11.500Z", CREAM) +
        path("M-27 -36A27 6.500 0 0 0 27 -36V-32A27 6.500 0 0 1 -27 -32Z", STEEL.l),
    )
  );
};

const key = (a, bow, l, b) =>
  put(
    `translate(0 21) rotate(${a}) translate(0 15)`,
    path("M-4.500 18H4.500V62L0 67L-4.500 62Z", b) +
      path("M4 38H12V45H8.500V49H13.500V57H4Z", b) +
      path("M-4.500 18H0V67L-4.500 62Z", l) +
      bow,
  );
const keys = (dark) => {
  const B = dark
      ? { l: "#fff0b4", b: "#edc067", s: "#8a6230" }
      : { l: "#ffeea6", b: "#f6c64a", s: "#8a5f22" },
    R = { l: "#e9edf6", s: "#8c9ab8" };
  const tag = put(
    "translate(0 21) rotate(-58) translate(0 15)",
    path("M-5 0H5L13 9V38Q13 42 9 42H-9Q-13 42 -13 38V9Z", "#e5573f") +
      path("M-5 0H0V42H-9Q-13 42 -13 38V9Z", "#ff8e73") +
      box(-8.5, 14, 17, 23, 2, "#fff8ec") +
      oval(0, 6, 2.6, 2.6, "#5a1a22"),
  );
  return (
    trace(tag) +
    key(
      -9,
      path("M-9 -4H9L16 4V16L9 24H-9L-16 16V4Z", B.b) +
        path("M-9 -4H0V24H-9L-16 16V4Z", B.l) +
        box(-6, 2, 12, 5, 2.5, B.s),
      B.l,
      B.b,
    ) +
    key(
      33,
      oval(0, 10, 15, 15, "#b4c0d8") +
        path("M0 -5A15 15 0 0 0 0 25Z", "#ffffff") +
        oval(0, 5, 4.6, 4.6, "#66748f"),
      "#ffffff",
      "#b4c0d8",
    ) +
    path("M0 0A21 21 0 1 0 0 42A21 21 0 1 0 0 0ZM0 6A15 15 0 1 1 0 36A15 15 0 1 1 0 6Z", R.l) +
    path("M0 0A21 21 0 0 1 0 42V36A15 15 0 0 0 0 6Z", R.s)
  );
};

const scale = (dark) => {
  const C = dark
    ? { b: "#2f9a9c", l: "#6fcac2", d: "#1c6a74", m: "#ffdb4f", md: "#e58a3a" }
    : { b: "#1b7a82", l: "#4fb0ac", d: "#125a66", m: "#ffc830", md: "#ee8c34" };
  const ticks = Array.from(
    { length: 7 },
    (_, i) =>
      `<path d="M-1.700 -27H1.700V-19.500H-1.700Z" fill="${INK}" transform="rotate(${f1((i * 360) / 7)})"/>`,
  ).join("");
  // one ripe mango: a fat shoulder with a blush, a bent tip, and the long leaf it was picked with
  const mango =
    path("M-22 -23C-32 -24 -44 -17 -50 -6C-38 -6 -26 -11 -20 -20Z", "#4c8a26") +
    path("M-22 -23C-32 -24 -44 -17 -50 -6C-41 -13 -31 -18 -22 -23Z", "#86c558") +
    blob(
      [
        [-27, -13],
        [-23, -25],
        [-10, -31.5],
        [6, -29],
        [17, -21.5],
        [25, -18],
        [32, -18.5, 1],
        [30, -8],
        [19, 0],
        [3, 3],
        [-13, 2],
        [-24, -4],
      ],
      C.m,
    ) +
    blob(
      [
        [-27, -13],
        [-23, -25],
        [-10, -31.5],
        [4, -29.5, 1],
        [-8, -27],
        [-17, -19],
        [-20, -8],
        [-22, -3.5, 1],
      ],
      "#f08a4a",
    ) +
    blob(
      [
        [32, -18.5, 1],
        [30, -8],
        [19, 0],
        [3, 3],
        [-13, 2],
        [-23, -3.5, 1],
        [-12, -5],
        [5, -6],
        [21, -12],
      ],
      C.md,
    ) +
    blob(
      [
        [-12, -19],
        [-6, -25],
        [4, -25],
        [-3, -20],
      ],
      "#fff3b0",
    );
  return (
    path("M-26 -12H26L33 0H-33Z", C.d) +
    path("M-26 -12H-8L-10 0H-33Z", C.b) +
    path("M-19 -84H19L26 -12H-26Z", C.b) +
    path("M-19 -84H-9L-13 -12H-26Z", C.l) +
    path("M11 -84H19L26 -12H16Z", C.d) +
    path("M-12 -92H12L19 -82H-19Z", C.d) +
    trace(put("translate(4 -102) scale(.94)", mango)) +
    path("M-47 -99H47Q42 -87 25 -87H-25Q-42 -87 -47 -99Z", STEEL.s) +
    path("M-47 -99H6V-87H-25Q-42 -87 -47 -99Z", STEEL.b) +
    path("M-48 -101H48V-96.500H-48Z", STEEL.l) +
    put(
      "translate(0 -45)",
      oval(0, 0, 34, 34, STEEL.s) +
        path("M0 -34A34 34 0 0 0 0 34Z", STEEL.l) +
        oval(0, 0, 29, 29, "#fffaf0") +
        ticks +
        put("rotate(17)", path("M-4 10L-2.200 -18L0 -26L2.200 -18L4 10Z", "#d8452f")) +
        oval(0, 0, 5, 5, INK),
    )
  );
};

const stool = (dark) => {
  const A = dark
    ? { b: "#3d93cc", l: "#8ccdf0", d: "#225f8e", h: "#173f60" }
    : { b: "#2b7cb5", l: "#74c0ea", d: "#1c5880", h: "#143f5c" };
  const noodles = put(
    "translate(-2 -113) scale(1.32)",
    path("M6 -4L21 -38L24.800 -36.500L12 -2ZM8 -3L40 -27L42.400 -23.800L14 0Z", "#ffdf9a") +
      oval(0, 0, 27, 7, "#ffffff") +
      oval(0, 0.5, 24, 5.4, "#d9783f") +
      blob(
        [
          [-20, 1],
          [-16, -5],
          [-6, -8.5],
          [6, -7.5],
          [15, -4],
          [19, 1],
          [8, 4.5],
          [-8, 4.5],
        ],
        "#ffe6a0",
      ) +
      path("M-15 0Q-6 -8 6 -5L5 -3Q-5 -5 -12 2ZM-4 3Q4 -4 14 -2L13 0Q5 -1 0 4Z", "#d9ae66") +
      path("M-9 -7L-3 -9L-4 -5ZM4 -6L10 -7L8 -3Z", "#5fa63a") +
      path("M-27 0A27 7 0 0 0 27 0C26 14 16 22 11 24H-11C-16 22 -26 14 -27 0Z", "#f4f0fa") +
      path("M-27 0Q-25 4 -17 5.500C-16 14 -11 21 -7 24H-11C-16 22 -26 14 -27 0Z", "#ffffff") +
      path("M13 6Q25 4 27 0C26 14 16 22 11 24H4C11 20 14 12 13 6Z", "#b7bfd6") +
      path("M-26 6Q-20 11 0 11.500T26 6L24.500 10.500Q18 15.500 0 16T-24.500 10.500Z", "#e8664c"),
  );
  return (
    path("M-22 -58H-13L-19 -14H-29Z", A.h) +
    path("M22 -58H13L19 -14H29Z", A.h) +
    path("M-22 -35H22V-29.500H-22Z", A.h) +
    path("M-36 -58H-24L-38 0H-51Z", A.b) +
    path("M-36 -58H-30L-45 0H-51Z", A.l) +
    path("M36 -58H24L38 0H51Z", A.b) +
    path("M36 -58H31L45.500 0H51Z", A.d) +
    path("M-41 -25H41L43 -16H-43Z", A.b) +
    path("M-42.500 -18.500H42.500L43 -16H-43Z", A.d) +
    put(
      "translate(0 -56)",
      path("M-40 0L-37 -14H37L40 0Z", A.b) +
        path("M-40 0L-37 -14H-26L-28 0Z", A.l) +
        path("M40 0L37 -14H26L28 0Z", A.d),
    ) +
    path(
      "M-31 -90Q-30 -93 -27 -93H27Q30 -93 31 -90L38.500 -73Q39.500 -68.500 35 -68.500H-35Q-39.500 -68.500 -38.500 -73Z",
      A.l,
    ) +
    oval(4, -80, 22, 4.6, A.b) +
    trace(noodles)
  );
};

// ---- the round pictures: wall, its softer light, its brightest light; then where the lamp stands and how far its cone turns
const WALL = {
  ploy: {
    light: ["#705499", "#8570b4", "#a897d4"],
    dark: ["#3a2c63", "#4f4080", "#7363a6"],
    lamp: [-22, -22],
  },
  cook: {
    light: ["#8b2b4b", "#b84d6b", "#e08c9c"],
    dark: ["#5f2340", "#7d3553", "#a8566f"],
    lamp: [-8, -8],
  },
  driver: {
    light: ["#8f560d", "#b5781b", "#dfa63c"],
    dark: ["#4a2c10", "#714a19", "#a5782d"],
    lamp: [-4, 32],
  },
  golf: {
    light: ["#9ac65e", "#b2d77c", "#d2eda4"],
    dark: ["#1c3c1f", "#4b7f3c", "#93c261"],
    lamp: [13, -12],
  },
  mint: {
    light: ["#7f67b0", "#b3a0dc", "#ddd2f3"],
    dark: ["#2b2145", "#40325e", "#5d4b80"],
    lamp: [30, 16],
  },
  beam: {
    light: ["#5a3f74", "#775a93", "#a78bc0"],
    dark: ["#33204a", "#4c3463", "#72568c"],
    lamp: [-34, -38],
  },
  landlady: {
    light: ["#7d6037", "#a07f4b", "#c6a268"],
    dark: ["#40301b", "#584326", "#77603a"],
    lamp: [-24, 20],
  },
  seller: {
    light: ["#cf6420", "#e27f37", "#f4ab69"],
    dark: ["#5e2c12", "#834317", "#b56a35"],
    lamp: [22, 10],
  },
  guest: {
    light: ["#b9566d", "#d27d8c", "#eaa8ad"],
    dark: ["#4b2029", "#683439", "#8c4f50"],
    lamp: [-10, 4],
  },
};
const ground = ([a, b, c], [x, lean]) =>
  path("M0 0H100V100H0Z", a) +
  put(
    `translate(${x}) rotate(${lean} 54 0)`,
    path("M40 -20H68Q76 42 112 140H-4Q32 42 40 -20Z", b) +
      path("M46 -20H62Q68 42 92 140H16Q40 42 46 -20Z", c),
  );

// box: as wide as twice the longer side of the foot or joint, so that [0, 0] always lies in its middle
const THINGS = {
  ploy: {
    box: [64, 138],
    from: "foot",
    make: (d) => put("translate(0 -2.500)", cup(d)),
    at: "translate(44 131) rotate(6) scale(1.16)",
  },
  cook: {
    box: [128, 153],
    from: "foot",
    make: umbrella,
    at: "translate(28 138) rotate(9) scale(.9)",
  },
  driver: {
    box: [162, 110],
    from: "foot",
    make: (d) => put("translate(0 -4)", vest() + put("translate(-15 -61) rotate(5)", helmet(d))),
    at: "translate(53 104) scale(.8)",
  },
  golf: {
    box: [108, 82],
    from: "foot",
    make: (d, l) => put("translate(-4 -9)", gloves(d, l)),
    at: "translate(52 98)",
    floor: [["M14 88H100V100H8Z", ["#7fb04a", "#1c3c1f"]]],
  },
  mint: {
    box: [106, 94],
    from: "foot",
    make: mug,
    at: "translate(41 103) rotate(5) scale(1.12)",
  },
  beam: {
    box: [78, 108],
    from: "foot",
    make: (d) => put("translate(0 -3.500)", cactus(d)),
    at: "translate(49 109) rotate(5) scale(.98)",
  },
  landlady: { box: [118, 104], from: "joint", make: keys, at: "translate(47 -3) scale(1.06)" },
  seller: { box: [96, 132], from: "foot", make: scale, at: "translate(47 123) scale(.9)" },
  guest: {
    box: [114, 163],
    from: "foot",
    make: stool,
    at: "translate(48 122) rotate(4) scale(.84)",
  },
};
export default {
  names: Object.keys(THINGS),
  draw: ({ name, theme, width }) =>
    `<svg viewBox="0 0 100 100" aria-hidden="true">${ground(WALL[name][theme], WALL[name].lamp)}${(THINGS[name].floor ?? []).map(([d, [l, k]]) => path(d, theme === "dark" ? k : l)).join("")}${put(THINGS[name].at, THINGS[name].make(theme === "dark", width < 50))}</svg>`,
  things: Object.fromEntries(
    Object.entries(THINGS).map(([name, { box: box2, from, make }]) => [
      name,
      {
        box: box2,
        from,
        draw: ({ theme = "light", lite = false } = {}) => `<g>${make(theme === "dark", lite)}</g>`,
      },
    ]),
  ),
};
