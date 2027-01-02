// The cook's stall: stall, dinner, closed, rain. One street, one shutter, one umbrella; each scene has its own camera, see kit().
// x runs along the shutter, y up, z from the street (-) to the shutter (0), all in metres.
// Small things are drawn in centimetres around the point they stand on, and go() puts them into the picture.
// The quiet story: the umbrella is mended with a square of the striped towel, and the towel lacks that square in all four.

import { salt } from "./salt.js";

const f1 = (v) => +v.toFixed(1),
  s2 = (q) => `${f1(q[0])} ${f1(q[1])}`;
const norm = (v) => {
    const l = Math.hypot(...v);
    return v.map((c) => c / l);
  },
  cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
const between = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
const COL = {
  light: {
    wall: "#fbb7a8",
    wall2: "#ef9a9c",
    rib: "#ef9f9b",
    post: "#fde6cf",
    post2: "#e5bfae",
    next: "#b9dbdc",
    walk: "#fae0c0",
    joint: "#eecaa6",
    shade: "#a3286a",
    g: "#25a287",
    g2: "#1b8a78",
    g3: "#4dbd9d",
    w: "#fff6e6",
    w2: "#e9dcd0",
    w3: "#fffdf6",
    vg: "#17776b",
    vw: "#eddcc8",
    pole: "#5d7390",
    pole2: "#8fa4b8",
    st0: "#7d92a5",
    steel: "#e6eef0",
    steel2: "#c2d2da",
    steel3: "#93a9b8",
    top: "#fafcf8",
    ink: "#3c4a66",
    tyre: "#46506b",
    off: "#d8f2ec",
    glass: "#d8f2ec",
    glass2: "#aedad8",
    shelf: "#fdfdf8",
    wok: "#3a4967",
    wok2: "#27324d",
    wok3: "#5a6c8a",
    rice: "#ffe3b0",
    rice2: "#fff3d6",
    sauce: "#e5a05a",
    leaf: "#8cc657",
    leaf2: "#5ea845",
    sprout: "#fffdf2",
    fire: "#f0583d",
    fire2: "#ffe3a6",
    blue: "#5cb8e8",
    gas: "#45b3b0",
    gas2: "#2f9297",
    gas3: "#86d6cb",
    st: "#4a9ad8",
    st2: "#2f74b5",
    st3: "#86c4ef",
    under: "#28639f",
    rs: "#f08aa0",
    rs2: "#d9667f",
    rs3: "#fbb3c0",
    ru: "#b94c68",
    steam: "#fffaf2",
    steam2: "#f9dcd2",
    towel: "#f57f9d",
    towel2: "#ffe1e5",
    stitch: "#b83d63",
    nood: "#ffdf8c",
    nood2: "#f0bf5a",
    carrot: "#f58b4c",
    egg: "#f3bf98",
    egg2: "#dd9c74",
    lime: "#c3df62",
    p1: "#f7a3b6",
    p2: "#fbd0d6",
    carr: "#ffcf4d",
    carr2: "#e7a92c",
    lid: "#ffffff",
    tube: "#ffffff",
    cap: "#8795a6",
    table: "#74c0df",
    table2: "#3d8fbd",
    plate: "#fffdf8",
    plate2: "#e9eeee",
    mint: "#bfe6d0",
    soup: "#f29a58",
    clear: "#eef9fb",
    water: "#bfe4ef",
    iced: {
      clear: "#eeeafa",
      milk: "#fff4e2",
      c2: "#e0a070",
      c3: "#b86f49",
      top: "#cf8a5e",
      lid: "#e3dcf5",
      edge: "#9a8ccb",
      straw: "#f5d3bb",
    },
    straw: "#e8664c",
    fork: "#dce6ec",
    forkEdge: "#2f6b93",
    fr: "#e9b862",
    fr2: "#cf9a4b",
    grain: "#fff0c9",
    yolk: "#ffc933",
    cuc: "#e0f2bd",
    prawn: "#ffcdb2",
    stripe: "#f5835f",
    tail: "#e4684c",
    pad: "#bf6f38",
    pad2: "#eaa863",
    soy: "#a9642f",
    nd: "#d3924f",
    nl: "#f2cb8f",
    stem: "#cbe597",
    scr: "#ffd75e",
    y: "#ffd84a",
    y1: "#fff0a6",
    y2: "#efb832",
    k: "#2b3a5c",
    k1: "#4d6188",
    k2: "#1e2947",
    drop: "#58aede",
    tarp: "#5aa6d8",
    tarp2: "#f4f8f6",
    tarp3: "#3f86ba",
    tarp4: "#cfdfe4",
    cord: "#a8506a",
    bag: "#dff0f4",
    bag2: "#f7fbfb",
    orange: "#f5983f",
    orange2: "#e07a2c",
  },
  dark: {
    wall: "#4f2450",
    wall2: "#3d1b43",
    l1: "#813a60",
    l2: "#d9766c",
    rib: "#8a4363",
    post: "#6a3b5e",
    post2: "#8d4f6c",
    next: "#1f4560",
    walk: "#5d3055",
    wl2: "#b0685f",
    joint: "#7d4762",
    shade: "#2b1038",
    g: "#1c7f74",
    g2: "#14605d",
    g3: "#238c7e",
    w: "#d2aaae",
    w2: "#b18799",
    w3: "#dcb5b2",
    vg: "#0f4d52",
    vw: "#a5788c",
    edge: "#ffe3a2",
    pole: "#f0c9a0",
    pole2: "#a8808a",
    st0: "#6b587c",
    steel: "#c3a9bb",
    steel2: "#a78da6",
    steel3: "#8b7592",
    top: "#fff3d9",
    ink: "#2a2646",
    tyre: "#241a3c",
    off: "#6f86a8",
    glass: "#fff0b8",
    glass2: "#f7d9a0",
    shelf: "#ffffff",
    wok: "#2c3354",
    wok2: "#1b2040",
    wok3: "#6b6488",
    rice: "#ffe0aa",
    rice2: "#fff2d4",
    sauce: "#dd9550",
    leaf: "#8ac255",
    leaf2: "#579c46",
    sprout: "#fffbe8",
    fire: "#f4583c",
    fire2: "#ffe9b4",
    blue: "#58c4ec",
    gas: "#2f9a9c",
    gas2: "#1f6f7c",
    gas3: "#8ed9c6",
    st: "#2d68a8",
    st2: "#5aa6e2",
    st3: "#9ad0f4",
    under: "#1f4a80",
    rs: "#b85575",
    rs2: "#e48098",
    rs3: "#f9b4bf",
    ru: "#7f3557",
    steam: "#f8d9c4",
    steam2: "#d59a97",
    towel: "#f07896",
    towel2: "#ffdbdc",
    stitch: "#a83359",
    nood: "#ffe19a",
    nood2: "#eeb877",
    carrot: "#f0864c",
    egg: "#f6c49c",
    egg2: "#d9946c",
    lime: "#bcd95e",
    p1: "#f49db1",
    p2: "#fcd2d4",
    carr: "#ffd978",
    carr2: "#dd9f5a",
    lid: "#fff8e6",
    tube: "#ffffff",
    cap: "#8b7592",
    table: "#5fa6c9",
    table2: "#2c5f8e",
    plate: "#fff6e4",
    plate2: "#ecdccb",
    mint: "#b4dcc4",
    soup: "#ec8f50",
    clear: "#e4f1ee",
    water: "#aed6e0",
    iced: {
      clear: "#cbbfe2",
      milk: "#fff6e4",
      c2: "#d4915f",
      c3: "#a9633f",
      top: "#c07c54",
      lid: "#cdc0e6",
      edge: "#7f70b4",
      straw: "#f8d9c4",
    },
    straw: "#e06a50",
    fork: "#e6dcd8",
    forkEdge: "#1c4064",
    fr: "#d6a558",
    fr2: "#b98747",
    grain: "#fdeabd",
    yolk: "#fbd95c",
    cuc: "#dcecb6",
    prawn: "#ffcdb0",
    stripe: "#f0805e",
    tail: "#dc664c",
    pad: "#b1683a",
    pad2: "#dfa062",
    soy: "#965a34",
    nd: "#c98a50",
    nl: "#f0cb95",
    stem: "#c5dd92",
    scr: "#fbdc74",
    y: "#ffdb52",
    y1: "#ffee9f",
    y2: "#cb9a45",
    k: "#14213c",
    k1: "#33507a",
    k2: "#0c162b",
    drop: "#cfe8f4",
    tarp: "#4a8fc4",
    tarp2: "#f3e6cf",
    tarp3: "#2f6699",
    tarp4: "#c9b3b4",
    cord: "#8f3f5f",
    bag: "#cfe0e4",
    bag2: "#eef1e8",
    orange: "#f08c3c",
    orange2: "#cf6a2c",
  },
};

const path = (d, c, more = "") => `<path d="${d}" fill="${c}"${more}/>`;
const stroke = (d, c, w, more = "") =>
  `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"${more}/>`;
const el = (x, y, rx, ry, c) =>
  `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${c}"/>`;
// the camera. k: px for one metre at the point ref, which lies at ox; oy: the horizon
const kit = ({ k, ox, oy, eye, yaw, dist, ref }) => {
  const a = (yaw * Math.PI) / 180,
    S = Math.sin(a),
    K = Math.cos(a),
    f = k * dist,
    ex = ref[0] - dist * S,
    ez = ref[1] - dist * K;
  const deep = (p) => (p[0] - ex) * S + (p[2] - ez) * K,
    m = (p) => f / deep(p);
  const P = (p) => {
    const s = m(p);
    return [ox + s * ((p[0] - ex) * K - (p[2] - ez) * S), oy - s * (p[1] - eye)];
  };
  const s3 = (p) => s2(P(p));
  const poly = (Q, c) => path(`M${Q.map(s3).join("L")}Z`, c);
  const lines = (L, c, w) => stroke(L.map((l) => `M${l.map(s3).join("L")}`).join(""), c, w);
  const go = (p, html, turn = 0, big = 1) => {
    const s = (m(p) / 100) * big;
    return `<g transform="translate(${s3(p)}) scale(${s.toFixed(2)})${turn ? ` rotate(${turn})` : ""}">${html}</g>`;
  };
  const box = (x0, x1, y0, y1, z0, z1, front, side, top) =>
    poly(
      [
        [x0, y0, z0],
        [x0, y1, z0],
        [x0, y1, z1],
        [x0, y0, z1],
      ],
      side,
    ) +
    poly(
      [
        [x0, y0, z0],
        [x0, y1, z0],
        [x1, y1, z0],
        [x1, y0, z0],
      ],
      front,
    ) +
    (top
      ? poly(
          [
            [x0, y1, z0],
            [x0, y1, z1],
            [x1, y1, z1],
            [x1, y1, z0],
          ],
          top,
        )
      : "");
  return {
    P,
    s3,
    m,
    deep,
    path,
    stroke,
    el,
    poly,
    lines,
    go,
    box,
    eye,
    F: [S, 0, K],
    R: [K, 0, -S],
    ex,
    flat: (p) => (eye - p[1]) / deep(p),
  };
};
const part = (name, html) => `<g data-part="${name}">${html}</g>`;

