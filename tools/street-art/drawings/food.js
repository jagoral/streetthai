// Bowls and dishes: nine pictures at one table.

// The shared kit of all nine food pictures: short names for shapes, the colours, and the place (wall, lamp, light, table).
const f1 = (v) => +v.toFixed(1);
const pt = (p) => `${f1(p[0])} ${f1(p[1])}`;
const fill = (d, c) => `<path d="${d}" fill="${c}"/>`;
const oval = (x, y, rx, ry, c, a) =>
  `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${c}"${a ? ` transform="rotate(${a} ${f1(x)} ${f1(y)})"` : ""}/>`;
const part = (name, html, move = "") =>
  `<g data-part="${name}"${move ? ` transform="${move}"` : ""}>${html}</g>`;
const COLOURS = {
  light: {
    wall: "#9fd2da",
    l1: "#c5e5d9",
    l2: "#f0f2cb",
    table: "#e8a678",
    pool: "#f6c995",
    cast: "#c98561",
    line: "#dff1ee",
    lamp: "#2d4f74",
    lit: "#4a7099",
    glow: "#fffbe6",
    rim: "#a9c3e6",
    bowl: "#5f8cc4",
    bowlLow: "#4874ab",
    bowlDeep: "#3f6799",
    inside: "#7ba0d0",
    ringBowl: "#dbe8f5",
    red: "#e5382c",
    redFar: "#d23029",
    redLow: "#b02428",
    redHigh: "#ff8a6c",
    stalk: "#6d9b35",
    prawn: "#ffd3b8",
    prawnLow: "#f3ae8c",
    stripe: "#f5835f",
    tail: "#e4684c",
    tailHigh: "#f9a382",
    cap: "#d09a68",
    capLow: "#b57f50",
    capHigh: "#ecc79c",
    gill: "#a87650",
    stem: "#fff1da",
    stemLow: "#ecd2ae",
    leaf: "#6fae3f",
    leafLow: "#4d8a2c",
    leafHigh: "#95cb58",
    glass: "#cfe9ea",
    side: "#7fb3c4",
    edge: "#f2fbf9",
    water: "#6fbfe0",
    waterLow: "#53a8cf",
    ice: "#ffffff",
    iceLow: "#b2daea",
    iceDeep: "#7dbad6",
    shine: "#ffffff",
  },
  dark: {
    wall: "#173e55",
    l1: "#1f5266",
    l2: "#386a6e",
    table: "#8f5644",
    pool: "#bd7c58",
    cast: "#6b3c39",
    line: "#28566b",
    lamp: "#0f2639",
    lit: "#2f5c7c",
    glow: "#fff0b8",
    rim: "#96b4dc",
    bowl: "#5380ba",
    bowlLow: "#3c659c",
    bowlDeep: "#335888",
    inside: "#658dc2",
    ringBowl: "#c3d6ec",
    red: "#ea4635",
    redFar: "#de4234",
    redLow: "#a5242b",
    redHigh: "#ff8068",
    stalk: "#86b145",
    prawn: "#ffdac2",
    prawnLow: "#efae8f",
    stripe: "#f59273",
    tail: "#e87557",
    tailHigh: "#fbb093",
    cap: "#cf9a6a",
    capLow: "#ad774d",
    capHigh: "#ecc8a0",
    gill: "#8f6045",
    stem: "#fbecd4",
    stemLow: "#dfc4a2",
    leaf: "#73ad42",
    leafLow: "#4c862f",
    leafHigh: "#a2cf5f",
    glass: "#2f6072",
    side: "#7aa9b5",
    edge: "#bfdde0",
    water: "#4c9dc4",
    waterLow: "#3984ab",
    ice: "#eef8fb",
    iceLow: "#9ecbdc",
    iceDeep: "#649fb9",
    shine: "#a8cfd6",
  },
};
// We look down on the table a little: a round rim of half width rx has the half height rx * TILT.
const TILT = 0.4;
// T: where the table meets the wall. lamp: x, y, half width. At 44 px there is only its light, because lamp and light together read as a bottle there.
const VIEW = {
  104: { H: 88, T: 45, lamp: [30, 7, 12] },
  72: { H: 64, T: 33, lamp: [22, 5, 9.5] },
  44: { H: 40, T: 20.5, lamp: [13, -7, 6.5], dark: 1 },
};
const svg = (W, H, html) => `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${html}</svg>`;
// the place, with your things on the table. Shadows fall to the right, away from the lamp, in C.cast
const place = (C, W, html) => {
  const {
    H,
    T,
    lamp: [x, y, w],
    dark,
  } = VIEW[W];
  const cone = (a, b) =>
    `M${f1(x - a)} ${y}Q${f1(x - a - (b - a) * 0.35)} ${f1(T * 0.5)} ${f1(x - b)} ${T}H${f1(x + b)}Q${f1(x + a + (b - a) * 0.35)} ${f1(T * 0.5)} ${f1(x + a)} ${y}Z`;
  const lamp =
    fill(
      `M${f1(x - w * 0.5)} ${y - 0.5}H${f1(x + w * 0.5)}C${f1(x + w * 0.4)} ${f1(y + w * 0.36)} ${f1(x - w * 0.4)} ${f1(y + w * 0.36)} ${f1(x - w * 0.5)} ${y - 0.5}Z`,
      C.glow,
    ) +
    fill(
      `M${x - w} ${y}C${x - w} ${f1(y - w * 0.9)} ${f1(x - w * 0.5)} ${f1(y - w * 1.1)} ${x} ${f1(y - w * 1.1)}S${x + w} ${f1(y - w * 0.9)} ${x + w} ${y}Z`,
      C.lamp,
    ) +
    fill(
      `M${x - w} ${y}C${x - w} ${f1(y - w * 0.9)} ${f1(x - w * 0.5)} ${f1(y - w * 1.1)} ${x} ${f1(y - w * 1.1)}C${f1(x - w * 0.5)} ${f1(y - w * 0.8)} ${f1(x - w * 0.6)} ${f1(y - w * 0.4)} ${f1(x - w * 0.6)} ${y}Z`,
      C.lit,
    );
  return svg(
    W,
    H,
    `<path d="M0 0H${W}V${H}H0Z" fill="${C.wall}"/>${part("light", fill(cone(w * 0.8, W * 0.56), C.l1) + fill(cone(w * 0.55, W * 0.36), C.l2))}<path d="M0 ${T}H${W}V${H}H0Z" fill="${C.table}"/>${oval(x + W * 0.1, T + (H - T) * 0.62, W * 0.56, (H - T) * 0.58, C.pool)}<path d="M0 ${f1(T - W * 0.014)}H${W}V${T}H0Z" fill="${C.line}"/>${dark ? "" : lamp}${html}`,
  );
};
const group = (x, y, k, html, a) =>
  `<g transform="translate(${f1(x)} ${f1(y)})${a ? ` rotate(${a})` : ""} scale(${k})">${html}</g>`;
// the bowl. broth is [edge, surface, light on it], or clear, a broth that is drawn already
const bowl = (C, [low, mid, high], drops, clear) =>
  oval(0, 0, 37, 14.8, C.rim) +
  oval(0, 0, 34, 13, C.inside) +
  part(
    "broth",
    clear ??
      oval(0, 1.8, 32.2, 11.2, low) +
        oval(0.6, 2.8, 30.4, 10, mid) +
        (drops.length ? fill("M28.5 5.5A30 9.6 0 0 1 9 11.6Q21 9.8 28.5 5.5Z", high) : "") +
        drops.map(([x, y, r]) => oval(x, y, r, r * 0.5, high)).join(""),
  ) +
  fill("M-15 22L-14 27.5A14 5.2 0 0 0 14 27.5L15 22Z", C.bowlLow) +
  fill(
    "M-37 0A37 14.8 0 0 0 37 0C36.5 13 26 21.5 15 24.2A42 42 0 0 1 -15 24.2C-26 21.5 -36.5 13 -37 0Z",
    C.bowl,
  ) +
  fill(
    "M37 0C36.5 13 26 21.5 15 24.2Q10 26.2 3 26.8C17 22 25 16 27 10.1A37 14.8 0 0 0 37 0Z",
    C.bowlLow,
  ) +
  fill("M-37 0A37 14.8 0 0 0 37 0L36.7 2.6A37 15.4 0 0 1 -36.7 2.6Z", C.bowlDeep) +
  fill("M-35.9 6.2A37 15.6 0 0 0 35.9 6.2L34.9 8.6A37 15.6 0 0 1 -34.9 8.6Z", C.ringBowl);
const way = (a, b) => {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    l = Math.hypot(x, y);
  return [x / l, y / l];
};
// a chili: long, thin, bent. P is its stem end, two points that bend it, and its tip; r is half its thickness
const chili = (C, [P, r, s = 3.3]) => {
  const [A, B, D, E] = P;
  const d0 = way(A, B),
    d1 = way(A, D),
    d2 = way(B, E),
    off = (p, d, u) => [p[0] - d[1] * r * u, p[1] + d[0] * r * u],
    lit = 0.5 * d1[1] - d1[0] < 0 ? -1 : 1;
  const at = (t, u) => {
    const q = 1 - t,
      w = [q * q * q, 3 * q * q * t, 3 * q * t * t, t * t * t],
      m = [0, 1].map((i) => A[i] * w[0] + B[i] * w[1] + D[i] * w[2] + E[i] * w[3]);
    return off(m, t < 0.5 ? d1 : d2, u);
  };
  const back = (u, v, w) => `C${pt(off(D, d2, v))} ${pt(off(B, d1, u))} ${pt(off(A, d0, w))}Z`;
  const out = [A[0] - d0[0] * r, A[1] - d0[1] * r],
    end = [A[0] - d0[0] * r * s - d0[1] * r * lit, A[1] - d0[1] * r * s + d0[0] * r * lit];
  return (
    fill(
      `M${pt(off(A, d0, -0.85))}C${pt(off(B, d1, -1.25))} ${pt(off(D, d2, -1))} ${pt(E)}${back(1.25, 1, 0.85)}`,
      C.red,
    ) +
    fill(
      `M${pt(A)}C${pt(B)} ${pt(D)} ${pt(E)}${back(-1.25 * lit, -1 * lit, -0.85 * lit)}`,
      C.redLow,
    ) +
    fill(
      `M${pt(at(0.16, 0.5 * lit))}Q${pt(at(0.45, 0.95 * lit))} ${pt(at(0.76, 0.25 * lit))}Q${pt(at(0.45, 0.2 * lit))} ${pt(at(0.16, 0.5 * lit))}Z`,
      C.redHigh,
    ) +
    `<path d="M${pt(A)}Q${pt([A[0] - d0[0] * r * s * 0.67, A[1] - d0[1] * r * s * 0.67])} ${pt(end)}" stroke="${C.stalk}" stroke-width="${f1(r * 0.62)}" fill="none"/>` +
    fill(
      `M${pt(off(A, d0, 1.05))}Q${pt([out[0] - d0[0] * r * 0.6, out[1] - d0[1] * r * 0.6])} ${pt(off(A, d0, -1.05))}L${pt(at(0.08, -0.5))}L${pt(at(0.04, 0))}L${pt(at(0.08, 0.5))}Z`,
      C.stalk,
    )
  );
};
const through2 = (a, m, b) => `Q${pt([0, 1].map((i) => 2 * m[i] - (a[i] + b[i]) / 2))} ${pt(b)}`;
// ---- the clear soup: the wall of the bowl shows through it as a darker rim around a lighter middle, and what is under the surface is paler
const clearBroth = (S) => {
  const [wall, low, mid, floor, shine] = S.broth[0];
  return (
    oval(0, 1.8, 32.2, 11.2, S.line) +
    oval(0, 2.3, 31.7, 10.8, wall) +
    oval(0.5, 3, 28.4, 9.4, low) +
    oval(1, 3.6, 24.6, 7.9, mid) +
    oval(2, 4.2, 20, 6.2, floor) +
    fill("M30.5 3A31 10.6 0 0 1 12 11.8Q24 8.8 30.5 3Z", shine)
  );
};
// the glass: 0, 0 is the middle of its foot. level 1 is full, 0 is only ice
const glass = (C, S, w, h, level) => {
  const a = w * 0.4,
    b = w / 2,
    top = h * (0.1 + 0.74 * level),
    x = (y) => a + ((b - a) * y) / h - 0.9,
    c = w * 0.4;
  const ice = ([X, Y, t, far]) =>
    `<g transform="translate(${f1(X * w)} ${f1(-Y)}) rotate(${t}) scale(${f1(c / 7)})"><rect x="-3.5" y="-3.5" width="7" height="7" rx="1.5" fill="${far ? C.iceLow : C.ice}"/><path d="M-3.5 2C-1 2.6 1 1 1.5 -3.5H2A1.5 1.5 0 0 1 3.5 -2V2A1.5 1.5 0 0 1 2 3.5H-2A1.5 1.5 0 0 1 -3.5 2Z" fill="${far ? C.iceDeep : C.iceLow}"/></g>`;
  const heap = level
    ? [
        [0.16, top - c * 0.7, 24, 1],
        [-0.17, top - c * 0.2, -12],
        [0.16, top + c * 0.2 - c, 14],
      ]
    : [
        [0.16, c * 0.5, 8, 1],
        [-0.16, c * 0.45, -5],
        [0.02, c * 1.35, 30],
      ];
  return (
    fill(`M${-b} ${-h}L${f1(-a)} 0A${f1(a)} ${f1(a * TILT)} 0 0 0 ${f1(a)} 0L${b} ${-h}Z`, C.side) +
    fill(
      `M${f1(0.9 - b)} ${-h}L${f1(0.9 - a)} -.6A${f1(a)} ${f1(a * TILT)} 0 0 0 ${f1(a - 0.9)} -.6L${f1(b - 0.9)} ${-h}Z`,
      C.glass,
    ) +
    fill(
      `M${f1(-x(top))} ${f1(-top)}L${f1(-x(0))} -.6A${f1(a)} ${f1(a * TILT)} 0 0 0 ${f1(x(0))} -.6L${f1(x(top))} ${f1(-top)}Z`,
      S.waterLow,
    ) +
    oval(0, -top, x(top), x(top) * TILT, S.water) +
    heap.map(ice).join("") +
    fill(
      `M${f1(1.4 - b)} ${4 - h}L${f1(1.3 - a)} -2H${f1(2.4 - a)}L${f1(2.8 - b)} ${4 - h}Z`,
      C.shine,
    ) +
    `<ellipse cy="${-h}" rx="${f1(b - 0.5)}" ry="${f1(b * TILT)}" fill="${C.glass}" stroke="${C.edge}"/>`
  );
};
const table = (C, width, { at: [X, Y], k }, html, more = "") =>
  place(
    C,
    width,
    oval(X + 13 * k, Y + 27.5 * k, 30 * k, 10 * k, C.cast) +
      more +
      part("bowl", html, `translate(${X} ${Y}) scale(${k})`),
  );
