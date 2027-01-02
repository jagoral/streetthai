// Nine people, and nobody is seen: each one's thing, and for one of them his door too, sits for its portrait in the cone of an evening lamp.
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

const at2 = (v, d = 0) => `${f1(3 - 0.2 * v + d)} ${f1(v)}`;
const ice = (x, y, t) =>
  put(
    `translate(${x} ${y}) rotate(${t})`,
    box(-4.8, -4.2, 9.6, 8.4, 2, "#d9e1f8") + box(-4.8, -4.2, 7, 6, 2, "#ffffff"),
  );
const straw = (A, B) =>
  `<path d="M${at2(A)}L${at2(B)}" stroke="#f5d3bb" stroke-width="4.6"/><path d="M${at2(A, 1)}L${at2(B, 1)}" stroke="#e8664c" stroke-width="2.6"/>`;
// ---- the nine things. Light comes from above left. [0, 0] is the middle of the foot, or the point a thing hangs on

// Ploy's iced coffee, with the shapes of her pictures (cup and vessel in ploy.js): a flat lid, ice below it, coffee, milk
const cup = (dark) => {
  const C = dark
    ? {
        clear: 0.34,
        edge: "#cfc4ee",
        lid: "#f6f2ff",
        lidM: "#d8cff2",
        lidD: "#9a8ccb",
        milk: "#fbe9cf",
        c2: "#dd9d6c",
        c3: "#b76c47",
        top: "#cf8a5e",
      }
    : {
        clear: 0.58,
        edge: "#f4f0ff",
        lid: "#ffffff",
        lidM: "#e3dcf5",
        lidD: "#b9aede",
        milk: "#fff4e2",
        c2: "#e0a070",
        c3: "#b86f49",
        top: "#cf8a5e",
      };
  const R = 18,
    r = 12,
    h = 50,
    k = 0.29,
    lv = 0.28,
    q = (t) => R + (r - R) * t,
    sl = ((R - r) * k) / h,
    a = Math.sqrt(1 - sl * sl),
    X = (t, d = 0) => (q(t) - d) * a,
    Y = (t, d = 0) => h * t + k * (q(t) - d) * sl;
  const wall = (t, u, d, fill, more = "") =>
    `<path d="M${f1(-X(t, d))} ${f1(Y(t, d))}L${f1(-X(u, d))} ${f1(Y(u, d))}A${f1(q(u) - d)} ${f1((q(u) - d) * k)} 0 0 0 ${f1(X(u, d))} ${f1(Y(u, d))}L${f1(X(t, d))} ${f1(Y(t, d))}Z" fill="${fill}"${more}/>`;
  const wave = (u, w, fill) => {
    const d = k * q(u);
    return path(
      `M${f1(-X(lv, 1.3))} ${f1(Y(lv))}L${f1(-X(u, 1.3))} ${f1(Y(u))}Q${f1(-X(u) * 0.55)} ${f1(Y(u) + d * 0.8 + w)} 0 ${f1(Y(u) + d * 0.8)}T${f1(X(u, 1.3))} ${f1(Y(u))}L${f1(X(lv, 1.3))} ${f1(Y(lv))}Z`,
      fill,
    );
  };
  return put(
    "translate(0 -53)",
    wall(0, 1, 0, "#ffffff", ` opacity="${C.clear}"`) +
      straw(0, 16) +
      wall(lv, 0.97, 1.3, C.milk) +
      wave(0.76, 3, C.c2) +
      wave(0.56, -3, C.c3) +
      oval(0, h * lv, f1(q(lv) - 1.3), f1((q(lv) - 1.3) * k), C.top) +
      `<path d="M${at2(16)}L${at2(46)}" stroke="#e8664c" stroke-width="3.4" opacity=".22"/>` +
      ice(-8, 13.4, -14) +
      ice(9, 13, 10) +
      ice(0.5, 15.6, -4) +
      `<path d="M-13.900 8L-10.800 47L-8.600 48L-10.800 9.500Z" fill="#ffffff" opacity=".6"/><path d="M${f1(-X(0))} 1L${f1(-X(1))} ${f1(Y(1))}A${r} ${f1(r * k)} 0 0 0 ${f1(X(1))} ${f1(Y(1))}L${f1(X(0))} 1" fill="none" stroke="${C.edge}" stroke-width="1.3"/>` +
      oval(0, 1.5, 19.2, 5.6, C.lidD) +
      oval(0, 0, 19.2, 5.6, C.lid) +
      oval(0, 0, 16.4, 4.7, C.lidM) +
      oval(3.1, -0.6, 2.9, 1.1, C.lidD) +
      straw(-25, -0.6),
  );
};