// a square of striped cloth between four points, sewn on
const patchOn = (A, C, Q, s3, w) =>
  A.path(`M${Q.map(s3).join("L")}Z`, C.towel) +
  [0.2, 0.6]
    .map((t) =>
      A.path(
        `M${[between(Q[0], Q[1], t), between(Q[0], Q[1], t + 0.2), between(Q[3], Q[2], t + 0.2), between(Q[3], Q[2], t)].map(s3).join("L")}Z`,
        C.towel2,
      ),
    )
    .join("") +
  A.stroke(`M${Q.map(s3).join("L")}Z`, C.stitch, w, ` stroke-dasharray="${w * 2.2} ${w * 1.3}"`);

const low2 = (p) => [p[0], p[1] - 0.14, p[2]];
// the umbrella: a flat cone of ten panels, tilted towards us
const umbrella = (
  A,
  C,
  { hub, rad = 1.4, tilt = 0.4, lean = 0.1, w = 1.2, size = 0.15, seam = 0.7, tall = 1, spin = 0 },
) => {
  const N = 10,
    rise = 0.36,
    n = norm([0, 1, 2].map((i) => [0, 1, 0][i] - tilt * A.F[i] + lean * A.R[i])),
    e1 = norm(cross(A.F, n)).map((c) => -c),
    e2 = cross(n, e1);
  const um = (a, r, h) =>
    [0, 1, 2].map((i) => hub[i] + (e1[i] * Math.cos(a) + e2[i] * Math.sin(a)) * r * rad + n[i] * h);
  const ang = (i) => ((i + 0.28 + spin) / N) * 2 * Math.PI,
    rim = (i) => um(ang(i), 1, 0),
    mid = (i) => um(ang(i), 0.55, rise * 0.62),
    apex = um(0, 0, rise),
    all = [...Array(N).keys()];
  const far = (i) => A.deep(um(ang(i + 0.5), 1, 0)),
    near = all.filter((i) => far(i) < A.deep(hub)),
    side = (i) => Math.cos(ang(i + 0.5));
  const canopy = all
    .toSorted((a, b) => far(b) - far(a))
    .map((i) => {
      const t = side(i),
        k = t > 0.25 ? 0 : t > -0.75 ? 1 : 2,
        lit = far(i) < A.deep(hub);
      return (
        A.path(
          `M${A.s3(apex)}Q${A.s3(mid(i))} ${A.s3(rim(i))}L${A.s3(rim(i + 1))}Q${A.s3(mid(i + 1))} ${A.s3(apex)}Z`,
          (i % 2 ? [C.w3, C.w, C.w2] : [C.g3, C.g, C.g2])[lit ? k : 2],
        ) +
        (lit
          ? A.poly([rim(i), rim(i + 1), low2(rim(i + 1)), low2(rim(i))], i % 2 ? C.vw : C.vg)
          : "")
      );
    })
    .join("");
  const dir = (i) => Math.sign(A.P(rim(i + 1))[0] - A.P(rim(i))[0]),
    close = near.reduce((a, b) => (far(a) < far(b) ? a : b)),
    seen = near.filter((i) => dir(i) === dir(close)).toSorted((a, b) => a - b);
  const edge = C.edge
    ? A.lines([[...seen.map((i) => low2(rim(i))), low2(rim(seen.at(-1) + 1))]], C.edge, w * 1.3)
    : "";
  const green = near.filter((i) => i % 2 === 0).reduce((a, b) => (far(a) < far(b) ? a : b)),
    sew = (a, r) => um(ang(green + 0.5) + a, r, (rise * 0.62 * (1 - r)) / 0.45),
    da = size / seam / rad,
    dr = (size * tall) / rad;
  const Q = [
    [-da * 1.05, seam - dr * 0.9],
    [da * 0.9, seam - dr * 1.1],
    [da, seam + dr * 0.9],
    [-da * 0.9, seam + dr * 1.1],
  ].map(([a, r]) => sew(a, r));
  return {
    svg: part("umbrella", canopy + edge + patchOn(A, C, Q, A.s3, w)),
    leak: sew(0, seam),
    panels: near.map((i) => [low2(rim(i)), low2(rim(i + 1)), i % 2]),
    ring: all.map(rim),
    rims: near.map((i) => low2(rim(i))),
    left: A.P(low2(all.map(rim).reduce((a, b) => (A.P(a)[0] < A.P(b)[0] ? a : b)))),
    out: [...all.map(rim), ...all.map(rim).map(low2), apex].map(A.P),
  };
};
const half2 = (L) => {
  const o = [];
  for (const p of L) {
    while (
      o.length > 1 &&
      (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) -
        (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <=
        0
    )
      o.pop();
    o.push(p);
  }
  return o.slice(0, -1);
};
const hull = (Q) => {
  const S = [...Q].toSorted((a, b) => a[0] - b[0] || a[1] - b[1]);
  return [...half2(S), ...half2(S.toReversed())];
};

// the things of the stall
const towelOn = (A, C) =>
  part(
    "towel",
    A.path("M-33 -2H33V30H0V54H-33Z", C.towel) +
      A.path(
        "M-26.4 -2h6.6V54h-6.6ZM-13.2 -2h6.6V54h-6.6ZM6.6 -2h6.6V30h-6.6ZM19.8 -2h6.6V30h-6.6Z",
        C.towel2,
      ),
  );
const at2 = (L, html) =>
  L.map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${html}</g>`).join("");
const noodles = (A, C, few) => {
  const low =
      "M-47 -96C-42 -112 -24 -104 -8 -108S26 -124 44 -103M-36 -112C-24 -124 -12 -112 4 -106S34 -98 47 -96M-26 -94C-8 -102 8 -90 32 -93",
    top =
      "M-45 -101C-26 -114 -14 -96 6 -98S34 -112 46 -100M-24 -120C-8 -130 0 -114 14 -116S34 -120 41 -108";
  const kale =
      A.path("M-15 -1.8L0 -2.2V2.2L-15 1.8Z", C.stem) +
      A.path("M-3 0C-3 -7 5 -10 11 -6C17 -4 18 3 12 6C6 9 -3 7 -3 0Z", C.leaf2) +
      A.path("M-2 -.8L10 -1.2V.6L-2 .8Z", C.stem),
    scramble =
      A.path("M-7 1C-9 -4 -3 -7 1 -5C5 -8 10 -3 8 1C7 5 2 3 -1 5C-4 6 -6 4 -7 1Z", C.scr) +
      A.path("M-4 1.5C-2 -1 3 -2 5 .5Q1 3.5 -4 1.5Z", C.nood2);
  return (
    A.path(
      "M-49 -95C-52 -106 -40 -110 -35 -115C-26 -123 -14 -121 -5 -124C8 -126 18 -122 25 -118C38 -115 52 -108 49 -95Q0 -85 -49 -95Z",
      C.soy,
    ) +
    A.stroke(low, C.nd, 7) +
    (few
      ? ""
      : at2(
          [
            [20, -104, 8],
            [-34, -104, -14],
          ],
          scramble,
        )) +
    A.stroke(top, C.soy, 9) +
    A.stroke(top, C.nl, 6.5) +
    A.stroke(
      "M-20 -103C-10 -96 -4 -97 6 -98S22 -106 32 -106M-24 -120C-14 -126 -8 -122 0 -118",
      C.nd,
      6.5,
    ) +
    at2(
      [
        [-12, -113, -12],
        [29, -109, 14],
      ],
      kale,
    ) +
    at2([[5, -121, -6]], scramble)
  );
};
const stove = (A, C, food, few) =>
  A.path("M-25 -4V-38H25V-4Q0 6 -25 -4Z", C.steel3) +
  A.path("M-25 -4V-38H-9V1Q-18 0 -25 -4Z", C.st0) +
  A.path("M-13 -22H13V-9Q0 -6 -13 -9Z", C.ink) +
  A.path("M-29 -38V-44H29V-38Q0 -32 -29 -38Z", C.ink) +
  A.path("M-57 -95C-50 -71 -26 -57 0 -57S50 -71 57 -95Z", C.wok) +
  A.path("M57 -95C50 -71 26 -57 5 -57C27 -65 37 -76 41 -94Z", C.wok3) +
  A.stroke("M-55 -93C-66 -95 -67 -85 -53 -85", C.wok2, 4) +
  A.el(0, -95, 58, 8.5, C.wok2) +
  (food
    ? noodles(A, C, few) +
      A.path("M-58 -95Q-50 -86 0 -85.5T58 -95Q44 -83 0 -82.5T-58 -95Z", C.wok3) +
      A.stroke("M-38 -96C-44 -90 -42 -82 -37 -73M-25 -93C-29 -88 -25 -83 -28 -77", C.nl, 6)
    : A.el(0, -94, 51, 6, C.wok)) +
  part(
    "flame",
    A.path(
      "M-25 -42C-36 -47 -43 -54 -45 -68C-38 -65 -33 -61 -31 -57C-29 -62 -26 -66 -21 -69C-18 -65 -16 -62 -14 -59C-10 -65 -6 -69 0 -73C2 -68 6 -64 8 -59C12 -64 16 -67 22 -70C24 -66 27 -62 30 -57C33 -61 38 -65 45 -68C43 -54 36 -47 25 -42Q0 -37 -25 -42Z",
      C.fire,
    ) +
      A.path(
        "M-19 -42C-27 -45 -31 -49 -31 -56C-25 -54 -21 -52 -19 -50C-17 -54 -14 -56 -10 -58C-8 -55 -6 -53 -4 -50C-1 -54 2 -57 6 -60C9 -56 11 -53 13 -50C17 -53 22 -55 30 -57C31 -49 27 -45 19 -42Q0 -38 -19 -42Z",
        C.fire2,
      ) +
      A.path(
        "M-26 -41Q-29 -47 -26 -50Q-21 -44 -14 -45Q-9 -50 -7 -44Q0 -42 7 -44Q9 -50 14 -45Q21 -44 26 -50Q29 -47 26 -41Q0 -35 -26 -41Z",
        C.blue,
      ),
  );
const bottle = (A, C, hose = 46) =>
  A.path("M-20 -6V-46Q-20 -56 -13 -58H13Q20 -56 20 -46V-6Q0 4 -20 -6Z", C.gas) +
  A.path("M-20 -6V-46Q-20 -56 -13 -58H-7Q-11 -54 -11 -46V-2Q-17 -3 -20 -6Z", C.gas2) +
  A.path("M7 -56Q13 -54 13 -46V-8L16 -8V-46Q16 -54 11 -57Z", C.gas3) +
  A.path("M-13 -58V-76Q0 -73 13 -76V-58Q0 -55 -13 -58Z", C.gas2) +
  A.path("M-7 -62V-70Q0 -68 7 -70V-62Q0 -60 -7 -62Z", C.ink) +
  A.path("M-3 -60V-68H3V-60Z", C.carr) +
  A.stroke(`M0 -66C28 -76 ${f1(hose * 0.48)} -12 ${f1(hose)} -16`, C.carr2, 4);
const puffs = (A, C, L) =>
  part(
    "steam",
    L.map(([x, y, s]) => {
      const d =
        "M2 0C-15 -9 -17 -23 -4 -33C5 -40 4 -50 -7 -60C15 -56 23 -41 12 -28C3 -18 7 -9 2 0Z";
      return `<g transform="translate(${x} ${y}) scale(${s})">${A.path(d, C.steam2)}${A.path(d, C.steam, ' transform="translate(3.5 -4) scale(.82 .86)"')}</g>`;
    }).join(""),
  );
const bowls = (A, C, n = 5) =>
  Array.from({ length: n }, (_, i) =>
    A.path(
      `M-9 ${-i * 4}L-13 ${-i * 4 - 5}Q0 ${-i * 4 - 1} 13 ${-i * 4 - 5}L9 ${-i * 4}Q0 ${-i * 4 + 3} -9 ${-i * 4}Z`,
      i % 2 ? C.p2 : C.p1,
    ),
  ).join("") + A.el(0, -n * 4 - 1, 13, 2, n % 2 ? C.p2 : C.p1);
const caddy = (A, C) =>
  [
    [-9, C.carrot],
    [0, C.rice],
    [9, C.leaf],
  ]
    .map(([x, c]) => A.path(`M${x - 4} -3v-12h8v12Z`, c) + A.path(`M${x - 4.5} -15v-4h9v4Z`, C.lid))
    .join("") +
  A.path("M-15 -9H15L13 1Q0 3 -13 1Z", C.carr) +
  A.path("M-15 -9H15L14.6 -6H-14.6Z", C.carr2) +
  A.path("M-6 -9V-25H6V-9H3V-22H-3V-9Z", C.carr);
const wheel = (A, C) =>
  A.stroke("M-25 -27a25 25 0 0 0 50 0", C.tyre, 6) +
  A.stroke("M0 -27V-3M0 -27L-17 -10M0 -27L17 -10", C.steel3, 2);
const counter = (A, C, x0, x1, w) =>
  A.go([x0 + 0.84, 0, -1.6], wheel(A, C)) +
  A.poly(
    [
      [x0 + 0.05, 0, -1.84],
      [x0 + 0.05, 0.3, -1.84],
      [x0 + 0.1, 0.3, -1.84],
      [x0 + 0.1, 0, -1.84],
    ],
    C.steel3,
  ) +
  A.box(x0, x1, 0.2, 0.7, -1.85, -1.2, C.steel, C.steel3, C.top) +
  A.poly(
    [
      [x0, 0.7, -1.85],
      [x1, 0.7, -1.85],
      [x1, 0.64, -1.85],
      [x0, 0.64, -1.85],
    ],
    C.steel2,
  ) +
  A.lines(
    [
      [
        [x0 + 0.06, 0.6, -1.9],
        [x1 - 0.06, 0.6, -1.9],
      ],
    ],
    C.steel3,
    w,
  );
const kase = (A, C, a, b, w) => {
  const lo = 0.7,
    hi = 1.28,
    z0 = -1.8,
    z1 = -1.3,
    g = (x, y, z = z0) => [x, y, z],
    row = (y, L) => L.map(([x, html]) => A.go([x, y, -1.66], html)).join("");
  const greens =
      A.path("M-15 0C-19 -10 -10 -12 -9 -16C-4 -23 3 -20 5 -16C13 -18 18 -8 14 0Z", C.leaf) +
      A.path("M-15 0C-16 -6 -8 -8 -4 -3C0 -10 8 -10 14 0Z", C.leaf2),
    nest =
      A.path("M-10 0C-14 -12 -4 -15 0 -14C8 -15 13 -8 10 0Z", C.nood) +
      A.path("M-8 -3Q0 -10 8 -3L9 0H-9Z", C.nood2);
  const carrots =
    A.path("M-12 0L-10 -6L13 -4V-2ZM-10 -6L-8 -12L14 -8V-6Z", C.carrot) +
    A.path("M-12 0L-17 -1L-16 -5L-10 -6L-14 -10L-11 -13L-8 -12L-10 -6Z", C.leaf2);
  const egg = (x) =>
      A.el(x, -6, 5, 6.5, C.egg) +
      A.path(
        `M${x - 4.5} -3Q${x + 1} -1 ${x + 5} -7Q${x + 4} 1 ${x} .5Q${x - 3} .5 ${x - 4.5} -3Z`,
        C.egg2,
      ),
    lime = (x) => A.el(x, -5, 6, 5, C.lime) + A.el(x + 1, -2.5, 4, 2, C.leaf);
  return (
    A.box(a, b, lo, hi, z0, z1, C.glass, C.glass2, C.steel2) +
    row(0.99, [
      [a + 0.15, greens],
      [a + 0.4, nest],
      [a + 0.62, nest],
    ]) +
    A.poly([g(a, 0.99), g(b, 0.99), g(b, 0.96), g(a, 0.96)], C.shelf) +
    row(0.72, [
      [a + 0.16, carrots],
      [a + 0.42, lime(-6) + lime(6)],
      [a + 0.65, egg(-6) + egg(5)],
    ]) +
    A.lines(
      [
        [g(a, lo), g(a, hi), g(b, hi), g(b, lo)],
        [g(a, hi), g(a, hi, z1), g(a, lo, z1)],
      ],
      C.steel3,
      w,
    )
  );
};
const tube = (A, C, x0, x1, y, w) =>
  part(
    "lamp",
    A.lines(
      [
        [
          [x0 + 0.1, y, -1.5],
          [x0 + 0.1, y + 0.5, -1.5],
        ],
        [
          [x1 - 0.1, y, -1.5],
          [x1 - 0.1, y + 0.5, -1.5],
        ],
      ],
      C.ink,
      w * 0.25,
    ) +
      (w > 3
        ? A.lines(
            [
              [
                [x0, y, -1.5],
                [x1, y, -1.5],
              ],
            ],
            C.cap,
            w,
          )
        : "") +
      A.lines(
        [
          [
            [x0 + 0.05, y, -1.5],
            [x1 - 0.05, y, -1.5],
          ],
        ],
        C.tube,
        w,
      ),
  );
const blue = (C) => [C.st, C.st2, C.st3, C.under],
  rose = (C) => [C.rs, C.rs2, C.rs3, C.ru];
const stool = (A, [front, left, seat, under], [x, z, k = 1, turn = 1, covered, cutOff]) => {
  const h = 0.44 * k,
    r0 = 0.14 * k,
    r1 = 0.18 * k,
    t = 0.075 * k,
    q = (sx, sz, y) => {
      const r = y > h - t ? r0 : r0 + ((r1 - r0) * (h - y)) / h;
      return [x + sx * turn * r, y, z + sz * r];
    };
  const face = (M, N, c4) => {
    const g = ([u, y]) => A.s3(between(q(...M, y * k), q(...N, y * k), u));
    return A.path(
      `M${[
        [0, 0],
        [0, 0.44],
        [1, 0.44],
        [1, 0],
        [0.78, 0],
        [0.76, 0.12],
        [0.24, 0.12],
        [0.22, 0],
      ]
        .map(g)
        .join("L")}ZM${[
        [0.25, 0.18],
        [0.27, 0.33],
        [0.73, 0.33],
        [0.75, 0.18],
      ]
        .map(g)
        .join("L")}Z`,
      c4,
      ' fill-rule="evenodd"',
    );
  };
  const p = [x, h, z],
    c = A.P(p),
    w = A.m(p) * k;
  return (
    (cutOff ? "" : face([-1, 1], [1, 1], under) + face([1, -1], [1, 1], under)) +
    face([-1, -1], [-1, 1], left) +
    face([-1, -1], [1, -1], front) +
    A.poly([q(-1, -1, h), q(-1, 1, h), q(1, 1, h), q(1, -1, h)], seat) +
    (covered ? "" : A.el(c[0], c[1], w * 0.05, w * 0.05 * A.flat(p), under))
  );
};
const pile = (A, C, x, z, n) => {
  const t = x < A.ex ? -1 : 1;
  return (
    stool(A, blue(C), [x, z, 1.1, t]) +
    Array.from({ length: n }, (_, i) => {
      const y = 0.484 + i * 0.085,
        r = 0.16 * t,
        c = i === 1 ? rose(C) : blue(C);
      return (
        A.box(x - r * 0.94, x + r * 0.94, y, y + 0.03, z - 0.15, z + 0.15, C.under, C.under) +
        A.box(x - r, x + r, y + 0.025, y + 0.085, z - 0.16, z + 0.16, c[0], c[1], c[2])
      );
    }).join("") +
    A.go([x, 0.484 + n * 0.085, z], A.el(0, 0, 5, 1.5, C.under))
  );
};
const street = (
  A,
  C,
  W,
  H,
  {
    X0 = -4,
    X1 = 3,
    gap,
    back = "",
    floorLight = "",
    end = true,
    joints = [-3.3, -2.4, -1.5, -0.6, 0.3, 1.2, 2.1, 3],
  },
) =>
  `<rect width="${W}" height="${H}" fill="${C.wall}"/>${back}` +
  A.lines(
    Array.from({ length: Math.ceil(2.6 / gap) }, (_, i) => [
      [X0, 0.12 + i * gap, 0],
      [X1, 0.12 + i * gap, 0],
    ]),
    C.rib,
    1,
  ) +
  (end
    ? A.poly(
        [
          [X1, 0, 0],
          [X1, 4, 0],
          [X1 + 0.35, 4, 0],
          [X1 + 0.35, 0, 0],
        ],
        C.post,
      ) +
      A.poly(
        [
          [X1 + 0.35, 0, 0],
          [X1 + 0.35, 4, 0],
          [7, 4, 0],
          [7, 0, 0],
        ],
        C.next,
      )
    : "") +
  A.path(`M${A.s3([-5, 0, 0])}L${A.s3([7, 0, 0])}V${H}H0Z`, C.walk) +
  floorLight +
  A.lines(
    [-0.8, -1.6, -2.4]
      .map((z) => [
        [-4, 0, z],
        [5, 0, z],
      ])
      .concat(
        joints.map((x) => [
          [x, 0, 0],
          [x, 0, -3.3],
        ]),
      ),
    C.joint,
    1,
  );
const shadow = (C, o, html) => `<g opacity="${o}">${html}</g>`;

const stall = ({ C, dark, wide, W, H }) => {
  const A = kit(
      wide
        ? { k: 72, ox: 268, oy: 46, eye: 1.5, yaw: 27, dist: 5.6, ref: [0.85, -1.5] }
        : { k: 50, ox: 117, oy: 26, eye: 1.5, yaw: 27, dist: 5.6, ref: [0.85, -1.5] },
    ),
    w = wide ? 1.4 : 1.1,
    S = C.shade;
  const U = umbrella(A, C, { hub: [1.12, 1.95, -1.25], w, size: 0.195 }),
    T = A.P([0.62, 1.06, -1.5]),
    m = A.m([0.62, 1.06, -1.5]),
    L0 = A.P([1, 1.06, -1.5]),
    slope = (U.left[1] - L0[1]) / (U.left[0] - L0[0]);
  const pool = (r, c) => {
    const k = r * m,
      [x0, y0] = U.left,
      dx = x0 - T[0],
      dy = y0 - T[1],
      a = 1 + slope * slope,
      b = 2 * (dx + slope * dy),
      t = (-b - Math.sqrt(b * b - 4 * a * (dx * dx + dy * dy - k * k))) / 2 / a;
    return A.path(
      `M${s2(U.left)}L${f1(x0 + t)} ${f1(y0 + slope * t)}A${f1(k)} ${f1(k)} 0 0 0 ${f1(T[0])} ${f1(T[1] + k)}H${W}V${f1(y0)}Z`,
      c,
    );
  };
  const foot = A.P([0.6, 0, -1.7]),
    out = hull(U.out).map(([x, y]) => [x - (wide ? 62 : 24), y + (wide ? 20 : 11)]);
  const fire = [wide ? -0.7 : -0.6, 0, -1.6],
    gas = wide ? [-1.47, 0, -1.4] : [-1.262, 0, -1.15],
    seat = wide ? [1.13, -2.45, 1.25] : [1.07, -2.45, 1.2];
  return (
    street(A, C, W, H, {
      joints: wide ? undefined : [-0.3, 1.2],
      gap: wide ? 0.12 : 0.2,
      back: dark ? pool(wide ? 2.6 : 2.2, C.l1) + pool(wide ? 1.55 : 1.45, C.l2) : "",
      floorLight: dark ? A.el(foot[0], foot[1], 1.9 * m, 0.5 * m, C.wl2) : "",
    }) +
    (dark
      ? shadow(
          C,
          0.5,
          A.poly(
            [
              [0.1, 0, -1.85],
              [0, 0, -2.2],
              [2.4, 0, -2.2],
              [2, 0, -1.2],
            ],
            S,
          ),
        )
      : shadow(C, 0.17, A.path(`M${out.map(s2).join("L")}Z`, S)) +
        shadow(
          C,
          0.33,
          A.poly(
            [
              [-1, 0, -1.62],
              [0.1, 0, -1.86],
              [2.1, 0, -1.86],
              [2.1, 0, -1.2],
              [1.2, 0, -0.3],
              [-1.6, 0, -0.7],
            ],
            S,
          ),
        )) +
    A.go(
      gas,
      bottle(
        A,
        C,
        ((A.P(fire)[0] - A.P(gas)[0] - (wide ? 0.2 : 0.18) * A.m(fire)) / A.m(gas)) * 100,
      ),
    ) +
    A.lines(
      [
        [
          [1.12, 0, -1.05],
          [1.12, 1.95, -1.05],
        ],
      ],
      C.pole,
      wide ? 5 : 3.6,
    ) +
    tube(A, C, 0.15, 0.74, 1.06, wide ? 4.5 : 3.2) +
    A.go(fire, stove(A, C, true, !wide), 0, wide ? 1 : 0.9) +
    counter(A, C, 0.14, 2.1, w) +
    A.go([0.38, 0.7, -1.62], bowls(A, C, wide ? 4 : 3)) +
    A.go([0.72, 0.7, -1.62], caddy(A, C)) +
    kase(A, C, 1.28, 2.04, w) +
    A.go([0.56, 0.61, -1.9], towelOn(A, C)) +
    A.go(
      fire,
      puffs(A, C, [
        [18, -131, 0.68],
        [-6, -134, wide ? 0.95 : 0.82],
        [-29, -129, 0.68],
      ]),
      0,
      wide ? 1 : 0.9,
    ) +
    U.svg +
    stool(A, blue(C), seat)
  );
};

// dinner: one long table runs into the picture
const plate = (A, C, e, r, rim, food = "") =>
  A.el(0, 1.5, r, r * e, C.table2) +
  A.el(0, 0, r, r * e, rim) +
  A.el(0, -0.4, r * 0.76, r * 0.76 * e, C.plate) +
  food;
const bowl = (A, C, e, r, h, c, c2, inside, food = "") =>
  A.path(
    `M${-r} ${-h}C${-r} ${f1(-h * 0.3)} ${f1(-r * 0.6)} 0 ${-r / 2} 0Q0 ${r / 4} ${r / 2} 0C${f1(r * 0.6)} 0 ${r} ${f1(-h * 0.3)} ${r} ${-h}Z`,
    c,
  ) +
  A.el(0, -h, r, r * e, c2) +
  A.el(0, -h + 0.6, r * 0.84, r * 0.84 * e, inside) +
  food;
// Ploy's iced coffee with the shapes of her desk (cup in ploy.js, R 18, r 12, h 50), made small
const cup = (A, C) => {
  const I = C.iced,
    ice = (x, y, t) =>
      `<g transform="translate(${x} ${y}) rotate(${t})">${A.path("M-5 -4H5V4H-5Z", I.lid)}${A.path("M-5 -4H2V2H-5Z", C.tube)}</g>`,
    straw = (d, e) => A.stroke(d, I.straw, 4.2) + A.stroke(e, C.straw, 2.2);
  return `<g transform="translate(0 -18.8) scale(.37)">${A.el(0, 51, 15, 4.4, C.table2)}${A.path("M-18 0L-12 50A12 3.5 0 0 0 12 50L18 0Z", I.clear, ` stroke="${I.edge}"`)}${A.stroke("M4 0L1 15", C.straw, 3)}${A.path("M-15 13L-11 48.5A11 3 0 0 0 11 48.5L15 13Z", I.milk)}${A.path("M-15 13L-12 37Q-7 43 0 40T12 37L15 13Z", I.c2)}${A.path("M-15 13L-13 28Q-8 29 0 32T13 28L15 13Z", I.c3)}${A.el(0, 13, 15, 4.4, I.top)}${ice(-8, 12.4, -14)}${ice(9, 12, 10)}${ice(0.5, 14.6, -4)}${A.path("M-13 20L-11 46H-9L-11 20Z", I.lid)}${A.el(0, 1.5, 19.2, 5.6, I.edge)}${A.el(0, 0, 19.2, 5.6, C.tube)}${A.el(0, 0, 16.4, 4.7, I.lid)}${straw("M8 -25L3 0", "M9 -25L4 0")}</g>`;
};
const waterBottle = (A, C) =>
  A.path("M-4 -1V-15Q-4 -19 -1.8 -21V-24H1.8V-21Q4 -19 4 -15V-1Q0 1 -4 -1Z", C.clear) +
  A.path("M-4 -1V-15Q0 -13.5 4 -15V-1Q0 1 -4 -1Z", C.water) +
  A.path("M-2.2 -23.5V-26.5H2.2V-23.5Z", C.st) +
  A.path("M-2.8 -14H-1.5V-2H-2.8Z", C.clear);
const iceGlass = (A, C) =>
  A.path("M-4 -11L-3.2 0Q0 1.2 3.2 0L4 -11Z", C.clear) +
  A.path("M-3.8 -8L-3.2 0Q0 1.2 3.2 0L3.8 -8Z", C.water) +
  A.path("M-3 -9L0 -11L1.5 -8L-1.5 -6ZM.5 -6L3 -7.5L3.2 -4.5L1 -3.5Z", C.lid);
const spoon = (A, C, c) => A.path("M-.8 1V-13H.8V1Z", c) + A.el(0, 3, 2.5, 3.8, c);
const fork = (A, C, c) => A.path("M-.8 0V-13H.8V0H2.8V6H1.5V2H.6V6H-.6V2H-1.5V6H-2.8V0Z", c);
const turned = (a, html) => `<g transform="rotate(${a})">${html}</g>`;
const prawn = (A, C, x, y, k, a) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${A.path("M0 3L-4 6.5L-1 7L0 9.5L3 5.5Z", C.tail)}${A.path("M-5 3C-8 -3 -3 -8 2 -7C8 -6 9 2 4 5C1 6.5 -1 5 0 3C2 3 4 1 3 -1C2 -3 -1 -3 -2 -1C-2.5 1 -3 3 -5 3Z", C.prawn)}${A.stroke("M-5.5 -3.5L-2 -1.2M0 -7.2L.5 -2.4M6 -5L2.8 -1.4M7.5 1.5L3 .6", C.stripe, 1.7)}</g>`;
const friedRice = (A, C, few) => {
  const bits = (L, d, c) => A.path(L.map(([x, y]) => `M${x} ${y}${d}`).join(""), c),
    dome = few
      ? "M-12 1C-15 -2 -11.5 -4 -11.5 -6C-11 -9 -8 -9 -6.5 -11C-3 -13.5 4 -13.5 6.5 -11C8.5 -10 10.5 -9.5 11 -6.5C13 -5 14.5 -2 12 1Q0 5.5 -12 1Z"
      : "M-12 1C-14.5 -2 -12 -4 -11.7 -6C-10.5 -9 -8 -9.5 -6.5 -11C-3 -13 4 -13 6.5 -11C8.5 -10 10.5 -9 11 -6.5C12.5 -5 14 -2 12 1Q0 5.5 -12 1Z";
  return (
    A.path(dome, C.fr) +
    A.path(
      "M-12 1C-14.5 -2 -12 -4 -11.7 -6C-10.5 -9 -8 -9.5 -6.5 -11C-7.5 -8 -8 -4 -6 3.3Q-10 2.5 -12 1Z",
      C.fr2,
    ) +
    (few
      ? bits(
          [
            [-5, -2.5],
            [0.5, -4.5],
            [6, -3],
            [-1, 1.8],
            [6, 1.5],
          ],
          "l3.8 -1.6l1 1.8l-3.8 1.6Z",
          C.grain,
        ) +
        bits(
          [
            [-2, -2],
            [4, 0],
            [9.5, -4],
          ],
          "l2.6 .9l-.9 2l-2.6 -.9Z",
          C.leaf2,
        )
      : bits(
          [
            [-4, -4],
            [1, -5.5],
            [6, -3],
            [0, -0.5],
            [5, 1.3],
            [8.5, -6],
            [-8, -3],
          ],
          "l2.8 -1.2l.7 1.3l-2.8 1.2Z",
          C.grain,
        ) +
        bits(
          [
            [3, -2],
            [-3, -1],
            [9, -1.5],
          ],
          "l1.8 .6l-.6 1.4l-1.8 -.6Z",
          C.leaf2,
        )) +
    `<g transform="translate(0 2.6)">${A.path("M-9.5 -12C-11.5 -16 -5 -19 0 -18C5 -19.5 12 -16 9.5 -12C8 -9.5 5.5 -12 3 -9.8C0 -7.8 -3 -11 -5 -9.8C-7 -9 -8.8 -10 -9.5 -12Z", C.lid)}${A.el(0.5, -14.5, 3.8, 2.5, C.yolk)}</g>` +
    (few
      ? [[-9.5, 2.8]]
      : [
          [-12, 1],
          [-7, 3.8],
        ]
    )
      .map(([x, y]) => A.el(x, y, 4, 3.1, C.leaf2) + A.el(x, y, 3.2, 2.3, C.cuc))
      .join("")
  );
};
const padThai = (A, C) =>
  A.path("M-13 1C-14 -7 -8 -11 0 -11S14 -7 13 1Q0 5.5 -13 1Z", C.pad) +
  A.stroke(
    "M-11 -1C-8 -8 -2 -3 2 -5S9 -6 11.5 -1M-8 -7C-3 -11 3 -7 8 -7.5M-10 2C-4 -1 2 4 9 .5",
    C.pad2,
    2.2,
  ) +
  A.stroke("M-10 -3L-3 1M2 2L7 -3M-3 -9L2 -6", C.leaf2, 1.5) +
  prawn(A, C, -3, -10, 0.85, -30) +
  prawn(A, C, 6, -8, 0.8, 20) +
  A.path("M7 3Q12 9 17 1.5Q12 -2 7 3Z", C.leaf2) +
  A.path("M8.5 2.8Q12 6.5 15.5 1.8Q12 -.6 8.5 2.8Z", C.lime);
const helmet = (A, C) =>
  part(
    "helmet",
    A.path("M-15 0C-17 6 -15 11 -12 14L1 14.5C-3 9 -3 4 -2 0C-7 -5 -12 -4 -15 0Z", C.k2) +
      A.path("M-15.5 -1C-18 6 -17 12 -13 15L-10.5 13.5C-13 9 -13.5 4 -12.5 -1Z", C.y2) +
      A.path(
        "M-16 0C-17 -11 -8 -18 3 -18C14 -18 19 -9 19 1C19 7 18 11 16 14C11 16.5 5 16.5 0 15C-3 10 -3.5 5 -2 1C-7 -4.5 -12 -4 -16 0Z",
        C.y,
      ) +
      A.path(
        "M19 1C19 7 18 11 16 14C11 16.5 5 16.5 0 15L-1.5 11.5C6 13 12 9 14 -1C14.8 -6 14 -11 12 -14.5C17 -11 19 -5 19 1Z",
        C.y2,
      ) +
      A.path(
        "M-12.5 -6.5C-11 -12 -5 -15.5 1.5 -15.5C-3 -13 -6 -10 -7 -5.8C-9 -6.8 -11 -7 -12.5 -6.5Z",
        C.y1,
      ) +
      A.stroke("M-16 .6C-12 -4 -7 -4.5 -2 1C-3.5 5 -3 10 0 15C5 16.5 11 16.5 16 14", C.k, 1.8),
  );
// the towel laid over a stool, its missing square in front
const hang = (A, C, at, v) =>
  A.poly([at(0, 0), at(1, 0), at(1, v), at(0.5, v), at(0.5, 1), at(0, 1)], C.towel) +
  [0.1, 0.3, 0.6, 0.8]
    .map((u) =>
      A.poly(
        [at(u, 0), at(u + 0.1, 0), at(u + 0.1, u < 0.5 ? 1 : v), at(u, u < 0.5 ? 1 : v)],
        C.towel2,
      ),
    )
    .join("");
const towelOver = (A, C, [x, z, k]) => {
  const h = 0.445 * k,
    r = 0.15 * k,
    d = 0.2 * k,
    top = (u, v) => [x - r + 2 * r * u, h, z - r + 2 * r * v];
  return part(
    "towel",
    A.poly([top(0, 0), top(0, 1), top(1, 1), top(1, 0)], C.towel) +
      [0.1, 0.3, 0.6, 0.8]
        .map((u) => A.poly([top(u, 0), top(u, 1), top(u + 0.1, 1), top(u + 0.1, 0)], C.towel2))
        .join("") +
      hang(A, C, (u, v) => [x - r + 2 * r * u, h - d * v, z - r - 0.02 * v], 0.42),
  );
};
// the round foot of the umbrella
const stand = (A, C) =>
  A.path("M-22 -2V-10Q0 -16 22 -10V-2Q0 6 -22 -2Z", C.steel3) + A.el(0, -10, 22, 4, C.steel2);
const lying = (html) => `<g transform="matrix(1.05 0 .34 .7 0 0)">${html}</g>`;
const dinner = ({ C: B, dark, wide, W, H }) => {
  const C = {
    ...B,
    ...(dark
      ? {}
      : {
          wall: "#fdbd98",
          wall2: "#f29f8b",
          rib: "#f2a387",
          walk: "#fbd8ab",
          joint: "#edbf92",
          next: "#c3d8cf",
          post: "#fee0b8",
        }),
  };
  const A = kit(
      wide
        ? { k: 90, ox: 226, oy: -22, eye: 2.1, yaw: 24, dist: 3.6, ref: [0.2, -3] }
        : { k: 62, ox: 84, oy: -15, eye: 2.1, yaw: 24, dist: 3.6, ref: [0.2, -3] },
    ),
    w = wide ? 1.4 : 1.1,
    S = C.shade,
    y = 0.72,
    near = -3,
    back = -2.2,
    x0 = -2.6,
    x1 = 2.3;
  const U = umbrella(A, C, {
      hub: [1.15, 2.03, -1.6],
      rad: 1.5,
      w,
      seam: 0.86,
      size: 0.13,
      tall: 0.85,
    }),
    e = A.flat([0.2, y, -2.6]),
    T = A.P([0.5, 1.3, -1.6]),
    m = A.m([0.5, 1.3, -1.6]);
  // on(): sx is where it stands in the picture, in px; z how far back on the table
  const on = (sx, z, html, big = 1.5) => {
    const q = [0.2, y, z],
      f = A.m(q) * A.deep(q),
      h = sx - A.P([0.2, y, -3])[0],
      dz = z + 3,
      dx = ((h * A.deep(q)) / f + dz * A.F[0]) / (A.F[2] - (h * A.F[0]) / f);
    return A.go([0.2 + dx, y, z], html, 0, big);
  };
  const top =
    A.poly(
      [
        [x0, y, near],
        [x0, y, back],
        [x1, y, back],
        [x1, y, near],
      ],
      C.table,
    ) +
    A.poly(
      [
        [x0, y, near],
        [x1, y, near],
        [x1, y - 0.05, near],
        [x0, y - 0.05, near],
      ],
      C.table2,
    );
  const legs = A.lines(
    [
      [
        [1.95, y - 0.05, near],
        [1.5, 0, near],
      ],
      [
        [1.5, y - 0.05, near],
        [1.95, 0, near],
      ],
      ...(wide
        ? [
            [
              [-1.1, y - 0.05, near],
              [-1.55, 0, near],
            ],
            [
              [-1.55, y - 0.05, near],
              [-1.1, 0, near],
            ],
          ]
        : []),
    ],
    C.steel3,
    w * 2,
  );
  const herbs = A.path("M3 -8.5Q5 -12 8 -8.5ZM1 -7Q3 -5 6 -6.5Q4 -8.5 1 -7Z", C.leaf2),
    P = (...a) => plate(A, C, e, ...a);
  const soup = bowl(
    A,
    C,
    e,
    11,
    9,
    C.p1,
    C.p2,
    C.soup,
    (wide ? herbs : "") + prawn(A, C, -3, -11, 0.8, -20) + puffs(A, C, [[1, -17, 0.42]]),
  );
  const eaten = P(
    13,
    C.mint,
    A.path("M-9 1C-9 -5 -2 -7 1 -4C2 -2 1 2 -1 3Q-6 3 -9 1Z", C.fr) +
      A.path("M-8 -2C-7 -6 -2 -6 0 -3Q-4 -1 -8 -2Z", C.lid) +
      A.el(5, 1, 3, 1.8, C.leaf2) +
      A.el(5, 1, 2.3, 1.3, C.cuc) +
      `<g transform="translate(-1 -.5) scale(.82)">${turned(62, spoon(A, C, C.steel3))}</g><g transform="translate(3 2) scale(.82)">${turned(62, fork(A, C, C.steel3))}</g>`,
  );
  const mine = [0.12, -3.3, 1.15, 1, true, !wide],
    guest = [-0.62, -3.13, 1.1, 1, false, !wide],
    driver = [0.88, -3.24, 1.1];
  const tool = (html) =>
      lying(
        `<g transform="scale(1 -1)"><g stroke="${C.forkEdge}" stroke-width=".9">${html(A, C, C.fork)}</g>${html(A, C, C.fork)}</g>`,
      ),
    water = waterBottle(A, C),
    ice = iceGlass(A, C);
  const dishes = wide
    ? [
        [20, -2.5, P(15, C.p2, padThai(A, C)), 1.8],
        [76, -2.58, P(15, C.mint, friedRice(A, C)), 1.8],
        [122, -2.36, soup, 1.8],
        [156, -2.7, eaten, 1.8],
        [314, -2.45, caddy(A, C), 1.35],
      ]
    : [
        [20, -2.5, P(15, C.mint, friedRice(A, C, true)), 1.75],
        [48, -2.42, soup, 1.7],
      ];
  const place = wide
    ? [
        [222, -2.8, P(14, C.plate2)],
        [190, -2.68, tool(fork), 1.65],
        [250, -2.66, tool(spoon), 1.65],
        [208, -2.3, water],
        [229, -2.32, ice],
        [272, -2.82, cup(A, C), 1.65],
      ]
    : [
        [86, -2.8, P(13, C.plate2)],
        [66, -2.66, tool(fork), 1.45],
        [105, -2.64, tool(spoon), 1.6],
        [76, -2.3, water],
        [91, -2.32, ice],
        [117, -2.5, cup(A, C), 1.65],
      ];
  return (
    street(A, C, W, H, {
      gap: wide ? 0.14 : 0.4,
      X1: 3.4,
      end: wide,
      back: dark
        ? (wide ? A.el(T[0], T[1], 2.1 * m, 1.3 * m, C.l1) : "") +
          A.el(T[0], T[1], 1.25 * m, 0.9 * m, C.l2)
        : A.path(wide ? "M0 0H128L0 44Z" : "M0 0H46L0 16Z", C.wall2),
      floorLight: dark
        ? A.poly(
            [
              [-3.5, 0, -0.9],
              [2.4, 0, -0.9],
              [2.6, 0, -4.2],
              [-3.5, 0, -4.2],
            ],
            C.wl2,
          )
        : "",
      joints: wide ? undefined : [],
    }) +
    shadow(
      C,
      dark ? 0.5 : 0.33,
      (dark || !wide
        ? ""
        : A.path(
            `M${hull(U.out)
              .map(([x, y3]) => s2([x - 60, y3 + 18]))
              .join("L")}Z`,
            S,
          )) +
        A.poly(
          [
            [x0, 0, near + 0.1],
            [x1, 0, near + 0.1],
            [x1 - 0.3, 0, back + 0.2],
            [x0, 0, back + 0.2],
          ],
          S,
        ) +
        [mine, guest, driver]
          .map(([x, z, k]) =>
            A.poly(
              [
                [x - 0.2 * k, 0, z - 0.2 * k],
                [x + 0.2 * k, 0, z - 0.2 * k],
                [x - 0.1, 0, z + 0.5],
                [x - 0.5, 0, z + 0.5],
              ],
              S,
            ),
          )
          .join(""),
    ) +
    A.go([1, 0, -2.05], stand(A, C)) +
    A.lines(
      [
        [
          [1, 0.1, -2.05],
          [1, 1.85, -2.05],
        ],
      ],
      C.pole,
      wide ? 5 : 3.6,
    ) +
    (wide ? tube(A, C, 0.1, 0.62, 1.13, 4) : "") +
    U.svg +
    legs +
    top +
    [...dishes, ...place]
      .toSorted((a, b) => b[1] - a[1])
      .map((d) => on(...d))
      .join("") +
    stool(A, rose(C), guest) +
    stool(A, blue(C), driver) +
    A.go(
      [driver[0], 0.49, driver[1]],
      `<g transform="translate(0 -17) scale(1.1)">${helmet(A, C)}</g>`,
    ) +
    stool(A, blue(C), mine) +
    towelOver(A, C, mine)
  );
};

// closed: the umbrella is folded, the towel tied round it, the counter under a tarpaulin
const folded = (A, C, w) => {
  const ys = [-208, -166, -126, -98, -76, -54],
    half = [2.5, 14, 21, 17, 24, 26],
    ts = [-1, -0.76, -0.5, 0.5, 0.76, 1],
    e = 5,
    x = (t, i) => f1(half[i] * t);
  const fold = (i) => {
    const a = ts[i],
      b = ts[i + 1],
      c = f1((half[e] * (a + b)) / 2);
    return (
      A.path(
        `M${x(a, 0)} -208L${ys
          .slice(1)
          .map((y, j) => `${x(a, j + 1)} ${y}`)
          .join("L")}L${c} -48L${[5, 4, 3, 2, 1, 0].map((j) => `${x(b, j)} ${ys[j]}`).join("L")}Z`,
        [C.g2, C.w2, C.g, C.w3, C.g3][i],
      ) + A.path(`M${x(a, e)} -54L${c} -48L${x(b, e)} -54V-63H${x(a, e)}Z`, i % 2 ? C.vw : C.vg)
    );
  };
  return (
    A.path("M-3 0V-60H3V0Z", C.pole) +
    A.path("M-1.5 -208V-215H1.5V-208Z", C.pole) +
    part(
      "umbrella",
      [0, 1, 2, 3, 4].map(fold).join("") +
        patchOn(
          A,
          C,
          [
            [-8, -151],
            [7.5, -153],
            [9.5, -127],
            [-9.5, -125],
          ],
          s2,
          w,
        ),
    ) +
    part(
      "towel",
      A.path("M14 -108L42 -102V-82H30V-64H15Z", C.towel) +
        A.path("M19 -107L23 -106V-64H19ZM33 -104L37 -103V-82H33Z", C.towel2) +
        A.path("M-20 -110Q0 -103 20 -111L19 -93Q0 -86 -19 -92Z", C.towel) +
        A.path("M-12 -108L-7 -107V-89.5L-12 -90.5ZM2 -106.5H7V-89.5H2Z", C.towel2) +
        A.path("M12 -111L23 -109L24 -93L13 -91Z", C.stitch),
    )
  );
};
const oranges = (A, C) => {
  const o = (x, y) =>
    A.el(x, y, 7.5, 7.3, C.orange) +
    A.path(
      `M${x - 6.5} ${y + 3}Q${x + 2} ${y + 3} ${x + 7.3} ${y - 2}Q${x + 6.5} ${y + 7.3} ${x} ${y + 7.3}Q${x - 4.5} ${y + 7.3} ${x - 6.5} ${y + 3}Z`,
      C.orange2,
    ) +
    A.path(`M${x - 2} ${y - 7}l4.5 -2.5l1.5 3Z`, C.leaf2);
  return part(
    "oranges",
    A.path("M-9 -54L-5 -40L5 -40L9 -54L2 -46H-2Z", C.bag2) +
      A.path("M-4 -42C-16 -36 -27 -20 -23 -4Q0 6 23 -4C27 -20 16 -36 4 -42Z", C.bag) +
      o(-12, -20) +
      o(4, -22) +
      o(-5, -31) +
      o(-14, -7) +
      o(1, -7) +
      o(14.5, -9) +
      A.path(
        "M-19 -8C-21 -18 -14 -29 -7 -35C-11 -26 -15 -18 -15 -7ZM17 -26C21 -21 22 -15 21 -9C18 -15 18 -20 17 -26Z",
        C.lid,
      ) +
      A.path("M-5 -40H5V-44H-5Z", C.cord),
  );
};
const CLOTH = [
  [
    [2, -50],
    [3, -38],
    [-4, -12],
  ],
  [
    [19, -58],
    [20, -37],
    [14, -7],
  ],
  [
    [36, -56],
    [35, -39],
    [37, -14],
  ],
  [
    [52, -62],
    [53, -37],
    [50, -8],
  ],
  [
    [64, -82],
    [68, -40],
    [71, -15],
  ],
  [
    [78, -95],
    [85, -38],
    [86, -8],
  ],
  [
    [95, -93],
    [99, -41],
    [105, -14],
  ],
  [
    [112, -95],
    [117, -39],
    [120, -8],
  ],
  [
    [130, -90],
    [132, -42],
    [140, -13],
  ],
  [
    [150, -92],
    [150, -41],
    [158, -9],
  ],
].map((L) => L.map(([x, y]) => [x, y - x * 0.1 * (1 + y / 115)]));
const half3 = (a, b) => `${f1(a[0])} ${f1((a[1] + b[1]) / 2)}`;
const sag = (a, b, d) => `${f1((a[0] + b[0]) / 2)} ${f1((a[1] + b[1]) / 2 + d)}`;
const down = ([t, c, b]) => `Q${half3(t, c)} ${s2(c)}Q${half3(c, b)} ${s2(b)}`;
const up = ([t, c, b]) => `Q${half3(c, b)} ${s2(c)}Q${half3(t, c)} ${s2(t)}`;
const cloth = (A, C, w) => {
  return (
    [6, 92, 138]
      .map((x) => A.path(`M${x} ${f1(-x * 0.1)}V-22H${x + 4}V${f1(-x * 0.1)}Z`, C.steel3))
      .join("") +
    `<g transform="translate(62 -6)">${A.stroke("M-21 -22a21 21 0 0 0 42 0", C.tyre, 6)}${A.stroke("M0 -22V-3M0 -22L-15 -7M0 -22L15 -7", C.steel3, 2)}</g>` +
    A.path("M66 -82V-101L165 -113V-90Z", C.off) +
    A.path("M66 -101L165 -113V-110L69 -98.500V-82H66Z", C.steel3) +
    A.path(`M-13 -57Q-14 -34 -19 -17L-12 -13L${s2(CLOTH[0][2])}${up(CLOTH[0])}Z`, C.tarp3) +
    A.path("M-5 -53.500L-10 -55.500Q-10 -34 -15 -15L-9 -13Q-5 -34 -5 -53.500Z", C.tarp4) +
    CLOTH.slice(0, 9)
      .map((a, i) => {
        const b = CLOTH[i + 1],
          n = (j, t) => between(a[j], b[j], t);
        return (
          A.path(
            `M${s2(a[0])}Q${sag(a[0], b[0], 2)} ${s2(b[0])}${down(b)}Q${sag(a[2], b[2], 5)} ${s2(a[2])}${up(a)}Z`,
            i % 2 ? C.tarp2 : C.tarp,
          ) +
          A.path(
            `M${s2(a[0])}${down(a)}L${s2(n(2, 0.42))}Q${half3(n(1, 0.3), n(2, 0.42))} ${s2(n(1, 0.22))}Z`,
            i % 2 ? C.tarp4 : C.tarp3,
          )
        );
      })
      .join("") +
    A.stroke(
      `M-14 -43L${s2(CLOTH[0][1])}${CLOTH.slice(1)
        .map((a, i) => `Q${sag(CLOTH[i][1], a[1], i % 2 ? -2 : 3)} ${s2(a[1])}`)
        .join("")}`,
      C.cord,
      w,
    ) +
    `<g transform="translate(36 -42) scale(.72) translate(0 42)">${oranges(A, C)}</g>`
  );
};
const closed = ({ C, dark, wide, W, H }) => {
  const A = kit(
      wide
        ? { k: 72, ox: 232, oy: 46, eye: 1.5, yaw: 20, dist: 5.6, ref: [0.8, -1.4] }
        : { k: 48, ox: 104, oy: 30, eye: 1.5, yaw: 20, dist: 5.6, ref: [0.8, -1.4] },
    ),
    w = wide ? 1.4 : 1.1,
    S = C.shade,
    x0 = 0.35;
  const day = {
    ...C,
    ...(dark
      ? {
          g: "#22a084",
          g2: "#157d70",
          g3: "#35b08f",
          w2: "#e6c3a8",
          w3: "#fff0cf",
          vg: "#0f5f5c",
          vw: "#dbb295",
          pole: "#c9a9a6",
        }
      : {}),
  };
  const lampX = wide ? 236 : 104,
    lampY = wide ? 30 : 20,
    base = A.P([0.3, 0, 0])[1],
    cone = (r, a, b, c) =>
      A.path(
        `M${f1(lampX - r)} ${lampY}L${f1(lampX - a)} ${H}H${f1(lampX + b)}L${f1(lampX + r)} ${lampY}Z`,
        c,
      ),
    u = wide ? 1 : 0.7;
  const foot = f1((A.P([1.9, 0, -0.3])[1] - lampY) / u),
    lamp = `<g transform="translate(${lampX} ${lampY}) scale(${u})">${A.path(`M66 -50H80V${foot}H66Z`, C.post)}${A.path(`M74 -50H80V${foot}H74Z`, C.post2)}${A.stroke("M0 -12C0 -28 12 -26 30 -24S55 -20 67 -16", C.k, 4)}${A.stroke("M50 -20L67 -4", C.k, 2.5)}${A.path("M64.500 -24H70V1H64.500Z", C.k1)}${A.path("M-11 0H11C11 7 6 10 0 10S-11 7 -11 0Z", dark ? "#fff6d8" : C.steel2)}${A.path("M-21 1C-21 -10 -11 -16 0 -16S21 -10 21 1Z", C.k)}${A.path("M-21 1C-21 -10 -11 -16 0 -16C-8 -12 -13 -6 -13 1Z", C.k1)}</g>`;
  const piles = wide ? [[-0.66, -0.72, 5]] : [[-0.92, -1.8, 4]];
  return (
    street(A, C, W, H, {
      gap: wide ? 0.12 : 0.16,
      X1: 3.2,
      back: dark
        ? cone(20 * u, 168 * u, 130 * u, C.l1) + cone(13 * u, 100 * u, 90 * u, C.l2)
        : A.path(wide ? "M0 0H150L0 58Z" : "M0 0H62L0 26Z", C.wall2),
      floorLight: dark
        ? A.path(
            `M${f1(lampX - 176 * u)} ${H}Q${f1(lampX - 150 * u)} ${f1(base + 4)} ${f1(lampX - 60 * u)} ${f1(base)}H${f1(lampX + 110 * u)}L${W} ${H}Z`,
            C.wl2,
          )
        : "",
    }) +
    shadow(
      C,
      dark ? 0.42 : 0.3,
      A.poly(
        [
          [x0, 0, -1.85],
          [2.4, 0, -1.85],
          [2.4, 0, -1.2],
          [x0 + 0.6, 0, -0.1],
          [x0 - 1, 0, -0.1],
        ],
        S,
      ) +
        (dark
          ? ""
          : A.poly(
              [
                [0, 0, -0.5],
                [0.05, 0, -0.5],
                [-0.24, 0, 0],
                [-0.24, 0.36, 0],
                [-0.02, 0.36, 0],
                [-0.1, 1.1, 0],
                [-0.27, 1.82, 0],
                [-0.44, 1.1, 0],
                [-0.52, 0.36, 0],
                [-0.3, 0.36, 0],
                [-0.3, 0, 0],
              ],
              S,
            ) +
            piles
              .map(([x, z]) =>
                A.poly(
                  [
                    [x - 0.2, 0, z - 0.1],
                    [x + 0.2, 0, z - 0.1],
                    [x - 0.5, 0, z + 1.05],
                    [x - 0.85, 0, z + 1.05],
                  ],
                  S,
                ),
              )
              .join("")),
    ) +
    lamp +
    A.go([0.02, 0, -0.5], stand(A, C) + folded(A, day, w / (wide ? 0.7 : 0.46)), 0, 0.96) +
    piles.map((q) => pile(A, C, ...q)).join("") +
    A.go([x0, 0, -1.85], cloth(A, C, 2), 0, 1.39)
  );
};

// rain: it has just stopped. The umbrella leaks at its patch, and the street goes away to the first light
const tear = (x, y, s) =>
  `M${f1(x)} ${f1(y - 3 * s)}Q${f1(x + 2.2 * s)} ${f1(y + 0.6 * s)} ${f1(x)} ${f1(y + 1.8 * s)}Q${f1(x - 2.2 * s)} ${f1(y + 0.6 * s)} ${f1(x)} ${f1(y - 3 * s)}Z`;
const rain = ({ C: B, dark, wide, W, H }) => {
  const C = {
    ...B,
    ...(dark
      ? {
          wall: "#552a58",
          rib: "#733d62",
          walk: "#4c366c",
          slab: "#5d467f",
          haze: "#8a4f80",
          bk: "#e06a55",
          bk2: "#ba4f48",
          bk3: "#f6967f",
          road: "#46306a",
          sky: "#2b3c72",
          glow: "#5f4380",
          glow2: "#a5557c",
          kerb: "#a5688a",
          pud: "#35508c",
          far: ["#4a3a78", "#5d4078", "#3d5488"],
          win: "#ffdf9a",
          mast: "#a9708e",
          beam: ["#ffe6ae", "#f3c493", "#c9948a", "#8d7690"],
          lit: "#fff3cf",
          halo: "#93587f",
          seam: "#6a3f66",
          dry: "#85496a",
          dry2: "#c27a66",
          rg: "#2c7f88",
          rg2: "#1f5f72",
          rw: "#b795aa",
          rw2: "#9479a0",
        }
      : {
          wall: "#eda3a1",
          rib: "#dd8d92",
          walk: "#cdbac6",
          slab: "#dccdd6",
          haze: "#f3dcbd",
          bk: "#ef7860",
          bk2: "#d25c4d",
          bk3: "#fba48f",
          road: "#b9abbf",
          sky: "#afd0db",
          glow: "#fbdcb4",
          glow2: "#fff5d4",
          kerb: "#e6dbdc",
          pud: "#c6e0ea",
          beam: ["#e3ede4"],
          lit: "#f4f8f4",
          seam: "#d9bdb6",
          dry: "#f2d9c6",
          rg: "#74c6b8",
          rg2: "#4ba399",
          rw: "#f4f5ec",
          rw2: "#dfe2da",
          far: ["#dbe8e2", "#f3dfcf", "#c6dcdd"],
          win: "#8fb4c0",
          mast: "#7a86a0",
        }),
  };
  const A = kit(
      wide
        ? { k: 66.7, ox: 242, oy: 47, eye: 1.25, yaw: -58.5, dist: 4.4, ref: [0, -1.6] }
        : { k: 47, ox: 112, oy: 30, eye: 1.25, yaw: -64.5, dist: 4.4, ref: [0, -1.6] },
    ),
    w = wide ? 1.6 : 1.2,
    S = C.shade,
    q = wide ? 1 : 0.68;
  const V = A.P([-1e6, 1.25, 0]),
    [vx, vy] = V,
    far = A.P([-30, 0, 0]),
    right = (far[1] - vy) / (far[0] - vx),
    left = 0.364,
    low = 0.25;
  const at = (x, h) => [
      vx + x * q,
      vy + Math.abs(x) * q * (x < 0 ? (h ? left * (1 - h / 1.25) : low) : right * (1 - h / 1.25)),
    ],
    quad = (a, b, lo2, hi2, c) =>
      A.path(`M${s2(at(a, lo2))}L${s2(at(a, hi2))}L${s2(at(b, hi2))}L${s2(at(b, lo2))}Z`, c);
  const panes = wide
    ? [
        [-57, 8, 1.8, 2.7],
        [-46, 6, 1.8, 2.7],
        [37, 5, 1.9, 2.8],
        [47, 6, 1.9, 2.8],
      ]
    : [
        [37, 5, 1.9, 2.8],
        [47, 6, 1.9, 2.8],
      ];
  const streak = (x, size, L2) =>
    L2.map(([y, h, c, d = 0, k = 1]) => {
      const b = size * k;
      return A.path(
        `M${f1(vx + (x + d - b) * q)} ${f1(vy + y * q)}q${f1(b * 0.5 * q)} ${f1(-q)} ${f1(b * q)} 0t${f1(b * q)} 0v${f1(h * q)}q${f1(-b * 0.5 * q)} ${f1(q)} ${f1(-b * q)} 0t${f1(-b * q)} 0Z`,
        C.beam[dark ? c : 0],
      );
    }).join("");
  const sky =
    `<rect width="${W}" height="${H}" fill="${C.sky}"/>` +
    A.el(vx + 4 * q, vy, 62 * q, 46 * q, C.glow) +
    A.el(vx + 4 * q, vy, 34 * q, 24 * q, C.glow2);
  const houses =
    quad(-18, -36, 0, 2.6, C.far[2]) +
    quad(-36, -58, 0, 4.4, C.far[1]) +
    quad(-58, -130, 0, 3.3, C.far[0]) +
    quad(30, 58, 0, 3.8, C.far[2]) +
    quad(58, 92, 0, 2.7, C.far[1]) +
    panes.map(([x, b, lo3, hi3]) => quad(x, x + b, lo3, hi3, C.win)).join("");
  const wall =
    A.poly(
      [
        [-6.3, 0, 0],
        [-6.3, 6, 0],
        [3, 6, 0],
        [3, 0, 0],
      ],
      C.post,
    ) +
    A.poly(
      [
        [-5.7, 0, 0],
        [-5.7, 6, 0],
        [3, 6, 0],
        [3, 0, 0],
      ],
      C.wall,
    );
  const ribs = A.lines(
    Array.from({ length: wide ? 14 : 8 }, (_, i) => [
      [-5.7, 0.15 + i * (wide ? 0.2 : 0.32), 0],
      [3, 0.15 + i * (wide ? 0.2 : 0.32), 0],
    ]),
    C.rib,
    1,
  );
  const K = A.P([-1, 0, -3.2]),
    kx = vx + ((K[0] - vx) * (H - vy)) / (K[1] - vy),
    L = at(-vx / q, 0),
    Z = at((W - vx) / q, 0);
  const floor =
    A.path(`M${s2(L)}L${s2(V)}L${s2(Z)}V${H}H0Z`, C.walk) +
    A.path(`M${s2(L)}L${s2(V)}L${f1(kx)} ${H}H0Z`, C.road) +
    A.path(`M${s2(V)}L${f1(kx)} ${H}H${f1(kx + 9 * q)}Z`, C.kerb);
  // the far pavement with its kerb, and the joints of the near one, which run on under the umbrella
  const onRoad = (html) => `<g transform="translate(${f1(vx)} ${f1(vy)}) scale(${q})">${html}</g>`;
  const joints = A.lines(
    [-0.75, -1.5, -2.25]
      .map((z) => [
        [-9, 0, z],
        [2.6, 0, z],
      ])
      .concat(
        (wide ? [-6, -4.8, -3.6, -2.6, -1.85, -1.1, -0.35, 0.4, 1.15] : [-4, -2.6, -1.1, 0.4]).map(
          (x) => [
            [x, 0, 0],
            [x, 0, -3.05],
          ],
        ),
      ),
    C.slab,
    1,
  );
  const puddles =
    joints +
    onRoad(
      A.path("M-18.5 -5H-9V-9H4V-6H15V-10H30.5V8.3L19 5.2H-18.5Z", C.haze) +
        A.path("M-18 5L-75 18.75V30L-18 7.2Z", C.walk) +
        A.path("M-18 7.2L-75 30V32.4L-18 7.9Z", C.kerb) +
        A.path(
          "M-75 31C-62 26 -46 21 -39 24C-34 28 -42 32 -40 38C-38 45 -24 45 -14 46C-2 45 14 49 9 55C4 60 -6 57 -12 60C-20 64 -34 61 -44 57C-54 53 -60 51 -75 52ZM-14 31C-14 27 -4 28 2 27C10 27 15 30 10 33C5 36 -2 33 -5 35.5C-10 37 -14 35 -14 31ZM-8 18C-8 15.5 3 15.5 5 17.5C7 20 0 21 -3 20.5C-6 20.5 -8 20 -8 18ZM-75 80C-50 74 -38 79 -22 77C-6 75 8 80 6 86C5 91 24 89 32 96C38 103 22 106 16 109C12 112 18 118 12 124H-75ZM28 18.5C32 15 52 17 59 20C68 23 70 27 63 29.5C59 31 64 36 56 38.5C48 41 35 40 30 36.5C26 33 20 33 19 29C18 25 25 25 25 22C25 20 26 19.5 28 18.5Z",
          C.pud,
        ),
    );
  // the light of the sun or of the street lamp lies only in the puddles
  const glow =
    (dark ? A.el(vx - 2 * q, vy + 23 * q, 18 * q, 4 * q, C.halo) : "") +
    (!dark
      ? ""
      : streak(-2, 2.6, [
          [17, 2, 0],
          [28.5, 5, 0, 0.4, 1.1],
          [47.5, 4.5, 1, -0.6, 1.7],
          [54, 2.4, 1, 0.8, 1.8],
          [79.5, 7, 1, -0.8, 2.1],
          [89, 5, 2, 0.9, 2.5],
          [96.5, 3.5, 2, -0.9, 2.8],
          [102.5, 2, 3, 0.9, 3],
        ])) +
    (dark && wide
      ? panes
          .map(([x, b]) => {
            const y = Math.abs(x + b / 2) * (x < 0 ? 0.46 : right) + 2;
            return streak(x + b / 2, b / 2, [
              [y, 8.5, 0],
              [y + 10, 5, 1, 0.4],
              [y + 16.5, 3, 2, -0.3],
              [y + 21, 1.6, 3, 0.3],
            ]);
          })
          .join("")
      : "");
  const pole = `<g transform="translate(${f1(vx)} ${f1(vy)}) scale(${q})">${A.stroke("M-35 12V-70", C.mast, 3.4)}${A.stroke("M-46 -36H-24M-44 -29H-26", C.mast, 2)}${A.stroke("M-90 -62Q-60 -38 -45 -37Q-10 -14 31 -18M-90 -50Q-56 -30 -27 -30Q0 -14 31 -14M-25 -37Q30 -22 120 -60", C.ink, 1.1)}${A.stroke("M21 23V-34Q21 -44 1 -43", C.mast, 2.4)}${A.path("M-11 -41Q-3 -49 5 -41Z", C.ink)}${A.path("M-9 -41H3Q2 -35 -3 -35T-9 -41Z", C.lit)}</g>`;
  const U = umbrella(A, C, {
      hub: [0, 1.7, -1.6],
      rad: 1.6,
      tilt: 0.34,
      lean: 0.04,
      w,
      size: 0.15,
      tall: 0.95,
      seam: 0.66,
      spin: 0.3,
    }),
    leak = U.leak,
    drip = A.P(leak)[0],
    e = A.flat([leak[0], 0.42, leak[2]]);
  // a plastic bucket with its wire handle down
  const bucket =
    A.path("M-22 -38L-16.5 -2Q0 7 16.5 -2L22 -38Z", C.bk) +
    A.path("M-22 -38L-16.5 -2Q-13 .5 -8.5 1.6L-12.5 -38Z", C.bk2) +
    A.path("M13 -36L10 1.2L13 .2L17 -36Z", C.bk3) +
    A.path(`M-24 -38V-34Q0 ${f1(-34 + 42 * e)} 24 -34V-38Z`, C.bk2) +
    A.el(0, -38, 24, 24 * e, C.bk3) +
    A.el(0, -37.6, 21, 21 * e, C.bk2) +
    A.el(0, -36.8, 19.8, 19 * e, C.water) +
    A.el(0, -36.8, 12, 12 * e, C.drop) +
    A.el(0, -36.8, 9.8, 9.8 * e, C.water) +
    A.el(0, -36.8, 4.5, 4.5 * e, C.drop) +
    A.stroke("M-23.5 -35C-22 -9 22 -9 23.5 -35", C.ink, 1.8) +
    A.path("M-6 -17.5H6V-13.5H-6Z", C.lid) +
    A.path("M-25.5 -37h4v5h-4ZM21.5 -37h4v5h-4Z", C.ink);
  // everything in px of the wide picture; the tile takes it smaller
  const fit = (html) =>
    wide ? html : `<g transform="translate(-58.6 -3.1) scale(.705)">${html}</g>`;
  const mirror = fit(
    A.path(
      "M112 150C116 143 130 146 142 143C160 140 200 146 240 142H350V175H112C118 166 106 158 112 150Z",
      C.pud,
    ),
  );
  // dry is what the umbrella covers: its own ten corners on the ground, a little smaller
  const pts = hull(U.ring.map(([x, , z]) => [x * 0.8, -1.6 + (z + 1.6) * 0.8])),
    onFloor = ([x, z]) => A.s3([x, 0, z]);
  const chord = (k, c) => {
    const o = pts.flatMap((a, i) => {
      const b = pts[(i + 1) % pts.length];
      return (a[k] - c) * (b[k] - c) < 0 ? [between(a, b, (c - a[k]) / (b[k] - a[k]))] : [];
    });
    return o.length === 2 ? [o.map(([x, z]) => [x, 0, z])] : [];
  };
  const dry =
    A.path(
      `M${onFloor(pts[0])}${pts
        .map((a, i) => {
          const b = pts[(i + 1) % pts.length],
            d = between(a, b, 0.4 + (i % 3) * 0.1),
            g = i % 2 ? 1.05 : 0.95;
          return `Q${onFloor([d[0] * g, -1.6 + (d[1] + 1.6) * g])} ${onFloor(b)}`;
        })
        .join("")}Z`,
      C.dry,
    ) +
    (dark ? fit(A.el(246, 132, 70, 18, C.dry2)) : "") +
    A.lines(
      [-0.75, -1.5, -2.25]
        .flatMap((z) => chord(1, z))
        .concat((wide ? [-1.1, -0.35, 0.4, 1.15] : [-1.1, 0.4]).flatMap((x) => chord(0, x))),
      C.seam,
      1,
    );
  const T = A.P([0.1, 0.9, -0.2]),
    m = A.m([0.1, 0.9, -0.2]),
    px = wide ? 0.03 : 0.1,
    xa = 0.1,
    x1 = 1.45,
    zf = -1.3,
    zb = -0.7,
    lo = 0.62,
    hi = 1.06;
  // the cover of the cart lies on its roof in one broad fold, tied flat with its cord
  const n = 5,
    xs = (i) => xa + 0.05 + (i * (x1 - xa - 0.03)) / n,
    z2 = zf - 0.08,
    side = (x, a, b, c) =>
      A.poly(
        [
          [x, a, z2],
          [x, b, z2],
          [x, b, zb],
          [x, a, zb],
        ],
        c,
      );
  const cover =
    Array.from({ length: n }, (_, i) =>
      [
        [1.3, 0.93, C.tarp, C.tarp2],
        [0.93, 0.875, C.tarp3, C.tarp4],
      ]
        .map(([a, b, ...c]) =>
          A.poly(
            [
              [xs(i), a, z2],
              [xs(i + 1), a, z2],
              [xs(i + 1), b, z2],
              [xs(i), b, z2],
            ],
            c[i % 2],
          ),
        )
        .join(""),
    ).join("") +
    side(xs(n), 1.3, 0.875, C.tarp3) +
    side(xs(n), 1.02, 0.99, C.tarp4) +
    A.lines(
      [0.42, 1.08].map((x) => [
        [x, 1.3, z2],
        [x, 0.875, z2],
      ]),
      C.cord,
      wide ? 2.4 : 1.8,
    );
  const cart =
    A.go([0.95, 0, -1.1], wheel(A, C)) +
    A.box(xa + 0.1, xa + 0.05, 0, 0.3, zf, zf + 0.05, C.steel3, C.st0) +
    A.box(x1, xa, 0.17, lo, zf, zb, C.steel, C.steel3, C.top) +
    A.box(x1 - 0.04, xa + 0.12, lo, hi, zf + 0.05, zb - 0.05, C.glass, C.glass2) +
    A.go(
      [0.5, lo + 0.01, zf + 0.1],
      A.path("M-15 0C-19 -10 -10 -12 -9 -16C-4 -23 3 -20 5 -16C13 -18 18 -8 14 0Z", C.leaf) +
        A.path("M-15 0C-16 -6 -8 -8 -4 -3C0 -10 8 -10 14 0Z", C.leaf2),
    ) +
    A.go(
      [0.98, lo + 0.01, zf + 0.1],
      A.el(-8, -6, 7, 6, C.lime) + A.el(5, -7, 6, 7.5, C.egg) + A.el(18, -7, 6, 7.5, C.egg),
    ) +
    A.lines(
      [
        [
          [xa + 0.12, lo, zf + 0.05],
          [xa + 0.12, hi, zf + 0.05],
        ],
      ],
      C.steel3,
      1.2,
    ) +
    hang(A, C, (u, v) => [xa + 0.1 + 0.86 * u, 0.56 - 0.5 * v, zf - 0.03], 0.5) +
    part(
      "lamp",
      A.lines(
        [
          [
            [xa + 0.2, 0.862, zf],
            [x1 - 0.1, 0.862, zf],
          ],
        ],
        C.tube,
        wide ? 2.6 : 1.9,
      ),
    ) +
    cover;
  return (
    sky +
    houses +
    wall +
    (dark
      ? A.el(T[0] - 34 * q, T[1] + 4 * q, 1.35 * m, 0.8 * m, C.l1) +
        A.el(T[0] - 26 * q, T[1] + 4 * q, 0.85 * m, 0.5 * m, C.l2)
      : "") +
    ribs +
    floor +
    puddles +
    glow +
    pole +
    mirror +
    dry +
    shadow(
      C,
      0.28,
      A.poly(
        [
          [x1, 0, zf],
          [xa, 0, zf],
          [xa - 0.6, 0, zb + 0.3],
          [x1, 0, zb + 0.3],
        ],
        S,
      ) +
        A.poly(
          [
            [leak[0] - 0.2, 0, leak[2] - 0.2],
            [leak[0] + 0.2, 0, leak[2] - 0.2],
            [leak[0] - 0.2, 0, leak[2] + 0.5],
            [leak[0] - 0.6, 0, leak[2] + 0.5],
          ],
          S,
        ),
    ) +
    A.go([px, 0, -1.6], stand(A, C)) +
    A.lines(
      [
        [
          [px, 0.1, -1.6],
          [px, 1.8, -1.6],
        ],
      ],
      C.pole,
      wide ? 5 : 3.6,
    ) +
    cart +
    U.svg +
    A.go([leak[0], 0, leak[2]], bucket, 0, wide ? 1.1 : 1.2) +
    part("drop", A.path(tear(drip, A.P([leak[0], 0.8, leak[2]])[1], wide ? 4.4 : 3.5), C.drop)) +
    A.path(
      U.panels
        .slice(0, -1)
        .flatMap(([a, b]) =>
          (wide ? [0.3, 0.78] : [0.45]).map((t) => {
            const d = A.P(between(a, b, t));
            return Math.abs(d[0] - drip) < 26 * q || d[0] > drip + 60 * q
              ? ""
              : tear(d[0], d[1] + (wide ? 3.4 : 2.8), (wide ? 1.3 : 1.1) * (t < 0.5 ? 1 : 0.75));
          }),
        )
        .join(""),
      C.drop,
    )
  );
};

const SCENES = { stall, dinner, closed, rain, salt };
export default {
  names: Object.keys(SCENES),
  draw: ({ name, format, theme }) => {
    const wide = format === "wide",
      W = wide ? 342 : 164,
      H = wide ? 168 : 112;
    return `<svg viewBox="0 0 ${W} ${H}">${SCENES[name]({ C: COL[theme], dark: theme === "dark", wide, W, H })}</svg>`;
  },
};