const at2 = (L, i) => L[Math.max(0, Math.min(L.length - 1, i))];
const ctrl = (L, i, k) =>
  pt([0, 1].map((q) => at2(L, i)[q] + (k * (at2(L, i + 1)[q] - at2(L, i - 1)[q])) / 6));
// n noodles side by side: soft lines through the points P, each w thick, on one shaded band
const strands = (S, w, [P, n, tone = "noodle"]) => {
  const line = (u) => {
    const L = P.map((v, i) => {
      const a = at2(P, i - 1),
        b = at2(P, i + 1),
        x = b[0] - a[0],
        y = b[1] - a[1],
        l = Math.hypot(x, y);
      return [v[0] - (y / l) * u, v[1] + (x / l) * u];
    });
    return `M${pt(L[0])}${L.slice(1)
      .map((v, i) => `C${ctrl(L, i, 1)} ${ctrl(L, i + 1, -1)} ${pt(v)}`)
      .join("")}`;
  };
  const gap = w * 1.3;
  return `<path d="${line(0)}" stroke="${S.noodleLow}" stroke-width="${f1(n * gap + 0.5)}" stroke-linecap="butt" transform="translate(.3 .7)"/><path d="${Array.from({ length: n }, (_, m) => line((m - (n - 1) / 2) * gap)).join("")}" stroke="${S[tone]}" stroke-width="${w}"/>`;
};
const ball = (S, x, y, r) =>
  oval(x, y, r, r * 0.92, S.ballLow) +
  oval(x - r * 0.1, y - r * 0.14, r * 0.86, r * 0.76, S.ball) +
  oval(x - r * 0.36, y - r * 0.42, r * 0.26, r * 0.17, S.ballHigh, -30);
// a pork ball cut in half: its pale inside
const cutBall = (S, x, y, r) =>
  oval(x, y, r, r * 0.92, S.ballLow) +
  oval(x - r * 0.06, y - r * 0.12, r * 0.84, r * 0.7, S.ballIn) +
  oval(x - r * 0.16, y - r * 0.2, r * 0.5, r * 0.38, S.ballMid);
// half a mushroom with its cut side to us
const mushroom = (C, x, y, k, a) =>
  group(
    x,
    y,
    k,
    fill(
      "M-10 .2C-11 -6.5 -5.5 -11.6 0 -11.6S11 -6.5 10 .2C8 2.8 5 2.6 3.7 1.4C3.3 4 3.5 6 4 8.5H-4C-3.5 6 -3.3 4 -3.7 1.4C-5 2.6 -8 2.8 -10 .2Z",
      C.cap,
    ) +
      fill(
        "M-8.3 -.4C-9 -5.6 -4.8 -9.9 0 -9.9S9 -5.6 8.3 -.4C6.6 .8 4.4 .4 2.7 -1.8C2 2 2.2 6 2.7 8.5H-2.7C-2.2 6 -2 2 -2.7 -1.8C-4.4 .4 -6.6 .8 -8.3 -.4Z",
        C.stem,
      ) +
      fill(
        "M-7.6 -1.4Q-6 -4.4 -2.4 -4Q-4 -1.2 -7.6 -1.4ZM7.6 -1.4Q6 -4.4 2.4 -4Q4 -1.2 7.6 -1.4Z",
        C.cap,
      ),
    a,
  );
// the double leaf of the makrut lime: two leaves in one line
const limeLeaf = (C, x, y, k, a) =>
  group(
    x,
    y,
    k,
    fill(
      "M-10 0C-8 -4 -4 -4 -1.4 -.6C2 -5 8 -5.4 12 0C8 5.4 2 5 -1.4 .6C-4 4 -8 4 -10 0Z",
      C.leafLow,
    ) +
      fill("M-10 0C-8 -4 -4 -4 -1.4 -.6C2 -5 8 -5.4 12 0Z", C.leaf) +
      `<path d="M-12 0H11" stroke="${C.leafHigh}" stroke-width=".9"/>`,
    a,
  );
// a thick round slice of egg tofu, cut flat: lying on its cut side, and standing on its skin with the round face to us, its foot in the broth
const tofu = (S, x, y, k, a) =>
  group(
    x,
    y,
    k,
    fill("M-8 0V5.5A8 5 0 0 0 8 5.5V0Z", S.tofuMid) +
      fill("M8 0V5.5A8 5 0 0 1 2 10.4V3Z", S.tofuLow) +
      fill("M-8 4V5.5A8 5 0 0 0 8 5.5V3.4Q5 7.4 0 7.8Q-5.4 7.6 -8 4Z", S.tofuWet) +
      oval(0, 0, 8, 5, S.tofu),
    a,
  );
const coin = (S, x, y, k, a) =>
  group(
    x,
    y,
    k,
    fill("M0 -7.5L9 -9.1A4.6 7.2 0 0 1 9 5.3L0 7.5Z", S.tofuMid) +
      fill("M0 7.5L9 5.3A4.6 7.2 0 0 0 13.5 -3.6Q9 1.4 4 3.4Z", S.tofuLow) +
      oval(0, 0, 5.8, 7.5, S.tofu) +
      fill("M-5.3 3Q0 4.8 5.2 3L13.2 .6Q12 4.5 9 5.3L0 7.5Q-3.8 7.3 -5.3 3Z", S.tofuWet) +
      fill("M5.2 3L13.2 .6Q12 4.5 9 5.3L2.6 6.9Q4.6 5.6 5.2 3Z", S.tofuWetLow) +
      `<path d="M3.4 -7.3L9.4 -8.3" stroke="${S.tofu}" stroke-width=".8"/>`,
    a,
  );
const pork = (S, x, y, k, a) =>
  group(
    x,
    y,
    k,
    fill(
      "M-7 1C-8 -1.4 -7 -3.6 -5.2 -4.4C-4.4 -6.6 -2 -7 -.4 -6.4C2 -7.4 4.4 -6.2 5 -4.4C7 -3.4 7.6 -1 6.6 .8C7 3.4 5.2 5 3.4 5C1.6 6.6 -.8 6.2 -2 5.4C-4.4 6 -6 4.6 -6 3C-6.8 2.6 -7.2 1.8 -7 1Z",
      S.porkLow,
    ) +
      fill(
        "M-7 1C-8 -1.4 -7 -3.6 -5.2 -4.4C-4.4 -6.6 -2 -7 -.4 -6.4C2 -7.4 3.8 -6.4 4 -5C4.4 -3.4 3.4 -3 3.4 -1.4C3.2 .6 1.4 .2 .6 1.6C-.6 3 -2 2 -3.4 2.8C-4.8 3.4 -6.6 2.8 -7 1Z",
        S.pork,
      ) +
      oval(-2.6, -4, 2, 1.1, S.porkHigh, -18) +
      oval(-4.6, -0.8, 1.3, 0.9, S.porkHigh, 10),
    a,
  );
// a long piece of napa cabbage: a soft wavy blade that rests over the rim at the left, and a broad flat rib, half as wide as the leaf, that runs into the broth at the right
const cabbage = (S, x, y, k, a, few) =>
  group(
    x,
    y,
    k,
    fill(
      "M13.6 -4C11 -5 9 -7.6 6 -7.4C3.6 -9.8 .6 -7.6 -2 -9C-4.6 -10.8 -7 -8.2 -9.4 -8.8C-12.6 -9.4 -13.4 -6.4 -15.4 -5.2C-18 -4 -16.4 -1.4 -17.4 .4C-18 3 -15.4 4 -14.4 6C-12.4 8.6 -9.6 7 -7 8.8C-4.4 10 -2.4 7.8 .4 8.6C3.4 9.4 5 7 7.6 6.8C10.4 6.6 12 5 13.6 4.4Z",
      S.cabbageLow,
    ) +
      fill(
        "M14 -3.6C11 -3.6 8.6 -6 5.8 -5.8C3.6 -8 .8 -5.8 -1.8 -7.2C-4.6 -9 -6.6 -6.4 -9 -7C-11.6 -7.4 -12 -5 -13.8 -4C-16 -2.8 -14.4 -1 -15.4 .6C-16 2.4 -13.6 3 -12.8 4.6C-11 6.8 -9 5.2 -6.6 6.8C-4.4 8 -2.2 6 .4 6.8C3 7.4 4.8 5.4 7 5.2C10 5 12 3.8 14 3.6Z",
        S.cabbage,
      ) +
      `<path d="M-6 -3Q-7.4 -5 -10.4 -4.8M-6 3Q-7.4 5 -10 4.8M1.6 -4Q0 -6.2 -2.8 -6.2M1.6 4Q0 6 -2.4 5.9" stroke="${S.rib}" stroke-width=".9" fill="none"/>` +
      fill("M14 -4.5Q2 -4.9 -6 -3.2Q-12.6 -1.6 -13 0Q-12.6 1.4 -6 3.2Q2 5 14 4.5Z", S.rib) +
      fill("M14 1.5Q0 1.6 -13 0Q-12.6 1.4 -6 3.2Q2 5 14 4.5Z", S.ribLow) +
      (few
        ? ""
        : `<path d="M11 -2.7Q2 -3 -5 -1.9M11 -.8Q3 -1 -8 -.6M11 2.6Q3 3 -4 1.9" stroke="${S.cabbage}" stroke-width=".6" fill="none"/>`) +
      fill(
        "M9 -6C10.6 -5.2 12 -4.6 13.6 -4Q15.6 0 13.6 4.4C12 4.8 10.6 5.6 9 6.3Q10.6 0 9 -6Z",
        S.ribWet,
      ),
    a,
  );
// a cut piece of spring onion that floats, its left end under the surface
const scallion = (C, S, x, y, k, a) =>
  group(
    x,
    y,
    k,
    `<rect x="-5" y="-1.7" width="10" height="3.4" rx="1.2" fill="${C.leafLow}"/><rect x="-5" y="-1.7" width="10" height="1.9" rx=".9" fill="${C.leaf}"/>` +
      fill(
        "M-3.8 -1.7H-1.4Q-.4 0 -1.8 1.7H-3.8Q-5 1.7 -5 .5V-.5Q-5 -1.7 -3.8 -1.7Z",
        S.onionWetLow,
      ) +
      fill("M-3.8 -1.7H-1.4Q-.9 -.9 -1 .2H-5V-.5Q-5 -1.7 -3.8 -1.7Z", S.onionWet) +
      oval(4.8, 0, 1, 1.7, C.leafHigh),
    a,
  );
// a slice of pork: dark rind at its upper edge, a line of fat, then the meat
const slice = (C, S, x, y, k, a) =>
  group(
    x,
    y,
    k,
    [
      [0, 1, S.meatLow],
      [1.2, 0.93, C.stem],
      [1.9, 0.89, S.meat],
    ]
      .map(
        ([d, q, c]) =>
          `<path d="M-9 3C-10 -4 -5 -7 1 -6.8C7 -6.6 10 -2 9 3.4C4 5.4 -5 5.4 -9 3Z" fill="${c}" transform="translate(0 ${d}) scale(${q})"/>`,
      )
      .join(""),
    a,
  );