// the tube lamp of the stall, on its two wires. [0, 0] is the middle of the tube
const tube = (dark) =>
  `<path d="M-13 -2V-24M13 -2V-24" stroke="${dark ? "#c9b6c4" : "#3c4a66"}" stroke-width="2.2"/>` +
  path("M-20 3H20L34 40H-34Z", dark ? "#c98a86" : "#f0aeb0") +
  path("M-23 -3.500H23V3.500H-23Z", "#8fa0b8") +
  path("M-19 -3.500H19V3.500H-19Z", "#fffef4");
// the square of the cook's striped towel that mends the umbrella, as in the pictures of the stall
const patch = (lite) => {
  const q = [
      [6.5, 16],
      [18.5, 15],
      [22.5, 28],
      [8, 29.5],
    ],
    on = (t, u) =>
      [0, 1]
        .map((i) =>
          f1((q[0][i] * (1 - t) + q[1][i] * t) * (1 - u) + (q[3][i] * (1 - t) + q[2][i] * t) * u),
        )
        .join(" "),
    d = `M${q.map((p) => p.join(" ")).join("L")}Z`;
  return trace(
    path(d, "#f57f9d") +
      [0.2, 0.6]
        .map((t) =>
          path(`M${on(t, 0)}L${on(t + 0.2, 0)}L${on(t + 0.2, 1)}L${on(t, 1)}Z`, "#ffe1e5"),
        )
        .join("") +
      `<path d="${d}" fill="none" stroke="#b83d63" stroke-width="1.7" stroke-dasharray="${lite ? "4 2.4" : "3.400 2"}"/>`,
  );
};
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
      [C.ws, C.wd],
      [C.g, C.gd],
      [C.w, C.wd],
      [C.gl, C.gd],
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
      path("M-4 24H4V150H-4Z", dark ? "#566a88" : "#5d7390") +
      path("M-4 24H0V150H-4Z", "#8fa4b8") +
      trace(put("translate(33 69) rotate(-6)", tube(dark))) +
      panels +
      facet(48, C.gs, 0.74) +
      patch(lite) +
      path("M-5 1Q0 -6 5 1Q0 3.500 -5 1Z", C.wd),
  );
};
// his helmet, with the shapes of ride.js. It looks to the left and stands on y = 16
const helmet = (dark) => {
  const C = dark
    ? { y: "#ffdb52", l: "#ffee9f", d: "#cb9a45", k: "#14213c", k1: "#33507a", k2: "#0c162b" }
    : { y: "#ffd84a", l: "#fff0a6", d: "#efb832", k: "#2b3a5c", k1: "#4d6188", k2: "#1e2947" };
  return (
    path("M-15 0C-17 6 -15 11 -12 14L1 14.500C-3 9 -3 4 -2 0C-7 -5 -12 -4 -15 0Z", C.k2) +
    path("M-15.500 -1C-18 6 -17 12 -13 15L-10.500 13.500C-13 9 -13.500 4 -12.500 -1Z", C.d) +
    path("M-5.300 0C-6.500 5.500 -5.500 11 -2.200 14.500L2 14C-1.500 9 -2 5 -1.500 1Z", C.k1) +
    path(
      "M-16 0C-17 -11 -8 -18 3 -18C14 -18 19 -9 19 1C19 7 18 11 16 14C11 16.500 5 16.500 0 15C-3 10 -3.500 5 -2 1C-7 -4.500 -12 -4 -16 0Z",
      C.y,
    ) +
    path(
      "M19 1C19 7 18 11 16 14C11 16.500 5 16.500 0 15L-1.500 11.500C6 13 12 9 14 -1C14.800 -6 14 -11 12 -14.500C17 -11 19 -5 19 1Z",
      C.d,
    ) +
    path(
      "M-12.500 -6.500C-11 -12 -5 -15.500 1.500 -15.500C-3 -13 -6 -10 -7 -5.800C-9 -6.800 -11 -7 -12.500 -6.500Z",
      C.l,
    ) +
    `<path d="M-16 .6C-12 -4 -7 -4.500 -2 1C-3.500 5 -3 10 0 15C5 16.500 11 16.500 16 14" fill="none" stroke="${C.k}" stroke-width="1.8"/><path d="M1 15C2 18.500 1 20.500 -1.500 21.500" fill="none" stroke="${C.k}" stroke-width="2"/>` +
    put("rotate(24 -2 22)", box(-5, 19.5, 4.5, 4, 0.6, STEEL.b))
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

const n2 = (v) => v.map(Math.round).join(" ").replace(/ -/g, "-");
// whole numbers are fine enough here. P goes forth, Q back; without Q the line closes smoothly
const run = (P, closed) => {
  const m = P.length,
    p = (i) => (closed ? P[(i + m) % m] : P[Math.max(0, Math.min(m - 1, i))]);
  let d = "";
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const z = p(i - 1),
      b = p(i),
      c = p(i + 1),
      e = p(i + 2);
    d +=
      (i ? "S" : `C${n2([b[0] + (c[0] - z[0]) / 6, b[1] + (c[1] - z[1]) / 6])} `) +
      n2([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, ...c]);
  }
  return d;
};
const area = (fill, P, Q) =>
  path(`M${n2(P[0])}${run(P, !Q)}${Q ? `L${n2(Q[0])}${run(Q)}` : ""}Z`, fill);
// Golf's gloves, with the shapes of his window sill (home.js): one stands on its cuff, one lies with its open laces towards us
const gloves = (dark, lite) => {
  const B = "#e0523f",
    LI = "#f67c62",
    D = dark ? "#b03639" : "#bd3d3b",
    U = "#85263a",
    W = "#fff8e4",
    w = lite ? 4 : 3.2,
    line = (d) => `<path d="${d}" fill="none" stroke="${W}" stroke-width="${w}"/>`;
  const lying =
    area(B, [
      [16, -9],
      [44, -22],
      [74, -42],
      [90, -46],
      [104, -38],
      [112, -20],
      [113, 2],
      [106, 20],
      [92, 30],
      [76, 32],
      [38, 21],
      [16, 9],
    ]) +
    area(
      D,
      [
        [28, 15],
        [56, 28],
        [76, 32],
        [92, 30],
        [106, 20],
        [113, 2],
        [104, -38],
      ],
      [
        [104, -38],
        [101, 6],
        [91, 18],
        [72, 21],
        [28, 15],
      ],
    ) +
    area(
      U,
      [
        [32, -4],
        [67, -10],
        [82, -32],
        [76, -42],
      ],
      [
        [72, -34],
        [70, -20],
        [32, -4],
      ],
    ) +
    area(B, [
      [21, -12],
      [40, -32],
      [56, -38],
      [71, -37],
      [78, -29],
      [73, -20],
      [48, -9],
    ]) +
    area(
      LI,
      [
        [29, -21],
        [41, -30],
        [70, -35],
      ],
      [
        [56, -28],
        [29, -21],
      ],
    ) +
    path("M0-17L25-15V15L0 17Z", B) +
    oval(1, 0, 10, 18, W) +
    oval(0, 0, 7, 15, U) +
    path("M4-3Q30-3 60 4Q30 11 4 9Z", U) +
    line("M19-8L34 12L50-3M19 12L34-8L50 10");
  const standing =
    area(B, [
      [-9, -15],
      [-19, -40],
      [-30, -78],
      [-31, -95],
      [-22, -108],
      [-4, -113],
      [14, -111],
      [29, -98],
      [33, -75],
      [22, -36],
      [9, -15],
    ]) +
    area(
      D,
      [
        [15, -20],
        [29, -54],
        [33, -75],
        [29, -98],
        [14, -111],
      ],
      [
        [14, -111],
        [22, -93],
        [18, -54],
        [9, -22],
      ],
    ) +
    area(
      LI,
      [
        [-27, -90],
        [-20, -104],
        [6, -108],
      ],
      [
        [-7, -99],
        [-27, -90],
      ],
    ) +
    area(
      U,
      [
        [-8, -33],
        [-2, -42],
        [-13, -65],
        [-33, -77],
      ],
      [
        [-30, -72],
        [-8, -33],
      ],
    ) +
    trace(
      path("M3-91C8-88 14-78 16-67C11-71 4-82 3-91Z", U) +
        put(
          `translate(5-81) rotate(-18) scale(${lite ? 1.3 : 1.15})`,
          box(-17, -6.5, 34, 13, 6.5, "#fbdcb8") + box(-6, -6.5, 12, 13, 0, "#e0a984"),
        ),
    ) +
    area(B, [
      [-13, -24],
      [-38, -39],
      [-46, -60],
      [-39, -76],
      [-18, -63],
      [-5, -36],
    ]) +
    area(
      D,
      [
        [-13, -24],
        [-38, -39],
        [-45, -54],
      ],
      [
        [-34, -45],
        [-9, -34],
      ],
    ) +
    path("M-23 0Q0 4 24 0L18-26H-18Z", B) +
    path("M24 0L18-26Q17-12 9 1Z", D) +
    path("M-23-8Q0-4 23-8L24 1Q0 5-24 1Z", W) +
    path("M-15 2L-5 3L-7-25H-12Z", U) +
    line(lite ? "M-20-11L-2-23M-2-11L-19-23" : "M-20-10L-3-17L-18-24M-2-10L-19-17L-4-24");
  return (
    put("translate(38-4) skewX(-9)", standing) +
    put("translate(75-20) rotate(-8) scale(.78 1)", lying) +
    line("M21-14C10-14 7-3 9 5S13 17 7 22M88-26C78-21 82-7 78 3S84 17 78 22")
  );
};

const leaf2 = (x, y, a, k = 1) =>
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
    trace(leaf2(-15, -62, 62, 0.68) + leaf2(-16, -63, 14, 0.82)) +
    path("M-30 -62A30 8 0 0 0 30 -62L28 -8Q27 0 18 0H-18Q-27 0 -28 -8Z", C.b) +
    path("M-30 -62Q-28 -57.500 -18 -55.500L-16 0H-18Q-27 0 -28 -8Z", C.l) +
    path("M14 -55Q28 -57 30 -62L28 -8Q27 0 18 0H12Z", C.d) +
    path("M-30 -62A30 8 0 0 0 30 -62L29.800 -58.500A30 8 0 0 1 -29.800 -58.500Z", "#d8effb") +
    trace(leaf2(-17, -61, -42, 0.76) + leaf2(-16, -61, -158, 0.78))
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

const key = (a, c, bow, eye) =>
  put(
    `translate(0 24) rotate(${a}) translate(0 17)`,
    path("M-5.500 18H5.500V68L0 74L-5.500 68Z", c.b) +
      path("M5 41H16V49.500H11V55H17.500V65H5Z", c.b) +
      path("M-5.500 18H-.5V73.500L-5.500 68Z", c.l) +
      bow +
      eye,
  );
// two keys that lie apart on their ring, so that one can count them. Behind them the tag of a room
const keys = (dark) => {
  const S = { l: "#ffffff", b: "#b9c5dc", s: "#5d6b8c" },
    B = dark
      ? { l: "#fff0b4", b: "#edc067", s: "#8a6230" }
      : { l: "#ffeda0", b: "#f5c244", s: "#8a5f22" },
    R = { l: "#e3e9f4", s: "#8795b4" };
  const steel = key(
      35,
      S,
      oval(0, 10, 16, 16, S.b) + path("M0 -6A16 16 0 0 0 0 26Z", S.l),
      oval(0, 3.5, 5, 5, S.s),
    ),
    brass = key(
      -35,
      B,
      path("M-9 -6H9L16 2V18L9 26H-9L-16 18V2Z", B.b) + path("M-9 -6H0V26H-9L-16 18V2Z", B.l),
      box(-6.5, 0.5, 13, 6, 3, B.s),
    );
  const tag =
    path("M-1.200 42H1.200V70H-1.200Z", "#fff3d6") +
    put(
      "translate(0 66) scale(.86)",
      path("M-5 0H5L12 8V34Q12 38 8 38H-8Q-12 38 -12 34V8Z", "#c9452f") +
        path("M-5 0H1V38H-8Q-12 38 -12 34V8Z", "#f0775c") +
        box(-7.5, 13, 15, 19, 2, "#fff8ec") +
        oval(0, 6, 2.8, 2.8, "#5a1a22"),
    );
  return (
    steel +
    brass +
    trace(tag) +
    path("M0 0A24 24 0 1 0 0 48A24 24 0 1 0 0 0ZM0 7A17 17 0 1 1 0 41A17 17 0 1 1 0 7Z", R.l) +
    path("M0 0A24 24 0 0 1 0 48V41A17 17 0 0 0 0 7Z", R.s)
  );
};

// one pineapple from the back of the pickup (pine in trips.js), on its side with its crown to the left
const leaf3 = (x, y, a, l, w, fill) =>
  put(
    `translate(${x} ${y}) rotate(${a})`,
    path(
      `M${-w} 0Q${f1(-w * 1.1)} ${f1(-l * 0.6)} ${f1(w * 0.5)} ${-l}Q${f1(w * 1.1)} ${f1(-l * 0.5)} ${w} 0Z`,
      fill,
    ),
  );
const scale = (dark) => {
  const C = dark
    ? { b: "#2f9a9c", l: "#6fcac2", d: "#1c6a74", m: "#ffdb4f", md: "#e58a3a" }
    : { b: "#125a66", l: "#1b7a82", d: "#0c4351", m: "#ffc830", md: "#ee8c34" };
  const ticks = Array.from(
    { length: 7 },
    (_, i) =>
      `<path d="M-1.700 -27H1.700V-19.500H-1.700Z" fill="${INK}" transform="rotate(${f1((i * 360) / 7)})"/>`,
  ).join("");
  const P = dark
    ? {
        b: "#f3d75c",
        l: "#fff3a6",
        d: "#c67d3c",
        n: "#9a4f2d",
        g: "#4a9a90",
        g1: "#2f7c79",
        g2: "#9fca63",
      }
    : {
        b: "#f6b440",
        l: "#ffd569",
        d: "#d3822e",
        n: "#a85f22",
        g: "#3f9588",
        g1: "#2c7670",
        g2: "#8fbf58",
      };
  const pine =
    [
      [-150, 21],
      [-122, 27],
      [-90, 30],
      [-60, 27],
      [-32, 21],
    ]
      .map(([a, l], i) => leaf3(-24, -14, a, l, 4.6, i % 2 ? P.g : P.g1))
      .join("") +
    [
      [-136, 17],
      [-104, 21],
      [-72, 21],
      [-45, 17],
    ]
      .map(([a, l]) => leaf3(-23, -14, a, l, 3.6, P.g2))
      .join("") +
    blob(
      [
        [-27, -14],
        [-22, -26],
        [-6, -31.5],
        [12, -31],
        [25, -25],
        [29, -14],
        [25, -3.5],
        [12, 2],
        [-6, 2.5],
        [-22, -3],
      ],
      P.b,
    ) +
    blob(
      [
        [-27, -14, 1],
        [-22, -26],
        [-6, -31.5],
        [12, -31],
        [25, -25, 1],
        [10, -24],
        [-10, -22],
      ],
      P.l,
    ) +
    blob(
      [
        [29, -14, 1],
        [25, -3.5],
        [12, 2],
        [-6, 2.5],
        [-22, -3, 1],
        [-4, -4],
        [14, -6],
      ],
      P.d,
    ) +
    `<path d="M-20 -23.500L-1 .5M-9 -29L14 -.5M4 -30L24 -6M15 -29L27 -15M-22 -6L-3 -29.500M-10 .5L13 -29.500M4 .5L24 -24M17 -1.500L27.500 -13" fill="none" stroke="${P.n}" stroke-width="1.700"/>`;
  return (
    path("M-26 -12H26L33 0H-33Z", C.d) +
    path("M-26 -12H-8L-10 0H-33Z", C.b) +
    path("M-19 -84H19L26 -12H-26Z", C.b) +
    path("M-19 -84H-9L-13 -12H-26Z", C.l) +
    path("M11 -84H19L26 -12H16Z", C.d) +
    path("M-12 -92H12L19 -82H-19Z", C.d) +
    trace(put("translate(8 -102.500) scale(1.06)", pine)) +
    path("M-47 -99H47Q42 -87 25 -87H-25Q-42 -87 -47 -99Z", STEEL.s) +
    path("M-47 -99H6V-87H-25Q-42 -87 -47 -99Z", STEEL.b) +
    path("M-48 -101H48V-96.500H-48Z", STEEL.l) +
    put(
      "translate(0 -45)",
      oval(0, 0, 34, 34, STEEL.s) +
        path("M0 -34A34 34 0 0 0 0 34Z", STEEL.l) +
        oval(0, 0, 29, 29, "#fffaf0") +
        ticks +
        put("rotate(74)", path("M-4 10L-2.200 -18L0 -26L2.200 -18L4 10Z", "#d8452f")) +
        oval(0, 0, 5, 5, INK),
    )
  );
};

const stool = (dark) => {
  const A = dark
    ? { b: "#3d93cc", l: "#8ccdf0", d: "#225f8e", h: "#173f60" }
    : { b: "#2b7cb5", l: "#74c0ea", d: "#1c5880", h: "#143f5c" };
  // the pink bowl of the stall; the chopsticks lie across its rim
  const noodles = put(
    "translate(-2 -113) scale(1.32)",
    oval(0, 0, 27, 7, "#ffdde2") +
      oval(0, 0.5, 24, 5.4, "#ee8c4b") +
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
      path("M-13 -6L-7 -9L-7 -5ZM9 -7L15 -5.500L11 -3Z", "#5fa63a") +
      path("M-27 0A27 7 0 0 0 27 0C26 14 16 22 11 24H-11C-16 22 -26 14 -27 0Z", "#f7a3b6") +
      path("M-27 0Q-25 4 -17 5.500C-16 14 -11 21 -7 24H-11C-16 22 -26 14 -27 0Z", "#fbc6cf") +
      path("M13 6Q25 4 27 0C26 14 16 22 11 24H4C11 20 14 12 13 6Z", "#d9748f") +
      path(
        "M10.500 5.300L39 -12.400L40 -10.700L11.500 7ZM17.500 4.500L42.500 -9.400L43.400 -7.700L18.400 6.100Z",
        "#b5604a",
      ) +
      path(
        "M10.500 4.300L39 -13.300L39.900 -11.800L11.400 5.900ZM17.500 3.500L42.500 -10.300L43.300 -8.800L18.300 5Z",
        "#ffe3a0",
      ),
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

// Golf's own door, in the green of his place, with the door of home.js. Somebody is at home: the lace of something lies under it, on the floor
const door = (dark, lite) => {
  const C = dark
    ? {
        frame: "#a9c8a0",
        frameD: "#7fa57d",
        door: "#14344f",
        lit: "#1e4766",
        panel: "#2b5a7a",
        edge: "#0d2539",
        rim: "#bd8f40",
        knob: "#e9c874",
        shine: "#fbe9b0",
        lace: "#f3e6c4",
      }
    : {
        frame: "#f6fbee",
        frameD: "#dcebcf",
        door: "#2d607e",
        lit: "#3a7492",
        panel: "#4f8ba7",
        edge: "#21495f",
        rim: "#dca343",
        knob: "#ffd76a",
        shine: "#fff3c4",
        lace: "#fbf1d6",
      };
  const k = lite ? 1.25 : 1;
  return (
    path("M-29 0V-72Q-29 -76 -25 -76H25Q29 -76 29 -72V0Z", C.frame) +
    path("M24 -76H25Q29 -76 29 -72V0H24Z", C.frameD) +
    path("M-23 0V-70H23V0Z", C.door) +
    path("M-23 0V-70H-1L-13 0Z", C.lit) +
    box(-16, -63, 32, 22, 2, C.edge) +
    box(-15, -62, 32, 22, 2, C.panel) +
    box(-16, -25, 32, 18, 2, C.edge) +
    box(-15, -24, 32, 18, 2, C.panel) +
    path("M-23 -3H23V0H-23Z", C.edge) +
    oval(-15.5, -33, f1(4.6 * k), f1(4.6 * k), C.rim) +
    oval(-16, -33.5, f1(3.8 * k), f1(3.8 * k), C.knob) +
    oval(-17.2, -34.8, 1.4, 1, C.shine) +
    (lite
      ? ""
      : `<path d="M-5 -1C-3.500 4.500 2 2 7 3.500C12 5 12.500 9 19 7.500" fill="none" stroke="${C.lace}" stroke-width="1.500"/>`)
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
    light: ["#8f560d", "#ad721b", "#cf9434"],
    dark: ["#4a2c10", "#664216", "#8b6325"],
    lamp: [26, -16],
  },
  golf: {
    light: ["#9ac65e", "#b2d77c", "#d2eda4"],
    dark: ["#1c3c1f", "#4b7f3c", "#93c261"],
    lamp: [13, -12],
  },
  "golf-door": {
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
    light: ["#a5673c", "#bb7f4f", "#d39f70"],
    dark: ["#5d3423", "#794b33", "#99674a"],
    lamp: [-2, 0],
  },
  seller: {
    light: ["#b9501c", "#cb6429", "#dd8147"],
    dark: ["#5e2c12", "#834317", "#b56a35"],
    lamp: [22, 10],
  },
  guest: {
    light: ["#7f2b49", "#983c5b", "#b2536f"],
    dark: ["#471c30", "#5c2941", "#743a52"],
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
    at: "translate(46.500 97.500) rotate(6) scale(1.42)",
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
    make: (d) =>
      put(
        "translate(0 -4)",
        put("translate(-22 2) scale(1.12)", vest()) +
          put("translate(2 -62) rotate(9) scale(2.3 2.5)", helmet(d)),
      ),
    at: "translate(53 104) scale(.8)",
  },
  golf: {
    box: [110, 82],
    from: "foot",
    make: (d, l) => put("translate(-50 -8) scale(.62)", gloves(d, l)),
    at: "translate(50 87) scale(.93)",
    floor: [["M0 78H100V100H0Z", ["#7fb04a", "#2b5527"]]],
  },
  "golf-door": {
    box: [58, 76],
    from: "foot",
    make: door,
    at: "translate(50 85) scale(.94)",
    floor: [["M0 85H100V100H0Z", ["#7fb04a", "#2b5527"]]],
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
  landlady: { box: [140, 114], from: "joint", make: keys, at: "translate(50 5) scale(.8)" },
  seller: { box: [110, 136], from: "foot", make: scale, at: "translate(50 121) scale(.81)" },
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