// ---- bowls
const bowls = (() => {
  // The three soups and the noodles. One bowl, drawn around the middle of its rim at the size of 104; the smaller sizes scale it and get fewer, larger things.
  const SOUP = {
    light: {
      broth: [
        ["#7fabb2", "#a6c3b0", "#d2d6a2", "#f1e9b2", "#fffdf0"],
        ["#cf6a2c", "#ee8a42", "#ffbd86"],
        ["#bd4a1d", "#e2662b", "#f59258"],
      ],
      tea: ["#9a6233", "#bd7a3c", "#e0a566"],
      water: "#a3d6dc",
      waterLow: "#87c4ce",
      noodle: "#fff3da",
      noodleBack: "#f2d9a9",
      noodleLow: "#cb9960",
      stick: "#8a4b3c",
      stickLow: "#6d3a35",
      meat: "#d9967a",
      meatLow: "#8f4636",
      ball: "#b98460",
      ballLow: "#8e5d43",
      ballHigh: "#e3b48f",
      ballIn: "#e9c09d",
      ballMid: "#f6d9bd",
      line: "#bcd3dc",
      onionWet: "#93bf66",
      onionWetLow: "#73a04e",
      tofu: "#fff3c4",
      tofuMid: "#f6d586",
      tofuLow: "#dfae54",
      tofuWet: "#ebdc9a",
      tofuWetLow: "#dccb88",
      pork: "#d3a88f",
      porkLow: "#a87562",
      porkHigh: "#eccfbc",
      rib: "#eef2cd",
      ribLow: "#dfe8b8",
      cabbage: "#cde088",
      cabbageLow: "#a3c65c",
      ribWet: "#d3dcab",
    },
    dark: {
      broth: [
        ["#5a8791", "#7f9f8e", "#adb283", "#d9cf97", "#fdf6da"],
        ["#bd6029", "#e08040", "#f7b27e"],
        ["#ad4720", "#d96830", "#ee915a"],
      ],
      tea: ["#78451f", "#a5642d", "#d3955a"],
      water: "#73b0bb",
      waterLow: "#5b9aa7",
      noodle: "#fdecce",
      noodleBack: "#e6c794",
      noodleLow: "#a87748",
      stick: "#a85f4b",
      stickLow: "#7d3d35",
      meat: "#d38f74",
      meatLow: "#843f33",
      ball: "#b47f5c",
      ballLow: "#85553d",
      ballHigh: "#ddab87",
      ballIn: "#e2b995",
      ballMid: "#f1d3b6",
      line: "#96b8c5",
      onionWet: "#82ad58",
      onionWetLow: "#5f8b44",
      tofu: "#fdefbe",
      tofuMid: "#ebc776",
      tofuLow: "#cb9a47",
      tofuWet: "#d3c384",
      tofuWetLow: "#c0b075",
      pork: "#c99c83",
      porkLow: "#976354",
      porkHigh: "#e4c3ae",
      rib: "#e0e4ba",
      ribLow: "#cfd7a4",
      cabbage: "#bcd078",
      cabbageLow: "#8fb24f",
      ribWet: "#b2bd8c",
    },
  };

  // a prawn, curled up, around its own middle. [x, y, half thickness] from the thick end to the tail
  const BODY = [
    [2.5, 10.5, 2.6],
    [7.5, 5, 5.9],
    [8.5, -3, 6.9],
    [2, -9, 6.9],
    [-7, -8.5, 5.8],
    [-13, -2, 4.6],
    [-12.5, 4.5, 3.4],
    [-9.5, 8.5, 2.4],
  ];
  const along = (t, u) => {
    const n = BODY.length - 1,
      q = Math.min(n - 0.001, t * n),
      i = Math.floor(q),
      k = q - i,
      [a, b, c, e] = [-1, 0, 1, 2].map((o) => BODY[Math.max(0, Math.min(n, i + o))]);
    const g = (o) =>
        0.5 *
        (2 * b[o] +
          (c[o] - a[o]) * k +
          (2 * a[o] - 5 * b[o] + 4 * c[o] - e[o]) * k * k +
          (3 * b[o] - a[o] - 3 * c[o] + e[o]) * k ** 3),
      d = (o) =>
        0.5 *
        (c[o] -
          a[o] +
          2 * (2 * a[o] - 5 * b[o] + 4 * c[o] - e[o]) * k +
          3 * (3 * b[o] - a[o] - 3 * c[o] + e[o]) * k * k),
      x = d(0),
      y = d(1),
      l = Math.hypot(x, y);
    return [g(0) - (y / l) * g(2) * u, g(1) + (x / l) * g(2) * u];
  };
  const strip = (u, v, n) => {
    const side = (from, step, k) =>
      Array.from({ length: n }, (_, i) =>
        through2(
          along(from + i * step, k),
          along(from + (i + 0.5) * step, k),
          along(from + (i + 1) * step, k),
        ),
      ).join("");
    return `M${pt(along(0, u))}${side(0, 1 / n, u)}L${pt(along(1, v))}${side(1, -1 / n, v)}Z`;
  };
  const stripe = ([t, w]) =>
    `M${pt(along(t, 1))}${through2(along(t, 1), along(t + w / 2, 1.06), along(t + w, 1))}${through2(along(t + w, 1), along(t + w * 0.9 + 0.012, 0), along(t + w * 0.5, -0.9))}${through2(along(t + w * 0.5, -0.9), along(t + w * 0.2 + 0.012, 0), along(t, 1))}Z`;
  const prawn = (C, x, y, k, stripes, low) =>
    group(
      x,
      y,
      k,
      (low
        ? `<g transform="translate(1.6 2)">${fill(strip(1, -1, 6), low)}</g>${oval(-4, -4, 6, 3, low)}`
        : "") +
        fill(strip(1, -1, 6), C.prawn) +
        fill(strip(-0.45, -1, 6), C.prawnLow) +
        fill(stripes.map(stripe).join(""), C.stripe) +
        `<g transform="translate(-9.7 8)">${[
          [110, C.tail],
          [18, C.tail],
          [87, C.tailHigh],
          [41, C.tailHigh],
          [64, C.tail],
        ]
          .map(
            ([a, c]) =>
              `<path d="M-1 -1.3C4 -3 8 -3.2 10 -1.5Q10.8 0 10 1.5C8 3.2 4 3 -1 1.3Z" fill="${c}" transform="rotate(${a})"/>`,
          )
          .join("")}</g>`,
    );

  // coriander lies flat on the soup: leaves with three round lobes around one point, [turn, size]
  const LEAF =
      "M0 -3C-3 -4 -5.6 -2.8 -7.4 -4.2C-9.6 -6 -8.6 -9 -6.4 -9.4C-8.4 -12 -6 -14.4 -3.6 -13.4C-3.4 -17.2 3.4 -17.2 3.6 -13.4C6 -14.4 8.4 -12 6.4 -9.4C8.6 -9 9.6 -6 7.4 -4.2C5.6 -2.8 3 -4 0 -3Z",
    HALF =
      "M0 -3C-3 -4 -5.6 -2.8 -7.4 -4.2C-9.6 -6 -8.6 -9 -6.4 -9.4C-8.4 -12 -6 -14.4 -3.6 -13.4C-3.4 -15.3 -1.7 -16.3 0 -16.2C.6 -12 .6 -7 0 -3Z";
  const coriander = (C, x, y, k, leaves) =>
    `<g transform="translate(${x} ${y}) scale(${k} ${f1(k * 0.75)})">${leaves.map(([a, s]) => `<g transform="rotate(${a}) scale(${s})"><path d="M0 0V-5" stroke="${C.leafLow}" stroke-width="1.5"/>${fill(LEAF, C.leaf)}${fill(HALF, C.leafHigh)}</g>`).join("")}</g>`;

  // where the bowl stands, how much smaller it is, and what lies in it: food in the two spicy ones, mild in the clear one. A chili: [stem, bend, bend, tip], half thickness, length of the stalk
  const SIZES = {
    104: {
      at: [41, 47],
      k: 1,
      glass: [93.5, 72, 14, 30],
      drops: [
        [25, -1, 2],
        [22, 2, 1],
        [5, 11.4, 1.3],
      ],
      food: (C, low) =>
        limeLeaf(C, -8, 8.6, 0.8, 4) +
        coriander(C, 11, 3.4, 0.56, [
          [-82, 0.9],
          [78, 0.9],
          [0, 1],
        ]) +
        mushroom(C, 3.5, -5, 0.76, -34) +
        oval(-20.2, -7.2, 5, 3.6, low) +
        prawn(
          C,
          -17.5,
          -6.8,
          0.8,
          [
            [0.12, 0.1],
            [0.27, 0.1],
            [0.42, 0.095],
            [0.57, 0.085],
            [0.71, 0.07],
            [0.84, 0.06],
          ],
          low,
        ),
      mild: (C, S) =>
        cabbage(S, -17.8, -4.6, "1.04 .86", -3) +
        tofu(S, 1.6, -6.4, 0.82, 6) +
        pork(S, 12, -5, 0.8, 0) +
        pork(S, -21.5, 4.6, 0.72, 150) +
        coin(S, -10, 2.4, 0.92, -4) +
        scallion(C, S, 22.5, -1.8, 0.8, 24) +
        scallion(C, S, 8, 9.4, 0.8, 10) +
        coriander(C, -3.5, 8, 0.44, [
          [-76, 0.9],
          [74, 0.9],
          [0, 1],
        ]),
      one: [
        [
          [
            [35, -33],
            [22, -31],
            [28, -11],
            [12, 1],
          ],
          4.3,
          2.6,
        ],
      ],
      many: [
        [
          [
            [8, -33],
            [4, -25],
            [14, -16],
            [12, -6],
          ],
          2.6,
        ],
        [
          [
            [25, -31],
            [18, -27],
            [23, -13],
            [16, -4],
          ],
          2.6,
        ],
        [
          [
            [36, -19],
            [29, -16],
            [28, -5],
            [20, -2],
          ],
          2.6,
        ],
        [
          [
            [30.5, 3],
            [27, 5],
            [22, 10.5],
            [9, 10.3],
          ],
          2.5,
        ],
      ],
    },
    72: {
      at: [28.5, 34],
      k: 0.73,
      glass: [64.5, 53, 11, 22],
      drops: [[25, -1, 2]],
      food: (C, low) =>
        limeLeaf(C, -8, 8.6, 0.8, 4) +
        coriander(C, 11.5, 4.6, 0.6, [
          [-58, 0.9],
          [42, 1],
        ]) +
        mushroom(C, 5, -5, 0.8, -32) +
        oval(-19.8, -7.2, 5, 3.6, low) +
        prawn(
          C,
          -17,
          -6.8,
          0.82,
          [
            [0.12, 0.12],
            [0.3, 0.12],
            [0.5, 0.11],
            [0.68, 0.09],
            [0.84, 0.07],
          ],
          low,
        ),
      mild: (C, S) =>
        cabbage(S, -17.3, -4.8, "1.1 .92", -3) +
        tofu(S, 4, -5.8, 0.9, 6) +
        pork(S, -20.5, 5, 0.76, 150) +
        coin(S, -8.5, 2.6, 1, -4) +
        scallion(C, S, 19, -2.2, 1, 20) +
        scallion(C, S, 10, 9.2, 1, 10),
      one: [
        [
          [
            [35, -32],
            [22, -30],
            [28, -10],
            [11, 2],
          ],
          4.9,
          2.3,
        ],
      ],
      many: [
        [
          [
            [9, -32],
            [5, -24],
            [15, -16],
            [13, -5],
          ],
          2.9,
          2.8,
        ],
        [
          [
            [26, -30],
            [19, -26],
            [24, -13],
            [17, -3],
          ],
          2.9,
          2.8,
        ],
        [
          [
            [36, -17],
            [29, -14],
            [29, -4],
            [21, 0],
          ],
          2.9,
          2.8,
        ],
        [
          [
            [30, 3.6],
            [26, 5.6],
            [21, 11],
            [8, 10.4],
          ],
          2.8,
          2.6,
        ],
      ],
    },
    44: {
      at: [20.5, 20],
      k: 0.51,
      drops: [],
      food: (C, low) =>
        coriander(C, 0, 9.6, 0.66, [
          [-66, 0.9],
          [56, 1],
        ]) +
        mushroom(C, 5.5, -5, 0.78, -28) +
        oval(-19.3, -5.9, 5, 3.6, low) +
        prawn(
          C,
          -16.5,
          -5.5,
          0.84,
          [
            [0.12, 0.15],
            [0.35, 0.14],
            [0.57, 0.12],
            [0.77, 0.1],
          ],
          low,
        ),
      mild: (C, S) =>
        cabbage(S, -16.6, -4.8, "1.2 1.02", -3, 1) +
        tofu(S, 7.5, -4, 1, 6) +
        coin(S, -8, 2.6, 1.16, -4) +
        scallion(C, S, 21, 0, 1.25, 20),
      one: [
        [
          [
            [28.5, -25.5],
            [16, -27],
            [25, -6],
            [7, 5],
          ],
          6,
          1.6,
        ],
      ],
      many: [
        [
          [
            [11, -26],
            [7, -20],
            [17, -12],
            [14, -2],
          ],
          3.5,
          2.3,
        ],
        [
          [
            [27, -23],
            [20, -20],
            [24, -8],
            [18, 2],
          ],
          3.5,
          2.3,
        ],
        [
          [
            [34, -7],
            [28, -5],
            [27, 5],
            [14, 8],
          ],
          3.5,
          2.2,
        ],
      ],
    },
  };
  const soup =
    (heat) =>
    ({ C, theme, width }) => {
      const Z = SIZES[width],
        S = SOUP[theme],
        set = [[], Z.one, Z.many][heat],
        [gx, gy, gw, gh] = Z.glass ?? [];
      const cup = gx
        ? oval(gx + gw * 0.35, gy, gw * 0.6, gw * 0.24, C.cast) +
          `<g transform="translate(${gx} ${gy})">${part("glass", glass(C, S, gw, gh, [1, 0.5, 0][heat]))}</g>`
        : "";
      return table(
        C,
        width,
        Z,
        bowl(C, S.broth[heat], Z.drops, heat ? undefined : clearBroth(S)) +
          (heat ? Z.food(C, S.broth[heat][0]) : part("food", Z.mild(C, S))) +
          (heat ? part("chilies", set.map((v) => chili(C, v)).join("")) : ""),
        cup,
      );
    };

  // Chopsticks come in from outside the picture and lift a curtain of noodles out of the bowl. [points, how many side by side, tone]
  // far: the side of the curtain that falls behind the chopsticks. near: the side in front. nest: what still lies in the broth, over the foot of the curtain
  const NOODLES = {
    104: {
      at: [47, 50],
      k: 1,
      w: 1.8,
      rod: 1,
      r: 1.9,
      far: [
        [
          [
            [13, 0],
            [14.8, -12],
            [15, -22],
            [14, -31],
          ],
          5,
          "noodleBack",
        ],
      ],
      near: [
        [
          [
            [-3, 3],
            [-5.5, -10],
            [-4.5, -23],
            [-1, -34],
            [5.5, -38.5],
            [12, -36],
            [14.3, -30.5],
          ],
          5,
        ],
      ],
      nest: [
        [
          [
            [-29, 4],
            [-27, -5],
            [-15, -8],
            [-8, 2],
          ],
          3,
          "noodleBack",
        ],
        [
          [
            [6, 0],
            [14, -8],
            [24, -6],
          ],
          3,
          "noodleBack",
        ],
        [
          [
            [-30, 2],
            [-18, -2],
            [-6, 3],
            [8, 2],
            [20, -2],
            [29, 1],
          ],
          4,
        ],
        [
          [
            [-25, 7],
            [-13, 3],
            [-2, 7],
            [9, 7.5],
          ],
          3,
        ],
      ],
      top: (C, S) =>
        [
          [27, -3, 30],
          [20.5, 0, 18],
          [13.5, 2.5, 6],
        ]
          .map(([x, y, a]) => slice(C, S, x, y, 0.84, a))
          .join("") +
        ball(S, -21, -1, 5) +
        cutBall(S, -13.5, 3.6, 5) +
        coriander(C, 1, 4.5, 0.5, [
          [-62, 1],
          [40, 1],
        ]),
      onion: [[5.5, -2.5]],
    },
    72: {
      at: [32.5, 36],
      k: 0.73,
      w: 2.3,
      rod: 1.15,
      r: 2.3,
      far: [
        [
          [
            [13, 0],
            [14.8, -12],
            [15, -22],
            [14, -31],
          ],
          4,
          "noodleBack",
        ],
      ],
      near: [
        [
          [
            [-3, 3],
            [-5.5, -10],
            [-4.5, -23],
            [-1, -34],
            [5.5, -38.5],
            [12, -36],
            [14.3, -30.5],
          ],
          4,
        ],
      ],
      nest: [
        [
          [
            [-29, 4],
            [-27, -5],
            [-15, -8],
            [-8, 2],
          ],
          2,
          "noodleBack",
        ],
        [
          [
            [6, 0],
            [14, -8],
            [26, -6],
            [29, 3],
          ],
          2,
          "noodleBack",
        ],
        [
          [
            [-30, 2],
            [-18, -2],
            [-6, 3],
            [8, 2],
            [20, -2],
            [29, 1],
          ],
          3,
        ],
        [
          [
            [-25, 7],
            [-13, 3.5],
            [-2, 7.5],
            [9, 8],
          ],
          2,
        ],
      ],
      top: (C, S) =>
        slice(C, S, 24, -2, 0.95, 26) +
        slice(C, S, 15, 1.5, 0.95, 10) +
        ball(S, -20, 0, 5.6) +
        coriander(C, -2, 5, 0.52, [
          [-82, 0.9],
          [78, 0.9],
          [0, 1],
        ]),
      onion: [
        [5.5, -3],
        [-27, 5.5],
      ],
    },
    44: {
      at: [20, 22.2],
      k: 0.5,
      w: 3.1,
      rod: 1.5,
      r: 3,
      far: [
        [
          [
            [13, 0],
            [15, -12],
            [15, -20],
            [14, -28],
          ],
          3,
          "noodleBack",
        ],
      ],
      near: [
        [
          [
            [-3, 4],
            [-5.5, -10],
            [-4, -22],
            [-0.5, -31],
            [5, -35],
            [11.5, -33],
            [14, -28.5],
          ],
          3,
        ],
      ],
      nest: [
        [
          [
            [-29, 3],
            [-25, -6],
            [-14, -7],
            [-8, 2],
          ],
          2,
          "noodleBack",
        ],
        [
          [
            [-29, 3],
            [-17, -1],
            [-4, 4],
            [10, 4],
            [24, 2],
          ],
          3,
        ],
      ],
      top: (C, S) => slice(C, S, 17, -0.5, 1.25, 14),
      onion: [
        [-17, 1],
        [0, 5.5],
      ],
    },
  };
  const noodles = ({ C, theme, width }) => {
    const S = SOUP[theme],
      Z = NOODLES[width],
      q = Z.rod,
      lines = (set) =>
        `<g fill="none" stroke-linecap="round">${set.map((v) => strands(S, Z.w, v)).join("")}</g>`;
    const rod = (y) =>
      fill(
        `M-15 ${f1(y)}L64 ${f1(y - 21 - q)}V${f1(y - 19 + q * 1.4)}L-15 ${f1(y + 1.3 * q)}Z`,
        S.stick,
      ) +
      fill(
        `M-15 ${f1(y + 0.7 * q)}L64 ${f1(y - 20 + q * 0.7)}V${f1(y - 19 + q * 1.4)}L-15 ${f1(y + 1.3 * q)}Z`,
        S.stickLow,
      );
    const onion = Z.onion
      .map(
        ([x, y]) =>
          oval(x, y, Z.r, Z.r * 0.7, C.leaf) + oval(x, y, Z.r * 0.42, Z.r * 0.28, C.leafHigh),
      )
      .join("");
    return table(
      C,
      width,
      Z,
      bowl(C, S.tea, [[27, 5.4, 1.3]]) +
        part(
          "noodles",
          lines(Z.far) +
            part("chopsticks", rod(-29)) +
            lines(Z.near) +
            part("chopsticks", rod(-25.5 + q)) +
            lines(Z.nest),
        ) +
        part("toppings", Z.top(C, S) + onion),
    );
  };
  return {
    "soup-not-spicy": soup(0),
    "soup-a-bit-spicy": soup(1),
    "soup-very-spicy": soup(2),
    noodles,
  };
})();
// a smooth line through points
const curve = (P, closed) => {
  const n = P.length,
    at = (i) => (closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]),
    by = (i, k) => pt([0, 1].map((m) => at(i)[m] + ((at(i + 1)[m] - at(i - 1)[m]) * k) / 6));
  let d = `M${pt(P[0])}C${by(0, 1)} `;
  for (let i = 1; i < (closed ? n + 1 : n); i++)
    d += `${i > 1 ? "S" : ""}${by(i, -1)} ${pt(at(i))}`;
  return d + (closed ? "Z" : "");
};
const draw2 = (d, c, w, more = "") =>
  `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"${more}/>`;
const move2 = (x, y, a, k, html) =>
  `<g transform="translate(${x} ${y})${a ? ` rotate(${a})` : ""}${k && k !== 1 ? ` scale(${k})` : ""}">${html}</g>`;
// the same number for the same i, each time, between -1 and 1
const any = (i) => {
  const v = Math.sin(i * 12.9898) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
};
const ring2 = (r, c, w) =>
  `<ellipse rx="${r}" ry="${f1(r * TILT)}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const shaded = ([x, y]) => x > 21 - ((y + 8) / 27) ** 2 * 18;
const spread = (n, one) => Array.from({ length: n }, (_, i) => one((Math.PI * (i + 0.5)) / n, i));
const through3 = (a, m, b) => `Q${pt([0, 1].map((i) => 2 * m[i] - (a[i] + b[i]) / 2))} ${pt(b)}`;
// ---- what lies beside the food
const cucumber = (C, x, y, r, a = 0) =>
  move2(
    x,
    y,
    a,
    f1(r / 8),
    oval(0.5, 1.5, 8, 7.2, C.leafLow) +
      oval(0, 0, 8, 7.2, C.skin) +
      oval(0, 0, 6.7, 5.9, C.flesh) +
      oval(0, 0, 4.1, 3.5, C.fleshLow) +
      [20, 92, 164, 236, 308]
        .map(
          (t) => `<ellipse cx="2.5" rx="1.3" ry=".6" fill="${C.seed}" transform="rotate(${t})"/>`,
        )
        .join(""),
  );
const lime = (C, x, y, k, a) =>
  move2(
    x,
    y,
    a,
    k,
    fill("M-10 -3.5C-10 9.500 10 9.500 10 -3.5C4 -6 -4 -6 -10 -3.5Z", C.rind) +
      fill("M-8.6 -3.6C-8 7 8 7 8.600 -3.6C3.5 -5.5 -3.5 -5.5 -8.600 -3.6Z", C.pith) +
      fill(
        "M-7.300 -3.1L-1.5 -3.9L-3.2 3C-5.600 1.9 -7 -.3 -7.300 -3.1ZM-.5 -3.9H.5L2 3.6C.7 4 -.7 4 -2 3.6Z",
        C.pulp,
      ) +
      fill("M7.300 -3.1L1.5 -3.9L3.2 3C5.600 1.9 7 -.3 7.300 -3.1Z", C.pulpLow),
  );
// grains of rice: [x, y, turn in degrees]. All of one colour are one line with round ends
const grains = (G, l, w, c) =>
  draw2(
    G.map(([x, y, a]) => {
      const q = (a * Math.PI) / 180,
        u = (Math.cos(q) * l) / 2,
        v = (Math.sin(q) * l) / 2;
      return `M${pt([x - u, y - v])}l${pt([u * 2, v * 2])}`;
    }).join(""),
    c,
    f1(w),
    ' stroke-linecap="round"',
  );
// a fried egg that hangs over the top of the mound, brown and crisp at its edge
const friedEgg = (C, x, y, a, k) => {
  const d =
    "M-19 5C-22 0 -16 -5 -10 -7C-5 -10 3 -10.500 9 -8.500C15 -7 21 -2 19.500 4C18.500 8 14 5.500 11 8C8 11.500 4 7.500 0 9C-5 11.500 -8 7 -12 8.500C-15 9.500 -18 8 -19 5Z";
  return move2(
    x,
    y,
    a,
    k,
    move2(0.8, 1.8, 0, 1, fill(d, C.riceLow)) +
      fill(d, C.crisp) +
      move2(0, -0.2, 0, 0.93, fill(d, C.whiteLow)) +
      move2(-0.7, -0.9, 0, 0.88, fill(d, C.white)) +
      oval(-0.5, -1.2, 8, 5.6, C.crisp) +
      oval(-1, -2.2, 8, 5.6, C.egg) +
      oval(-3.8, -4, 2.8, 1.4, C.white, -20),
  );
};
const onion2 = (C, x, y, k, a) =>
  move2(
    x,
    y,
    a,
    k,
    oval(0.3, 0.9, 3.1, 2.3, C.leafLow) +
      `<ellipse rx="2.600" ry="1.700" fill="${C.grain}" stroke="${C.leaf}" stroke-width="1.300"/>`,
  );
const spoon2 = (C) =>
  fill("M4 -2C12 -4.500 20 -10 34 -20L37 -15.5C25 -7 17 -1 7 2Z", C.steelDeep) +
  fill("M4 -2C12 -4.500 20 -10 34 -20L36 -17C24 -8.500 16 -3 7 0Z", C.steel) +
  move2(
    -3,
    3,
    -17,
    1,
    oval(0.5, 1.5, 11, 6, C.steelDeep) +
      oval(0, 0, 11, 5.8, C.steel) +
      oval(0.5, 0.5, 9, 4.2, C.steelLow),
  );
// flat noodles, like tape: the dark gap under each, its even face, and its thin lit edge. tone: 0 light, 1 middle, 2 deep
const tape = (C, w, d, tone, inside = "none") => {
  const [face, lit] = [
    [C.noodle, C.noodleHigh],
    [C.noodleHigh, C.noodleTop],
    [C.noodleLow, C.noodle],
  ][tone];
  return (
    move2(0.3, 1.2, 0, 1, draw2(d, C.gap, f1(w + 0.2))) +
    `<path d="${d}" stroke="${face}" stroke-width="${w}" fill="${inside}"/>` +
    move2(f1(-w * 0.1), f1(-w * 0.36), 0, 1, draw2(d, lit, f1(w * 0.24)))
  );
};
// one that turns over at t0: wide, a narrow waist, then its darker back. ends: how the width fades in and out
const turned = (C, w, P, t0) => {
  const N = P.length - 1,
    at = (t) => {
      const q = Math.min(N - 0.001, Math.max(0, t) * N),
        i = Math.floor(q),
        k = q - i,
        [a, b, c, e] = [-1, 0, 1, 2].map((n) => P[Math.max(0, Math.min(N, i + n))]);
      return [0, 1].map(
        (n) =>
          0.5 *
          (2 * b[n] +
            (c[n] - a[n]) * k +
            (2 * a[n] - 5 * b[n] + 4 * c[n] - e[n]) * k * k +
            (3 * b[n] - a[n] - 3 * c[n] + e[n]) * k ** 3),
      );
    };
  const side = (t, u) => {
    const a = at(t - 0.01),
      b = at(Math.min(1, t + 0.01)),
      c = at(t),
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      h = ((u * w) / 2) * Math.max(0.06, Math.min(1, Math.abs(t - t0) / 0.16));
    return [c[0] - ((b[1] - a[1]) / l) * h, c[1] + ((b[0] - a[0]) / l) * h];
  };
  const half = (a, b, n) => {
      const T = Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n),
        back = T.map((t) => side(t, 1)).toReversed();
      return `${curve(T.map((t) => side(t, -1)))}L${pt(back[0])}${curve(back).replace(/^M[^C]*/, "")}Z`;
    },
    one = half(0, t0, 3),
    two = half(t0, 1, 3);
  return (
    move2(0.3, 1.4, 0, 1, fill(one + two, C.gap)) + fill(two, C.noodle) + fill(one, C.noodleHigh)
  );
};
// ---- plates
const plates = (() => {
  // Two plates. Both are drawn in the units of the 104 px picture, around the middle of the plate's rim; the small sizes get fewer and larger things and are then made smaller.
  const HUES = {
    light: {
      rice: "#e6b45f",
      riceLow: "#d09c4f",
      riceEdge: "#c48d3f",
      grain: "#ffedbf",
      grainMid: "#fbd88f",
      grainLow: "#ebc07a",
      egg: "#ffcf3f",
      white: "#fffdf5",
      whiteLow: "#ecdfc6",
      crisp: "#d08f45",
      skin: "#4f9440",
      flesh: "#dcedb0",
      fleshLow: "#b7d77f",
      seed: "#f6fbdc",
      rind: "#62a433",
      pith: "#eef6c6",
      pulp: "#b9dc5e",
      pulpLow: "#97c53f",
      steel: "#eef4f7",
      steelLow: "#b4c5d2",
      steelDeep: "#7f97ad",
      noodle: "#e89449",
      noodleLow: "#cf7635",
      noodleHigh: "#f5b36a",
      noodleTop: "#fcd59c",
      gap: "#a34a26",
      sprout: "#fffdf0",
      sproutLow: "#b8a878",
      bean: "#f3dd70",
      nut: "#efc98f",
      nutLow: "#b57c45",
      nutHigh: "#fbe6bd",
    },
    dark: {
      rice: "#d6a558",
      riceLow: "#b98747",
      riceEdge: "#ae7c40",
      grain: "#fdeabd",
      grainMid: "#f1cf88",
      grainLow: "#d7ab68",
      egg: "#fbd95c",
      white: "#fdf8ea",
      whiteLow: "#dccdb0",
      crisp: "#c08a50",
      skin: "#4c8a3f",
      flesh: "#d8e9b0",
      fleshLow: "#abcb78",
      seed: "#f1f7d8",
      rind: "#5f9c36",
      pith: "#e7f0c2",
      pulp: "#b2d45f",
      pulpLow: "#8dba40",
      steel: "#e2eaf0",
      steelLow: "#a2b6c7",
      steelDeep: "#6c86a0",
      noodle: "#dd8b47",
      noodleLow: "#bd6a36",
      noodleHigh: "#ecaa68",
      noodleTop: "#f7cd98",
      gap: "#873b26",
      sprout: "#fbf6e4",
      sproutLow: "#a5946c",
      bean: "#eed66c",
      nut: "#e5bf88",
      nutLow: "#a57040",
      nutHigh: "#f5dfb6",
    },
  };

  // the glazed plate: 0, 0 is the middle of its rim
  const R = 46,
    plate = (C, food) => {
      const ry = R * TILT;
      return (
        oval(13, 19.5, 40, 6.5, C.cast) +
        part(
          "plate",
          fill(`M${-R} 0C${-R} 9 -30 23.5 0 23.5S${R} 9 ${R} 0Z`, C.bowl) +
            fill(`M14 23C34 20.5 ${R} 8.5 ${R} 0L30 12Z`, C.bowlLow) +
            oval(0, 0, R, ry, C.rim) +
            ring2(R - 2.8, C.ringBowl, 1.1) +
            oval(0, 0, R - 7, ry - 2.8, C.bowl) +
            oval(0.8, 0.9, R - 8, ry - 3.6, C.inside) +
            oval(8, 4, 30, 9.5, C.bowlLow),
        ) +
        food
      );
    };

  // ---- fried rice: an even mound turned out of a bowl. Its base colour shows only in the gaps and along the outline, the grains lie over all of it
  const MX = 30.5,
    MY = 35,
    FOOT = 10,
    MOUND = `M${-MX} 2A${MX} ${MY} 0 0 1 ${MX} 2A${MX} ${FOOT} 0 0 1 ${-MX} 2Z`,
    SHADE = `M2 -33A${MX} ${MY} 0 0 1 ${MX} 2A${MX} ${FOOT} 0 0 1 12 11.2C26 0 24 -24 2 -33Z`;
  const friedRice = (C, D) => {
    const l = [3.2, 4, 5.2][D],
      w = [2.7, 3.3, 4.5][D],
      dx = [6.5, 8, 10.6][D],
      dy = [4.3, 5.3, 7.3][D];
    const rim = spread([18, 15, 12][D], (q, i) => {
      const o = w * (0.4 + 0.2 * any(i + 20));
      return [
        -(MX - o) * Math.cos(q),
        2 - (MY - o) * Math.sin(q),
        (Math.atan2(-MY * Math.cos(q), MX * Math.sin(q)) * 180) / Math.PI +
          any(i + 7) * [34, 30, 22][D],
      ];
    });
    const foot = spread([12, 9, 6][D], (q, i) => [
      MX * 0.97 * Math.cos(q),
      2 + FOOT * 0.9 * Math.sin(q),
      any(i + 40) * 35,
    ]);
    const inner = [];
    for (let r = 0, y = 2 - MY + w * 1.1 + dy * 0.8; y < 2 + FOOT - w; y += dy, r++) {
      const half =
          MX * Math.sqrt(1 - ((y - 2) / (y < 2 ? MY : FOOT)) ** 2) -
          w -
          l * 0.5 -
          dx * (r % 2) * 0.25,
        n = Math.max(1, Math.round((half * 2) / dx + 0.6));
      for (let i = 0; i < n; i++)
        inner.push([
          n === 1 ? 0 : -half + (half * 2 * i) / (n - 1) + any(r * 13 + i) * dx * 0.1,
          y + any(r * 7 + i * 3) * dy * 0.16,
          any(r * 17 + i * 5) * 70,
        ]);
    }
    const all = rim.filter(([, y]) => y > -25).concat(foot),
      lit = all.concat(inner).filter((g) => !shaded(g));
    const e = [1.6, 1.9, 2.4][D],
      body =
        grains(all, l, f1(w + e), C.riceEdge) +
        `<path d="${MOUND}" fill="${C.rice}" stroke="${C.riceEdge}" stroke-width="${e}"/>` +
        fill(SHADE, C.riceLow) +
        grains(all.concat(inner).filter(shaded), l, w, C.grainLow) +
        grains(
          lit.filter((_, i) => i % 3 === 0),
          l,
          w,
          C.grainMid,
        ) +
        grains(
          lit.filter((_, i) => i % 3),
          l,
          w,
          C.grain,
        );
    const onions = [
      [
        [-17, -11, 1.05, 15],
        [4, -11, 1.05, -20],
        [21, -9, 1.05, 25],
        [7, 2, 1, -10],
        [-7, -3, 1, 20],
      ],
      [
        [-15, -9, 1.3, 15],
        [6, -6, 1.3, -20],
        [20, -9, 1.3, 25],
      ],
      [
        [9, -9, 1.7, -15],
        [1, 3, 1.7, 20],
      ],
    ][D];
    return (
      part("rice", body) +
      part(
        "egg",
        friedEgg(
          C,
          ...[
            [-2, -26, -4, 0.9],
            [-2, -26, -4, 0.95],
            [-1, -26, -4, 1],
          ][D],
        ),
      ) +
      part("onion", onions.map((v) => onion2(C, ...v)).join("")) +
      part("spoon", move2(36, 6, 0, [1, 1.05, 1.2][D], spoon2(C))) +
      part(
        "cucumber",
        [
          [
            [-33, -1, 7.6],
            [-25.5, 5, 7.6],
            [-15.5, 9.5, 7.6],
          ],
          [
            [-32, 0, 9],
            [-20, 7.5, 9],
          ],
          [
            [-31, 0, 10.5],
            [-16, 8, 10.5],
          ],
        ][D]
          .map((v) => cucumber(C, ...v))
          .join(""),
      ) +
      (D < 2
        ? part(
            "lime",
            lime(
              C,
              ...[
                [3, 12, 0.95],
                [5, 12, 1.05],
              ][D],
              -6,
            ),
          )
        : "")
    );
  };

  // ---- pad thai
  const BODY = [
    [-3, 5.5, 6],
    [-2, -3, 6.8],
    [-8, -11, 6.6],
    [-18.5, -12, 5.9],
    [-27, -6, 5],
    [-28, 2.5, 3.9],
    [-24.5, 8.5, 2.7],
  ];
  const along = (t, u) => {
    const q = Math.min(5.999, t * 6),
      i = Math.floor(q),
      k = q - i,
      [a, b, c, e] = [-1, 0, 1, 2].map((n) => BODY[Math.max(0, Math.min(6, i + n))]);
    const g = (n) =>
        0.5 *
        (2 * b[n] +
          (c[n] - a[n]) * k +
          (2 * a[n] - 5 * b[n] + 4 * c[n] - e[n]) * k * k +
          (3 * b[n] - a[n] - 3 * c[n] + e[n]) * k ** 3),
      d = (n) =>
        0.5 *
        (c[n] -
          a[n] +
          2 * (2 * a[n] - 5 * b[n] + 4 * c[n] - e[n]) * k +
          3 * (3 * b[n] - a[n] - 3 * c[n] + e[n]) * k * k),
      x = d(0),
      y = d(1),
      l = Math.hypot(x, y);
    return [g(0) - (y / l) * g(2) * u, g(1) + (x / l) * g(2) * u];
  };
  const strip = (a, b, u, v, n) => {
    const w = (b - a) / n,
      side = (from, step, k) =>
        Array.from({ length: n }, (_, i) =>
          through3(
            along(from + i * step, k),
            along(from + (i + 0.5) * step, k),
            along(from + (i + 1) * step, k),
          ),
        ).join("");
    return `M${pt(along(a, u))}${side(a, w, u)}L${pt(along(b, v))}${side(b, -w, v)}Z`;
  };
  const stripe = ([t, w]) =>
    `M${pt(along(t, 1))}${through3(along(t, 1), along(t + w / 2, 1.06), along(t + w, 1))}${through3(along(t + w, 1), along(t + w * 0.9 + 0.012, 0), along(t + w * 0.5, -0.9))}${through3(along(t + w * 0.5, -0.9), along(t + w * 0.2 + 0.012, 0), along(t, 1))}Z`;
  const STRIPES = [
    [
      [0.1, 0.12],
      [0.3, 0.12],
      [0.51, 0.11],
      [0.69, 0.09],
      [0.85, 0.07],
    ],
    [
      [0.1, 0.12],
      [0.3, 0.12],
      [0.51, 0.11],
      [0.69, 0.09],
      [0.85, 0.07],
    ],
    [
      [0.1, 0.14],
      [0.33, 0.13],
      [0.55, 0.12],
      [0.75, 0.1],
    ],
  ];
  const FAN = "M-1 -1.3C4 -3 9 -3.4 11.5 -1.5Q12.3 0 11.5 1.5C9 3.4 4 3 -1 1.3Z";
  const prawn = (C, D, x, y, a, k, hidden) => {
    const flesh = strip(0, 1, 1, -1, 4),
      at = (X, Y, html) =>
        `<g transform="translate(${X} ${Y}) rotate(${a}) scale(${k}) translate(12.5 1.5)">${html}</g>`;
    return (
      at(x + 0.6, y + 1.6, fill(flesh, C.gap)) +
      at(
        x,
        y,
        (hidden
          ? ""
          : move2(
              -25,
              7.5,
              0,
              1,
              [
                [20, C.tail],
                [104, C.tail],
                [44, C.tailHigh],
                [78, C.tailHigh],
                [61, C.tail],
              ]
                .map(([q, c]) => `<path d="${FAN}" fill="${c}" transform="rotate(${q})"/>`)
                .join(""),
            )) +
          oval(-3, 5.5, 6, 4, C.prawn) +
          fill(flesh, C.prawn) +
          fill(strip(0, 1, -0.45, -1, 4), C.prawnLow) +
          fill(STRIPES[D].map(stripe).join(""), C.stripe),
      )
    );
  };
  // a cut piece of garlic chive: long, flat, a little bent
  const chive = (C, x, y, a, k) =>
      move2(
        x,
        y,
        a,
        k,
        move2(0.5, 1.3, 0, 1, fill(CHIVE, C.gap)) +
          fill(CHIVE, C.leafLow) +
          fill("M-8.500 0Q0 -3.500 8.500 -1V.2Q0 -2.200 -8.300 1.200Z", C.leafHigh),
      ),
    CHIVE = "M-8.500 0Q0 -3.500 8.500 -1L8.200 1.800Q0 -.6 -8 2.800Z";
  const padThai = (C, D) => {
    const w = [4.2, 5.2, 6.4][D],
      FLAT = 0.62,
      flat = (x, y, t, d, tone, inside) =>
        `<g transform="translate(${x} ${y}) rotate(${t}) scale(${FLAT} 1)">${tape(C, w, d, tone, inside)}</g>`;
    // the nest: noodles wound around the mound, each a little askew, the lowest first. [x, y, half width, half height, turn]
    const rows = [
      [
        [0, 0, 33, 10, 2],
        [1, -5, 32, 10, -7],
        [-1, -9, 31, 11, 7],
        [1, -14, 28, 11, -9],
        [-1, -18, 25, 10, 8],
        [0, -22, 20, 8, -5],
        [1, -25, 13, 5, 4],
      ],
      [
        [0, 0, 33, 10, 2],
        [1, -6, 31, 10, -7],
        [-1, -11, 30, 11, 7],
        [1, -17, 25, 10, -8],
        [0, -21, 19, 8, 6],
        [1, -25, 11, 4, -4],
      ],
      [
        [0, 0, 33, 10, 3],
        [1, -7, 32, 10, -6],
        [-1, -14, 28, 10, 7],
        [1, -21, 18, 6, -5],
      ],
    ][D];
    const nest = rows
      .map(([x, y, a, b, t], r) => {
        const d = curve(
          Array.from({ length: 6 }, (_, i) => {
            const q = (i * Math.PI) / 3 + r,
              o = 1 + any(r * 9 + i) * 0.07;
            return [
              Math.round((a * Math.cos(q) * o) / FLAT),
              Math.round(b * Math.sin(q) * (o + any(r * 5 + i) * 0.16)),
            ];
          }),
          true,
        );
        return flat(
          x,
          y,
          t,
          d,
          [0, 2, 1, 0, 2, 1, 0][r],
          r === rows.length - 1 ? C.noodleLow : C.gap,
        );
      })
      .join("");
    const drape = flat(
        0,
        0,
        0,
        curve(
          [
            [
              [0, -23],
              [10, -29],
              [24, -27],
              [35, -17],
              [35, -5],
              [28, 4],
            ],
            [
              [0, -23],
              [10, -29],
              [24, -27],
              [35, -17],
              [35, -5],
              [28, 4],
            ],
            [
              [-4, -20],
              [8, -28],
              [20, -24],
              [26, -14],
              [32, -5],
              [30, 6],
            ],
          ][D].map(([x, y]) => [x / FLAT, y]),
        ),
        1,
      ),
      over = turned(
        C,
        w,
        [
          [-26, 2],
          [-15, -7],
          [-4, -12],
          [7, -9],
          [14, -2],
          [23, 0],
          [32, 5],
        ],
        0.6,
      );
    const chives = [
      [
        [9, -2, -16, 1],
        [27, -9, 46, 1],
        [-20, -12, -30, 1],
      ],
      [
        [10, -2, -16, 1.2],
        [28, -8, 46, 1.15],
        [-19, -13, -30, 1.2],
      ],
      [[14, -5, -16, 1.5]],
    ][D];
    const sprouts = [
        [
          [-22, -7, -26],
          [-27, -3, -16],
          [-23, 1, -22],
          [-29, 4, -10],
          [-25, 9, -18],
          [-19, 4, 186],
        ],
        [
          [-22, -6, -24],
          [-28, -1, -14],
          [-25, 5, -20],
          [-27, 10, -8],
          [-20, 4, 184],
        ],
        [
          [-23, -5, -24],
          [-28, 1, -12],
          [-25, 8, -16],
          [-21, 4, 182],
        ],
      ][D],
      k = [1, 1.25, 1.4][D];
    const STEM =
      "M-9 1.200C-5 -2.600 2 -3 7 -1.200Q10 0 13 2.600Q9 1.900 6.400 1.300C2 -.5 -4 0 -7.600 3.600Z";
    const sprout = ([x, y, a]) =>
      move2(
        x,
        y,
        a,
        k,
        move2(0, Math.cos((a * Math.PI) / 180) * 1.5, 0, 1, fill(STEM, C.sproutLow)) +
          fill(STEM, C.sprout) +
          oval(-8.8, 2.4, 2.5, 1.7, C.bean, -50),
      );
    // crushed peanuts: small broken bits in a heap
    const heap = [
      [
        [4, 14],
        [9, 15],
        [14, 15],
        [19, 14],
        [7, 11],
        [11, 12],
        [16, 11],
        [20, 11],
        [13, 8],
      ],
      [
        [4, 14],
        [9.5, 15],
        [15, 15],
        [20.5, 13.5],
        [7, 11],
        [12, 11.5],
        [17.5, 10.5],
        [12, 7.8],
      ],
      [
        [4, 14],
        [12, 15],
        [20, 13.5],
        [8, 10],
        [16, 9.5],
      ],
    ][D];
    const nuts =
      fill(
        curve(
          [
            [2, 14],
            [6, 9],
            [12.5, 6.5],
            [18, 8.5],
            [23, 13.5],
            [12, 16],
          ],
          true,
        ),
        C.nutLow,
      ) +
      heap
        .map(([x, y], i) =>
          move2(
            x,
            y,
            Math.round(any(i * 5 + 2) * 60),
            [1.2, 1.45, 2.1][D],
            fill("M-2 1L-1.800 -1L.5 -1.800L2.200 -.2L1.200 1.700Z", C.nutLow) +
              fill("M-2 .3L-1.800 -1.200L.5 -2L2.100 -.5L.3 .9Z", i % 3 === 1 ? C.nutHigh : C.nut),
          ),
        )
        .join("");
    return (
      part("noodles", nest + drape) +
      part(
        "prawns",
        (D < 2 ? prawn(C, D, -9, -25, -42, "-.8 .8", true) : "") +
          prawn(
            C,
            D,
            ...[
              [9, -21, -62, "-.8 .8"],
              [9, -21, -62, "-.82 .82"],
              [0, -23, -50, "-.95 .95"],
            ][D],
          ),
      ) +
      part("noodle", over) +
      part("chives", chives.map((v) => chive(C, ...v)).join("")) +
      part("sprouts", sprouts.map(sprout).join("")) +
      part("lime", lime(C, 34, 5.5, [1, 1.1, 1.3][D], -14)) +
      part("nuts", nuts)
    );
  };

  // size: [where the middle of the rim is, how large]
  const AT = { 104: [51, 61.5, 1], 72: [35.5, 44.5, 0.72], 44: [22, 28, 0.455] };
  const dish =
    (food) =>
    ({ C, theme, width }) => {
      const [x, y, k] = AT[width],
        c = { ...C, ...HUES[theme] };
      return place(C, width, move2(x, y, 0, k, plate(c, food(c, { 104: 0, 72: 1, 44: 2 }[width]))));
    };
  return { "fried-rice": dish(friedRice), "pad-thai": dish(padThai) };
})();
// a shape with straight sides and soft corners
const soft = (points, r) =>
  points
    .map((p, i) => {
      const a = points.at(i - 1),
        b = points[(i + 1) % points.length],
        to = (q) => {
          const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
            k = Math.min(r, l / 2) / l;
          return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
        };
      return `${i ? "L" : "M"}${pt(to(a))}Q${pt(p)} ${pt(to(b))}`;
    })
    .join("") + "Z";
// size: one number, or "width height" for a thing that lies on the table and is seen shorter
const put = (x, y, turn, size, html) =>
  `<g transform="translate(${f1(x)} ${f1(y)})${turn ? ` rotate(${turn})` : ""}${size === 1 ? "" : ` scale(${size})`}">${html}</g>`;
// the plate of fried rice and pad thai, with nothing on it: 0, 0 is the middle of its rim, 46 its half width
const sweep = (r0, r1, a0, a1, c, x = 0, y = 0) => {
  const at = (r, a) =>
      pt([x + r * Math.cos((a * Math.PI) / 180), y + r * TILT * Math.sin((a * Math.PI) / 180)]),
    arc = (r, a, f) => `A${r} ${f1(r * TILT)} 0 0 ${f} ${at(r, a)}`;
  return fill(`M${at(r0, a0)}${arc(r0, a1, 1)}L${at(r1, a1)}${arc(r1, a0, 0)}Z`, c);
};
// five petals around one point
const bloom = (C, x, y, r) =>
  [0, 1, 2, 3, 4]
    .map((i) => {
      const q = i * 1.2566;
      return oval(x + Math.sin(q) * r, y - Math.cos(q) * r, r * 0.74, r * 0.74, C.bloom);
    })
    .join("") + oval(x, y, r * 0.5, r * 0.5, C.warmHigh);
const ring3 = (r, y, c, w) =>
  `<ellipse cy="${y}" rx="${r}" ry="${f1(r * TILT)}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
// its nib is at the left, its cap sits on its end
const marker = (C) =>
  fill("M-24 -.9L-17 -2.6V2.6L-24 1.4Q-25.5 .2 -24 -.9Z", C.nib) +
  fill("M-18 -2.4L-12 -4.2V4.2L-18 2.4Z", C.neck) +
  fill("M-12 -4.2H10V4.2H-12Z", C.pen) +
  fill("M-12 -3H10V-.4H-12Z", C.penHigh) +
  fill("M-12 2.2H10V4.2H-12Z", C.penLow) +
  fill("M6 -5.2H24Q26 -5.2 26 -3.2V3.2Q26 5.2 24 5.2H6Z", C.cap) +
  fill("M6 -3.8H23V-1H6Z", C.capHigh);
const q2 = (u, v, w) => `Q${pt([0, 1].map((i) => 2 * v[i] - (u[i] + w[i]) / 2))} ${pt(w)}`;
const bare = (C, few) => {
  const R = 46,
    ry = R * TILT;
  return (
    oval(13, 19.5, 40, 6.5, C.cast) +
    part(
      "plate",
      fill(`M${-R} 0C${-R} 9 -30 23.5 0 23.5S${R} 9 ${R} 0Z`, C.bowl) +
        fill(`M14 23C34 20.5 ${R} 8.5 ${R} 0L30 12Z`, C.bowlLow) +
        oval(0, 0, R, ry, C.rim) +
        `<ellipse rx="${R - 2.8}" ry="${f1((R - 2.8) * TILT)}" fill="none" stroke="${C.ringBowl}" stroke-width="${few ? 2 : 1.1}"/>` +
        oval(0, 0, R - 7, ry - 2.8, C.bowl) +
        oval(0.8, 0.9, R - 8, ry - 3.6, C.inside) +
        oval(1.5, 3, 27, 9, C.bowl) +
        oval(1.9, 3.5, 26.2, 8.5, C.inside) +
        sweep(34, few ? 27 : 29, 188, 238, C.ice) +
        (few ? "" : sweep(34, 29, 246, 256, C.ice)),
    )
  );
};
// a rice cooker as in a Thai kitchen: white with a few flowers, one switch, a flat lid. 0, 0 is the middle of its foot, 25 its half width
const cooker = (C, few) =>
  fill("M-17 -2H-11L-11.5 3.6Q-14 5 -16 3.6ZM17 -2H11L11.5 3.6Q14 5 16 3.6Z", C.greenLow) +
  fill("M-22 -26.5H-30Q-34 -26.5 -34 -23.5T-30 -20L-22 -16.5Z", C.green) +
  fill("M22 -26.5H30Q34 -26.5 34 -23.5T30 -20L22 -16.5Z", C.greenLow) +
  fill("M-25 -30C-25 -14 -24.5 -7 -19 -2C-13 3.5 13 3.5 19 -2C24.5 -7 25 -14 25 -30Z", C.pot) +
  fill("M25 -30C25 -14 24.5 -7 19 -2C15 1.6 7 2.4 0 2.2C13 -1 17 -10 17 -23Z", C.potMid) +
  fill("M25 -30C25 -14 24.5 -7 19 -2C17 -.2 13 .9 9 1.5C18 -3 21.5 -11 21.5 -26Z", C.potLow) +
  oval(0, -30, 25.6, 10.2, C.pot) +
  oval(0, -30.4, 23.4, 9, C.lidLow) +
  part(
    "lid",
    fill(
      "M-22.5 -31.5C-21 -37 -11 -39.5 0 -39.5S21 -37 22.5 -31.5A22.5 8.4 0 0 1 -22.5 -31.5Z",
      C.lid,
    ) +
      fill(
        "M-20 -32C-18 -36 -10 -38.3 -3 -38.5C-9 -36 -12 -33 -12.5 -26.5Q-18 -28.5 -20 -32Z",
        C.lidHigh,
      ) +
      fill(
        "M22.5 -31.5C21 -37 12 -39.4 4 -39.5C12 -37 15 -32 14 -24.9A22.5 8.4 0 0 0 22.5 -31.5Z",
        C.lidLow,
      ) +
      fill("M-3 -44H3L4.5 -38Q0 -36.5 -4.5 -38Z", C.greenLow) +
      oval(0, -44.5, 8, 3, C.greenLow) +
      oval(0, -45.5, 8, 2.9, C.green) +
      oval(-2, -46, 4, 1.1, C.greenHigh),
  ) +
  fill(
    "M-15 -17Q-9 -15.6 -3 -15.4Q-1.4 -15.3 -1.5 -13.6L-2 -3.4Q-2.2 -1.8 -4 -1.9Q-10 -2.4 -14.5 -4.4Q-15.6 -5 -15.8 -6.4L-16.8 -15.6Q-16.9 -17.3 -15 -17Z",
    C.green,
  ) +
  fill("M-11.5 -10.5L-6 -9.6V-4.8L-11.3 -5.9Z", C.greenLow) +
  fill("M-11.5 -11.8L-6 -10.9V-7.9L-11.4 -9Z", C.pot) +
  (few
    ? bloom(C, 9, -12, 3.4)
    : bloom(C, 6.5, -9.5, 2.5) +
      bloom(C, 13.5, -15, 1.9) +
      bloom(C, 1.5, -17, 1.5) +
      fill(
        "M9 -5.5Q13 -9 16 -7Q13.5 -4 9 -5.5ZM7 -14.5Q7 -18.5 10.5 -19Q10.5 -15.5 7 -14.5Z",
        C.green,
      ));
// a flat dinner plate, its floor warm in the light of the lamp. 0, 0 is the middle of its rim, 46 its half width
const flat2 = (C, few) => {
  return (
    oval(9, 7.5, 45, 16.5, C.cast) +
    part(
      "plate",
      fill("M-46 0C-45 6 -34 21 0 21.5S45 6 46 0Z", C.bowlLow) +
        oval(0, 0, 46, 46 * TILT, C.plateLit) +
        ring3(43, 0, C.ringBowl, few ? 2.6 : 1.5) +
        oval(0, 0.6, 33, 33 * TILT, C.bowl) +
        oval(0, 1.6, 32, 12, C.plateFloor) +
        sweep(40, few ? 35 : 37, 194, 226, C.ice) +
        (few ? "" : sweep(40, 37, 231, 238, C.ice)),
    )
  );
};
const wisp = (C, [x, y, a, k]) =>
  put(
    x,
    y,
    a,
    k,
    fill(
      "M-2 4C-8 -6 4 -11 -.5 -19C-3.5 -24 -1 -28 2 -31C1 -26 6.5 -22 5.5 -15C5 -8 -2 -6 3 4Q.5 6 -2 4Z",
      C.steam,
    ),
  );
const cover = (C, { at: [x, y], rx, h, n, rows, rim, knob: k }) => {
  const ry = rx * 0.3,
    step = 180 / n,
    on = (t, p) => {
      const a = (t * Math.PI) / 180,
        b = (p * Math.PI) / 180;
      return [
        x + rx * Math.cos(b) * Math.sin(a),
        y + ry * Math.cos(b) * Math.cos(a) - h * Math.sin(b),
      ];
    };
  const line = (t, from, to) => {
    const m = on(t, (from + to) / 2),
      a = on(t, from),
      b = on(t, to),
      c = on(t, (from * 3 + to) / 4),
      d = on(t, (from + to * 3) / 4);
    return q2(a, c, m) + q2(m, d, b);
  };
  const tones = (i) => (i + 0.5 > n * 0.7 ? C.weaveLow : C.weave)[i % 3],
    stripes = Array.from({ length: n }, (_, i) => {
      const a = -90 + i * step,
        b = a + step;
      return fill(
        `M${pt(on(a, 0))}${line(a, 0, 86)}L${pt(on(b, 86))}${line(b, 86, 0)}A${rx} ${f1(ry)} 0 0 1 ${pt(on(a, 0))}Z`,
        tones(i)[0],
      );
    }).join("");
  const p2 = (j) => 3 + (57 * j) / rows;
  // the weave, over and under: in the lower part, as the real ones have it. Above it the ribbons run straight to the knob
  const weave = Array.from({ length: n }, (_, i) => {
    const a = -90 + i * step;
    let d = "";
    for (let j = 0; j < rows; j++) {
      const s = a + (j % 2 ? step / 2 : 0),
        e = s + step / 2;
      d += `M${pt(on(s, p2(j)))}L${pt(on(e, p2(j)))} ${pt(on(e, p2(j + 1)))} ${pt(on(s, p2(j + 1)))}`;
    }
    return fill(d, tones(i)[1]);
  }).join("");
  const R = rx + rim * 0.6,
    hoop =
      oval(x, y + rim, R, ry + rim * 0.35, C.caneLow) +
      oval(x, y + rim * 0.55, R, ry + rim * 0.35, C.cane) +
      `<ellipse cx="${x}" cy="${f1(y + rim * 0.7)}" rx="${f1(R - rim * 0.3)}" ry="${f1(ry + rim * 0.1)}" stroke="${C.caneHigh}" stroke-width="${f1(rim * 0.75)}" fill="none" stroke-dasharray="${f1(rim * 0.55)} ${f1(rim * 0.2)}"/>`;
  const top = y - h;
  return part(
    "cover",
    hoop +
      fill(
        `M${f1(x - rx)} ${y}A${rx} ${f1(Math.hypot(h, ry))} 0 0 1 ${f1(x + rx)} ${y}Z`,
        C.weave[0][1],
      ) +
      stripes +
      weave +
      put(
        x,
        top,
        0,
        k,
        oval(0, 0.6, 8, 2.8, C.caneLow) +
          oval(0, -0.4, 8, 2.7, C.cane) +
          oval(-0.6, -0.8, 6.4, 1.9, C.caneHigh) +
          fill(
            "M-2 -1C-1.5 -3 -3.8 -3.8 -3.8 -6.2C-3.8 -8.8 3.8 -8.8 3.8 -6.2C3.8 -3.8 1.5 -3 2 -1Q0 0 -2 -1Z",
            C.cane,
          ) +
          oval(-1, -7, 1.7, 1, C.caneHigh),
      ),
  );
};
// ---- places
const places = (() => {
  // The three places without a dish to name: a clean plate with the cutlery still wrapped, the takeaway box that waits for a name, the food cover that hides dinner until tonight.
  const MORE = {
    light: {
      floor: "#94b5e0",
      steel: "#7f9cba",
      steelHigh: "#eaf2f8",
      steelLow: "#5d7c9c",
      cloth: "#ffffff",
      clothMid: "#e9edf4",
      clothLow: "#c3cddd",
      band: "#e2694f",
      pot: "#fdfcf5",
      potMid: "#e3e9ee",
      potLow: "#bfccda",
      green: "#8cc063",
      greenLow: "#669f45",
      greenHigh: "#b2d984",
      lid: "#b8c9d8",
      lidHigh: "#eff5f8",
      lidLow: "#8da4ba",
      bloom: "#ef7f64",
      plateLit: "#a9c8ec",
      plateFloor: "#8db1de",
      foam: "#f4e3c3",
      foamLeft: "#ead3ac",
      foamSide: "#e2c89e",
      foamLow: "#cdae82",
      foamDeep: "#9d7753",
      gap: "#a5563a",
      warm: "#f0954a",
      warmHigh: "#ffc76e",
      warmLow: "#cf6d33",
      sticker: "#f07a5f",
      stickerLow: "#d65d49",
      paper: "#ffffff",
      paperLow: "#f0eee6",
      pen: "#3d8496",
      penHigh: "#74b3c0",
      penLow: "#2a6475",
      cap: "#2d4f74",
      capHigh: "#4a7099",
      neck: "#dbe6ec",
      nib: "#1f3550",
      steam: "#ffffff",
      weave: [
        ["#f07a5f", "#d65d49"],
        ["#fff3dc", "#ead6b4"],
        ["#ffcf62", "#eaae45"],
      ],
      weaveLow: [
        ["#d9634d", "#bd4b3c"],
        ["#ead9bd", "#d0b894"],
        ["#e9b04c", "#cc9038"],
      ],
      cane: "#b9794c",
      caneHigh: "#dba06b",
      caneLow: "#9d6844",
    },
    dark: {
      floor: "#7c9fd0",
      steel: "#7793b1",
      steelHigh: "#e3edf5",
      steelLow: "#52708f",
      cloth: "#fbfaf6",
      clothMid: "#dfe3ec",
      clothLow: "#aab6ca",
      band: "#d9644c",
      pot: "#d4dacf",
      potMid: "#b8c6cb",
      potLow: "#90a5b5",
      green: "#74a85d",
      greenLow: "#548849",
      greenHigh: "#95c078",
      lid: "#8ea9b8",
      lidHigh: "#c4d6d9",
      lidLow: "#67879b",
      bloom: "#cd7e68",
      plateLit: "#98b9e2",
      plateFloor: "#7b9fd1",
      foam: "#ecd9b6",
      foamLeft: "#dcc49c",
      foamSide: "#cdb48c",
      foamLow: "#b0946e",
      foamDeep: "#765740",
      gap: "#7a3d2c",
      warm: "#e98d45",
      warmHigh: "#ffc872",
      warmLow: "#bb5f30",
      sticker: "#e8735a",
      stickerLow: "#c9553f",
      paper: "#fffdf6",
      paperLow: "#e6e0d2",
      pen: "#3f8a9b",
      penHigh: "#76b4c1",
      penLow: "#285b6a",
      cap: "#1e4766",
      capHigh: "#3d7896",
      neck: "#cfdce4",
      nib: "#14283f",
      steam: "#cfe6e6",
      weave: [
        ["#ec765b", "#cb5543"],
        ["#fbecd2", "#dcc6a4"],
        ["#f6d07a", "#dfb068"],
      ],
      weaveLow: [
        ["#c95846", "#a84236"],
        ["#d9c6a8", "#b9a17f"],
        ["#d5a450", "#b27f38"],
      ],
      cane: "#a0643f",
      caneHigh: "#c98c5b",
      caneLow: "#70422c",
    },
  };

  // spoon and fork, 60 long, heads up, around their middle. The fork has four prongs, few: three
  const HANDLE = "M-1.4 -10C-1.6 4 -2.6 20 -2.8 27Q-2.8 30 0 30T2.8 27C2.6 20 1.6 4 1.4 -10Z",
    LIT = "M-1.4 -10C-1.6 4 -2.6 20 -2.8 27Q-2.8 30 0 30V-10Z";
  const spoon = (C) =>
    fill(HANDLE, C.steel) +
    fill(LIT, C.steelHigh) +
    fill(
      "M0 -30C5 -30 7.4 -25 7.4 -20C7.4 -14 4 -9.5 1.4 -7H-1.4C-4 -9.5 -7.4 -14 -7.4 -20C-7.4 -25 -5 -30 0 -30Z",
      C.steelHigh,
    ) +
    fill(
      "M.6 -28C4.4 -28 5.8 -23.5 5.8 -20C5.8 -15 2.8 -11 .6 -10.4C-2.4 -11.4 -4.8 -15.4 -4.8 -20C-4.8 -24 -3 -28 .6 -28Z",
      C.steel,
    ) +
    fill(
      "M.6 -28C4.4 -28 5.8 -23.5 5.8 -20C5.8 -15 2.8 -11 .6 -10.4C3.5 -15 4 -23 .6 -28Z",
      C.steelLow,
    );
  const fork = (C, few) => {
    const [w, step] = few ? [1.5, 5] : [1.1, 3.55],
      at3 = few ? [-1, 0, 1] : [-1.5, -0.5, 0.5, 1.5],
      prong = (i) =>
        fill(
          `M${f1(i * step - w)} -17V-29Q${f1(i * step)} -31.5 ${f1(i * step + w)} -29V-17Z`,
          i > 0.1 ? C.steel : C.steelHigh,
        );
    return (
      fill(HANDLE, C.steel) +
      fill(LIT, C.steelHigh) +
      at3.map(prong).join("") +
      fill(
        "M-6.4 -19H6.4V-17C6.4 -12 3.4 -10 1.4 -7H-1.4C-3.4 -10 -6.4 -12 -6.4 -17Z",
        C.steelHigh,
      ) +
      fill("M1.5 -19H6.4V-17C6.4 -12 3.4 -10 1.4 -7H0C2.4 -11 3 -14 1.5 -19Z", C.steel)
    );
  };

  // spoon and fork, still rolled in a paper napkin, with a rubber band around it. 60 long, heads up
  const roll = (C, few) =>
    put(-3.8, -2, -4, 1, fork(C, few)) +
    put(4.6, -3, 5, 1, spoon(C)) +
    fill("M-9.5 -8L9.5 -12V33Q0 38 -9.5 33Z", C.cloth) +
    fill("M4 -10.8L9.5 -12V33Q7 34.6 4 35.2Z", C.clothMid) +
    fill("M9.5 -12L9.5 16L-9.5 31V27L6 9Z", C.clothLow) +
    fill("M9.5 -12V13L-9.5 27.5Z", C.clothMid) +
    fill("M-10 7Q0 11 10 7V10.6Q0 14.6 -10 10.6Z", C.band);
  // roll: where the wrapped spoon and fork lie across the plate, their turn and size. They lie, so they are seen half as high
  const BARE = {
    104: { cooker: [21, 47.6, 0.45], at: [57, 65.5, 0.9], roll: [60, 65.8, 64, 0.84] },
    72: { cooker: [15, 34.9, 0.32], at: [39.5, 47.5, 0.63], roll: [41.5, 47.8, 64, 0.61] },
    44: { cooker: [11.5, 22, 0.22], at: [24, 29, 0.41], roll: [25.2, 29, 62, 0.45] },
  };
  const didNotEat = (C, W) => {
    const Z = BARE[W],
      few = W === 44,
      [cx, cy, ck] = Z.cooker,
      [x, y, a, k] = Z.roll,
      low = {
        ...C,
        steel: C.bowlLow,
        steelHigh: C.bowlLow,
        steelLow: C.bowlLow,
        cloth: C.bowlLow,
        clothMid: C.bowlLow,
        clothLow: C.bowlLow,
        band: C.bowlLow,
      },
      lie = (c, d) =>
        `<g transform="translate(${f1(x + d)} ${f1(y + d)}) scale(1 .56) rotate(${a}) scale(${k})">${roll(c, few)}</g>`;
    return place(
      C,
      W,
      oval(cx + 10 * ck, cy + 1, 27 * ck, 7 * ck, C.cast) +
        part("cooker", put(cx, cy, 0, ck, cooker(C, few))) +
        put(Z.at[0], Z.at[1], 0, Z.at[2], flat2(C, few)) +
        part("roll", lie(low, W * 0.012) + lie(C, 0)),
    );
  };

  // a box as from a stall, hinged at the left. Each line is [height in the picture, half width]. Its lid is turned around the hinge, so the food shows at the right
  const BOX = {
    104: {
      x: 43,
      top: [
        [33, 24],
        [49, 27.5],
      ],
      seam: [
        [40, 31.5],
        [61, 36],
      ],
      foot: [78, 28],
      open: -14,
      label: [11, 36, 56],
      pen: [70, 81.5, -9, 0.6],
      r: 2,
      steam: [
        [73.6, 53.5, 15, ".85 1.1"],
        [88.5, 47, 14, ".65 .8"],
      ],
    },
    72: {
      x: 30,
      top: [
        [23.5, 17],
        [35, 19.5],
      ],
      seam: [
        [28.5, 22.5],
        [44, 25.5],
      ],
      foot: [56, 20],
      open: -14,
      label: [8, 26, 41],
      pen: [50, 58.5, -9, 0.44],
      r: 1.6,
      steam: [
        [51.8, 38.2, 15, ".62 .8"],
        [62, 33.5, 12, ".48 .58"],
      ],
    },
    44: {
      x: 17.5,
      top: [
        [15, 10.2],
        [21.5, 11.8],
      ],
      seam: [
        [18, 13.5],
        [27.5, 15.3],
      ],
      foot: [35, 12],
      open: -16,
      label: [5.2, 16.2, 25.5],
      pen: [30.4, 36.4, -9, 0.32],
      r: 1.2,
      steam: [
        [30.8, 24.2, 13, ".46 .54"],
        [37.6, 21.5, 12, ".36 .4"],
      ],
    },
  };
  const ownDish = (C, W) => {
    const Z = BOX[W],
      X = Z.x,
      [[tb, tbw], [tf, tfw]] = Z.top,
      [[sb, sbw], [sf, sfw]] = Z.seam,
      [fy, fw] = Z.foot,
      lip = W * 0.03,
      shape = (points, c, r = Z.r) => fill(soft(points, r), c);
    const [lw, l0, l1] = Z.label,
      wide = (y) =>
        y < tf
          ? (tbw + ((tfw - tbw) * (y - tb)) / (tf - tb)) / tfw
          : 1 + ((y - tf) / (sf - tf)) * (sfw / tfw - 1) * 0.8;
    const label = (g, c, low) => {
      const a = l0 + g * 0.8,
        b = l1 - g * 0.9,
        w = (y) => wide(y) * lw - g,
        flat = [
          [X - w(a), a],
          [X + w(a), a],
          [X + w(tf), tf],
          [X + w(b), b],
          [X - w(b), b],
          [X - w(tf), tf],
        ];
      return (
        shape(flat, c, W * 0.012) +
        fill(
          `M${f1(X - w(tf))} ${tf}H${f1(X + w(tf))}L${f1(X + w(b) - 0.4)} ${f1(b)}H${f1(X - w(b) + 0.4)}Z`,
          low,
        )
      );
    };
    const face = (...v) => {
      const c = v.pop();
      return fill(`M${v.map(([a, b]) => `${f1(X + a)} ${f1(b)}`).join("L")}Z`, c);
    };
    const bar = (c, low) =>
      shape(
        [
          [X - sfw - 0.8, sf - lip / 2],
          [X + sfw + 0.8, sf - lip / 2],
          [X + sfw + 0.8, sf + lip / 2],
          [X - sfw - 0.8, sf + lip / 2],
        ],
        c,
        lip / 2,
      ) +
      fill(
        `M${f1(X - sfw + 1)} ${f1(sf + lip / 2)}H${f1(X + sfw - 1)}L${f1(X + sfw - 2.2)} ${f1(sf + lip / 2 + W * 0.013)}H${f1(X - sfw + 2.2)}Z`,
        low,
      );
    // what is inside: only warm, and no dish that has a name
    const u = sfw / 36,
      food = (c, ...v) =>
        fill(
          `M${v
            .map(([a, b]) => `${f1(X + a * u)} ${f1(sf - b * u)}`)
            .join(" ")
            .replace(" ", " C")
            .replace(/^(\S+) C/, "$1 ")
            .replace(/^(\S+ \S+) /, "$1C")}Z`,
          c,
        );
    const tray =
      shape(
        [
          [X - sfw + 2, sf],
          [X + sfw - 2, sf],
          [X + fw, fy],
          [X - fw, fy],
        ],
        C.foamSide,
      ) +
      fill(
        `M${f1(X + sfw * 0.66)} ${sf}H${f1(X + sfw - 2)}L${f1(X + fw)} ${f1(fy - Z.r)}Q${f1(X + fw - 0.4)} ${fy} ${f1(X + fw - Z.r)} ${fy}H${f1(X + fw * 0.6)}Z`,
        C.foamLow,
      );
    const inside =
      shape(
        [
          [X - sbw, sb],
          [X + sbw, sb],
          [X + sfw + 0.6, sf],
          [X - sfw - 0.6, sf],
        ],
        C.foam,
      ) +
      face(
        [-sbw + 2 * u, sb + 1.5 * u],
        [sbw - 2 * u, sb + 1.5 * u],
        [sfw - 2 * u, sf],
        [2 * u - sfw, sf],
        C.gap,
      ) +
      part(
        "food",
        food(
          C.warmLow,
          [-30, -1],
          [-12, 6],
          [-4, 12],
          [6, 13],
          [12, 20],
          [22, 21],
          [26, 15],
          [31, 14],
          [33, 8],
          [34, -1],
        ) +
          food(
            C.warm,
            [-22, -1],
            [-8, 5],
            [0, 9],
            [8, 10],
            [13, 16],
            [20, 17],
            [24, 11],
            [28, 11],
            [30, 5],
            [31, -1],
          ) +
          food(
            C.warmHigh,
            [0, -1],
            [4, 4],
            [9, 4],
            [13, 9],
            [16, 12],
            [19, 11],
            [21, 6],
            [24, 6],
            [26, 3],
            [27, -1],
          ),
      );
    const lid =
      shape(
        [
          [X - sbw, sb],
          [X + sbw, sb],
          [X + sfw + 0.6, sf],
          [X - sfw - 0.6, sf],
        ],
        C.foam,
      ) +
      face(
        [-sfw + 2, sf],
        [-tfw, tf],
        [2 - tfw, tf],
        [2 - tbw, tb + 0.4],
        [0.8 - tbw, tb + 0.4],
        [-sbw + 1.5, sb + 0.6],
        C.foamLeft,
      ) +
      face(
        [sfw - 2, sf],
        [tfw, tf],
        [tfw - 2, tf],
        [tbw - 2, tb + 0.4],
        [tbw - 0.8, tb + 0.4],
        [sbw - 1.5, sb + 0.6],
        C.foamLow,
      ) +
      face([-sfw + 2, sf], [-tfw, tf], [tfw, tf], [sfw - 2, sf], C.foamSide) +
      shape(
        [
          [X - tbw, tb],
          [X + tbw, tb],
          [X + tfw, tf + 0.2],
          [X - tfw, tf + 0.2],
        ],
        C.foam,
      ) +
      bar(C.foam, C.foamDeep) +
      label(0, C.sticker, C.stickerLow) +
      label(W * 0.016, C.paper, C.paperLow);
    return place(
      C,
      W,
      oval(X + W * 0.09, fy - 1, fw * 1.15, W * 0.045, C.cast) +
        part(
          "box",
          inside +
            tray +
            bar(C.foam, C.foamDeep) +
            part("lid", lid, `rotate(${Z.open} ${f1(X - sfw)} ${sf})`),
        ) +
        part("steam", Z.steam.map((v) => wisp(C, v)).join("")) +
        part(
          "pen",
          put(
            Z.pen[0] + W * 0.008,
            Z.pen[1] + 3.4 * Z.pen[3],
            Z.pen[2],
            Z.pen[3],
            fill("M-16 -1L-8 -4H25V4.2H-7Z", C.cast),
          ) + put(...Z.pen, marker(C)),
        ),
    );
  };

  // a food cover (fa chi): a woven dome that stands over dinner and keeps it for tonight
  const COVER = {
    104: {
      at: [68, 38],
      rx: 27,
      h: 23,
      n: 7,
      rows: 5,
      rim: 3,
      knob: 0.85,
      dish: [75, 40, 0.42],
      plate: [44, 65.5, 0.68],
      fork: [7.4, 64, ".62 .42"],
      spoon: [81.5, 68, ".62 .42"],
    },
    72: {
      at: [47, 27.5],
      rx: 19.5,
      h: 16.5,
      n: 7,
      rows: 5,
      rim: 2.4,
      knob: 0.64,
      dish: [52, 29, 0.3],
      plate: [32.5, 47.5, 0.455],
      fork: [7.2, 44.5, ".44 .29"],
      spoon: [57.6, 48.5, ".44 .29"],
    },
    44: {
      at: [28.3, 18],
      rx: 12.8,
      h: 10.3,
      n: 5,
      rows: 4,
      rim: 1.8,
      knob: 0.46,
      dish: [31.8, 18.6, 0.2],
      plate: [20, 29.5, 0.3],
      fork: [3.6, 27.5, ".36 .23"],
      spoon: [37, 29, ".36 .23"],
    },
  };
  // tonight's dish is a little too high, so the cover sits askew on it
  const lookAtYourPlate = (C, W) => {
    const Z = COVER[W],
      few = W === 44,
      [x, y] = Z.at,
      dark = { ...C, steel: C.cast, steelHigh: C.cast, steelLow: C.cast },
      s = W * 0.01,
      lay = (name, v, draw) =>
        part(
          name,
          put(v[0] + s, v[1] + s, 0, v[2], draw(dark, few)) +
            put(...v.slice(0, 2), 0, v[2], draw(C, few)),
        );
    const dish = put(
      Z.dish[0],
      Z.dish[1],
      0,
      Z.dish[2],
      fill("M-46 -6C-46 12 -28 30 0 30S46 12 46 -6Z", C.bowl) +
        fill("M14 29C34 26 46 10 46 -6H28C28 10 24 22 14 29Z", C.bowlLow) +
        oval(0, -6, 46, 14, C.rim) +
        oval(0, -6, 40, 11, C.warmLow),
    );
    return place(
      C,
      W,
      oval(x + Z.rx * 0.25, y + Z.rx * 0.24, Z.rx * 1.02, Z.rx * 0.26, C.cast) +
        dish +
        `<g transform="rotate(-11 ${f1(x - Z.rx)} ${y})">${cover(C, Z)}</g>` +
        put(Z.plate[0], Z.plate[1], 0, Z.plate[2], bare(C, few)) +
        lay("fork", Z.fork, fork) +
        lay("spoon", Z.spoon, spoon),
    );
  };
  const at =
    (draw) =>
    ({ C, theme, width }) =>
      draw({ ...C, ...MORE[theme] }, width);
  return {
    "did-not-eat": at(didNotEat),
    "own-dish": at(ownDish),
    "look-at-your-plate": at(lookAtYourPlate),
  };
})();
const ALL = { ...bowls, ...plates, ...places },
  ORDER = [
    "soup-not-spicy",
    "soup-a-bit-spicy",
    "soup-very-spicy",
    "noodles",
    "fried-rice",
    "pad-thai",
    "did-not-eat",
    "own-dish",
    "look-at-your-plate",
  ];
export default {
  names: ORDER.filter((n) => ALL[n]),
  draw: ({ name, theme, width }) => ALL[name]({ theme, width, C: { ...COLOURS[theme] } }),
};
