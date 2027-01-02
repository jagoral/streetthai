// Ploy at work: her desk at noon, lunch for two in a shophouse, and one curry for four. One hand, one coffee, three places to stand.

const C = {
  light: {
    wt: "#bfeaf2",
    riceV: "#dcd8e8",
    peelD: "#f4e2b6",
    pf: "#d9f0ec",
    pbU: "#4f9aa6",
    pbD: "#b4dcd9",
    pb: "#fbfffd",
    riceS: "#e9dedc",
    laceL: "#efbb7c",
    lace: "#b9713a",
    hbL: "#94ab4e",
    hb: "#5f6b28",
    kpD: "#a0553c",
    kpL: "#e0996a",
    kp: "#b9633f",
    swL: "#f5d3bb",
    sw: "#e8664c",
    sun: "#fff6dc",
    chL: "#b9e4e2",
    chD: "#4d98a8",
    ch: "#7cc4cb",
    clear: "#ffffff",
    clearO: 0.5,
    cupD: "#9a8ccb",
    lidL: "#ffffff",
    lidM: "#e3dcf5",
    lidD: "#b9aede",
    wet: "#dcd0ea",
    milk: "#fff4e2",
    c1: "#f9d9b4",
    c2: "#e0a070",
    c3: "#b86f49",
    top: "#cf8a5e",
    ice: ["#ffffff", "#d9e1f8", "#aebae8"],
    iceB: ["#eab68a", "#d2905f", "#c17d52"],
    straw: "#8d5fb8",
    strawL: "#b692dd",
    inD: "#8a4a5c",
    peel: "#fffdf4",
    tb: "#fbab8f",
    tbD: "#de7462",
    floor: "#b3a7e0",
    street: "#fffdf3",
    far1: "#e8e1f3",
    far2: "#fffdf3",
    far3: "#d9ecea",
    sh1: "#d9d1f2",
    sh2: "#a99cda",
    tubeL: "#ebe6fa",
    glowW: "#cabfed",
    pl: "#dff4f0",
    pw: "#ffffff",
    pwD: "#dfe2f5",
    pwU: "#b4b9e0",
    rice: "#ffffff",
    riceD: "#e3daee",
    egg: "#ffffff",
    yolk: "#ffc53d",
    yolkL: "#ffe08a",
    mt: "#bf7352",
    mtL: "#dc9a72",
    leaf: "#64973c",
    leafL: "#94bd60",
    leafD: "#648f34",
    chil: "#e0523f",
    chilL: "#f58a70",
    jar: "#e9eefa",
    jr: "#c94f3c",
    js: "#ffffff",
    jv: "#dbe0a0",
    jf: "#c98c66",
    fan: "#f6f3fd",
    fanD: "#a597d8",
    blade: "#c5bbea",
    tab: "#aa9ddf",
    p1: "#cdc2ef",
    p2: "#fdf3d3",
    bw: "#fffaf0",
    bwD: "#e6dbe6",
    bwU: "#b9b4de",
    bwR: "#3f5f9a",
    cu: "#ee7b4c",
    cuL: "#f9a97c",
    cuD: "#d65f3c",
    cuO: "#e06a41",
    au: "#8fb35c",
    auL: "#c2d894",
    auF: "#f4f1da",
    cuc: "#dcebb4",
    cucD: "#7fae55",
    mug: "#4a7fc0",
    mugL: "#7ba8dc",
    mugD: "#3a6199",
    tea: "#c9885c",
    cac: "#3fa08f",
    cacL: "#86cbb4",
    cacD: "#2f827c",
    pot: "#e58a68",
    potD: "#c9684f",
    soil: "#7d6070",
    flo: "#f58fa6",
    tis: "#ffffff",
    tisD: "#d8dcf2",
    wat: "#e2f1f6",
    bn: "#fbdd3e",
    bnL: "#fff07c",
    bnD: "#dcb62c",
    bnN: "#c6cf58",
    bnT: "#6d5a52",
    bnC: "#a08a74",
    bnF: "#b8923a",
    ceil: "#ece7fa",
    off: "#b9ade2",
    tube: "#d8d0f3",
    blind: "#fbf9ff",
    slat: "#e6dff7",
    rail: "#f3effc",
    railD: "#a597d8",
    wall: "#cabfed",
    wallD: "#b8abe3",
    w1: "#ddd2ec",
    w2: "#f9ebcf",
    desk: "#b0a4df",
    d1: "#d8c9e2",
    d2: "#fff0c6",
    b: "#f07a5f",
    l: "#fba48b",
    d: "#d65d49",
    u: "#bb4a3f",
    rim: "#fffaf0",
    rimD: "#f0d3cb",
    st: "#8a95c6",
    stL: "#e6ebfa",
    stM: "#a6b0dc",
    stD: "#626da6",
    lamp: "#2d4f74",
    lit: "#4a7099",
    lampD: "#1f3a58",
    glow: "#fffbe6",
    scr: "#eaf0fd",
    scrB: "#2d4f74",
    win: "#ffffff",
    bar: "#b9c6ee",
    bar2: "#f6b7a5",
    key: "#aea2da",
    kb: "#8d80c6",
    kbD: "#7a6db6",
    n2: "#f8a9b4",
    n3: "#a9e0d6",
    nl: "#8f83c9",
    sh: "#6a34b0",
    so: 0.2,
  },
  dark: {
    wt: "#a3b9ea",
    riceV: "#cdc3d6",
    peelD: "#e3cd98",
    pf: "#c9e0dc",
    pbU: "#3f7d92",
    pbD: "#9cc4c6",
    pb: "#f4f8f2",
    riceS: "#dacdcb",
    laceL: "#dcaa72",
    lace: "#a9683a",
    hbL: "#85994a",
    hb: "#55632c",
    kpD: "#8a4738",
    kpL: "#d08b60",
    kp: "#a95a3c",
    swL: "#f6d9c3",
    sw: "#e8664c",
    sun: "#332c72",
    chL: "#68a9b8",
    chD: "#2b5c7a",
    ch: "#41809a",
    clear: "#cfc4ff",
    clearO: 0.26,
    cupD: "#8d80cc",
    lidL: "#d6cdf4",
    lidM: "#9a8fce",
    lidD: "#5e529c",
    wet: "#8f7fb8",
    milk: "#fbe6d2",
    c1: "#f1c6a0",
    c2: "#d4915f",
    c3: "#a9633f",
    top: "#c07c54",
    ice: ["#f6f1ff", "#c9c0ea", "#8a7cb8"],
    iceB: ["#dfa67c", "#c48458", "#b3724a"],
    straw: "#8c68c4",
    strawL: "#b596dc",
    inD: "#6d3c50",
    peel: "#fdf3cc",
    tb: "#f18468",
    tbD: "#a94a62",
    floor: "#241f56",
    street: "#2a2c70",
    far1: "#3a3b86",
    far2: "#d8a27e",
    far3: "#46509a",
    sh1: "#5a5299",
    sh2: "#2b265f",
    tubeL: "#fff6d8",
    glowW: "#7a62a4",
    pl: "#d8efe9",
    pw: "#fbf6ee",
    pwD: "#d3cbe2",
    pwU: "#8680b8",
    rice: "#fffaf0",
    riceD: "#dccfe0",
    egg: "#fffdf6",
    yolk: "#ffdd80",
    yolkL: "#fff0c0",
    mt: "#b0674a",
    mtL: "#d08d68",
    leaf: "#578a38",
    leafL: "#86b057",
    leafD: "#427034",
    chil: "#d94c3b",
    chilL: "#ee806a",
    jar: "#c9cbe8",
    jr: "#b8432f",
    js: "#f3ecf0",
    jv: "#c9ce8a",
    jf: "#b57a58",
    fan: "#a79bd6",
    fanD: "#4a4188",
    blade: "#6e62ac",
    tab: "#2b2666",
    p1: "#5d4e9d",
    p2: "#f7deb2",
    bw: "#fff4e4",
    bwD: "#d4c2cc",
    bwU: "#7f76ae",
    bwR: "#34508c",
    cu: "#ea754a",
    cuL: "#f5a075",
    cuD: "#cf5a3b",
    cuO: "#db653f",
    au: "#82a552",
    auL: "#b4cb86",
    auF: "#efebd2",
    cuc: "#cfe0a6",
    cucD: "#6f9c4c",
    mug: "#4677b8",
    mugL: "#729ed4",
    mugD: "#30518a",
    tea: "#b87a54",
    cac: "#3a9486",
    cacL: "#7bbda8",
    cacD: "#286f70",
    pot: "#dc8062",
    potD: "#b85c4a",
    soil: "#5a4460",
    flo: "#ee879e",
    tis: "#fbf6f4",
    tisD: "#c9c2dc",
    wat: "#a9bcdc",
    bn: "#f3dc55",
    bnL: "#fdf093",
    bnD: "#c9ad3e",
    bnN: "#b5bf55",
    bnT: "#5a4650",
    bnC: "#8d786c",
    bnF: "#a5873c",
    ceil: "#2b265f",
    off: "#1a1543",
    tube: "#3b357c",
    blind: "#3a3578",
    slat: "#302b69",
    rail: "#5a5299",
    railD: "#1f1a4b",
    wall: "#39327a",
    wallD: "#302a6a",
    w1: "#5a4a98",
    w2: "#dcb78c",
    desk: "#2a2564",
    d1: "#6b599e",
    d2: "#fbe3b2",
    b: "#f07a5f",
    l: "#fa9f86",
    d: "#d25b48",
    u: "#a8433c",
    rim: "#fff1e2",
    rimD: "#d9b4b0",
    st: "#8f99c9",
    stL: "#d9dff3",
    stM: "#a2aad6",
    stD: "#4f5896",
    lamp: "#1b194f",
    lit: "#4c4f9e",
    lampD: "#131138",
    glow: "#fff0b8",
    scr: "#7a72bd",
    scrB: "#14123a",
    win: "#a9a3dc",
    bar: "#7a72bd",
    bar2: "#d9826f",
    key: "#3a3579",
    kb: "#171445",
    kbD: "#110e36",
    n2: "#a8688c",
    n3: "#4f9396",
    nl: "#4a4287",
    sh: "#2a1068",
    so: 0.4,
  },
};
const n = (v) => +v.toFixed(1);
const P = (d, f, m = "") => `<path d="${d}" fill="${f}"${m}/>`;
const S = (d, c, w, m = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${m}/>`;
const O = (x, y, rx, ry, f) =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}"/>`;
const G = (x, y, s, h, r = 0, p = "") =>
  `<g transform="translate(${n(x)} ${n(y)})${r ? ` rotate(${r})` : ""}${s === 1 ? "" : ` scale(${s})`}"${p ? ` data-part="${p}"` : ""}>${h}</g>`;
const cast = (c, x, y, rx, ry, dx, dy, o = 1) => {
  const l = Math.hypot(dx / rx, dy / ry),
    u = (-dy / ry / l) * rx,
    v = (dx / rx / l) * ry,
    A = `A${n(rx)} ${n(ry)} 0 0 1 `;
  return P(
    `M${n(x + u)} ${n(y + v)}${A}${n(x - u)} ${n(y - v)}L${n(x - u + dx)} ${n(y - v + dy)}${A}${n(x + u + dx)} ${n(y + v + dy)}Z`,
    c.sh,
    ` opacity="${n(c.so * o * 10) / 10}"`,
  );
};
const shadows = (c, list) =>
  `<g opacity="${c.so}">` +
  list
    .map(([x, y, rx, ry, dx, dy]) =>
      cast(c, x, y, rx, ry, dx, dy, 1).replace(/ opacity="[^"]*"/, ""),
    )
    .join("") +
  "</g>";
const vessel = (R, r, h, k) => {
  const q = (t) => R + (r - R) * t,
    s = ((R - r) * k) / h,
    a = Math.sqrt(1 - s * s),
    X = (t) => q(t) * a,
    Y = (t) => h * t + k * q(t) * s;
  const ring = (t, f, d = 0, y = 0) => O(0, h * t + y, q(t) - d, (q(t) - d) * k, f),
    wall = (t, u, f, m) =>
      P(
        `M${n(-X(t))} ${n(Y(t))}L${n(-X(u))} ${n(Y(u))}A${n(q(u))} ${n(q(u) * k)} 0 0 0 ${n(X(u))} ${n(Y(u))}L${n(X(t))} ${n(Y(t))}Z`,
        f,
        m,
      );
  const wave = (t, u, w, f) => {
    const d = k * q(u);
    return P(
      `M${n(-X(t))} ${n(Y(t))}L${n(-X(u))} ${n(Y(u))}Q${n(-X(u) * 0.55)} ${n(Y(u) + d * 0.8 + w)} 0 ${n(Y(u) + d * 0.8)}T${n(X(u))} ${n(Y(u))}L${n(X(t))} ${n(Y(t))}Z`,
      f,
    );
  };
  const at2 = (t, a3) =>
    `${n(X(t) * a3)} ${n(h * t + k * Math.sqrt(q(t) ** 2 - (X(t) * a3) ** 2))}`;
  const A2 = (t) => `A${n(q(t))} ${n(q(t) * k)} 0 0 `;
  const strip = (t, u, a1, a2, f, o) => {
    return P(
      `M${at2(t, a1)}L${at2(u, a1)}${A2(u)}0 ${at2(u, a2)}L${at2(t, a2)}${A2(t)}1 ${at2(t, a1)}Z`,
      f,
      o === 1 ? "" : ` opacity="${o}"`,
    );
  };
  return { q, X, Y, ring, wall, wave, strip };
};
const at3 = (v, d = 0) => `${n(3 - 0.2 * v + d)} ${n(v)}`;
const cup = (c, x, y, s, { R = 18, r = 12, h = 50, k = 0.29, lv = 0.26 } = {}) => {
  const V = vessel(R, r, h, k),
    I = vessel(R - 1.3, r - 1.3, h, k),
    straw = (a, b) =>
      S(`M${at3(a)}L${at3(b)}`, c.swL, 4.2) + S(`M${at3(a, 1)}L${at3(b, 1)}`, c.sw, 2.2),
    to = (t) => lv + t * (1 - lv);
  const ice = (u, v, a) =>
    `<g transform="translate(${u} ${n(v)}) rotate(${a})"><rect x="-4.8" y="-4.2" width="9.6" height="8.4" rx="2" fill="${c.ice[1]}"/><rect x="-4.8" y="-4.2" width="7" height="6" rx="2" fill="${c.ice[0]}"/></g>`;
  return G(
    x,
    y,
    s,
    O(0.5, h + 0.8, r + 3, (r + 3) * k * 1.05, c.wet) +
      V.wall(0, 1, c.clear, ` opacity="${c.clearO}"`) +
      straw(0, h * lv + 2) +
      I.wall(lv, 0.97, c.milk) +
      I.wave(lv, to(0.66), 3, c.c2) +
      I.wave(lv, to(0.42), -3, c.c3) +
      I.ring(lv, c.top) +
      S(`M${at3(h * lv + 2)}L${at3(h * 0.94)}`, c.sw, 3.4, ' opacity=".22"') +
      ice(-8, h * lv - 0.6, -14) +
      ice(9, h * lv - 1, 10) +
      ice(0.5, h * lv + 1.6, -4) +
      V.strip(0.06, 0.94, -0.84, -0.62, c.lidL, 0.55) +
      V.strip(0.1, 0.97, 0.7, 0.97, c.inD, 0.16) +
      S(
        `M${n(V.X(0) - 0.4)} ${n(V.Y(0))}L${n(V.X(1) - 0.4)} ${n(V.Y(1))}M${n(0.4 - V.X(0))} ${n(V.Y(0))}L${n(0.4 - V.X(1))} ${n(V.Y(1))}A${r} ${n(r * k)} 0 0 0 ${n(V.X(1) - 0.4)} ${n(V.Y(1))}`,
        c.cupD,
        0.8,
      ) +
      O(0, 1.3, R + 1.2, (R + 1.2) * k, c.lidD) +
      O(0, 0, R + 1.2, (R + 1.2) * k, c.lidL) +
      O(0, 0, R - 1.6, (R - 1.6) * k, c.lidM) +
      O(3.1, -0.6, 2.7, 2.7 * k + 0.3, c.lidD) +
      straw(-25, -0.6),
    0,
    "coffee",
  );
};
const body = (c, r, k, h, foot) => {
  const e = r * k,
    q = r * 0.975,
    at = (x) => n(h + e * Math.sqrt(1 - (x / q) ** 2)),
    X = (v) => n(r * v),
    f = r * 0.84;
  return (
    (foot
      ? P(
          `M${n(-f)} ${n(h + e * 0.3)}V${n(h + e * 0.3 + 4.6)}A${n(f)} ${n(e * 0.9)} 0 0 0 ${n(f)} ${n(h + e * 0.3 + 4.6)}V${n(h + e * 0.3)}Z`,
          c.u,
        )
      : "") +
    P(
      `M${-r} 0A${r} ${n(e)} 0 0 0 ${r} 0L${n(q)} ${h - 1}Q${n(q)} ${n(h + 1.4)} ${X(0.9)} ${at(r * 0.9)}A${n(q)} ${n(e)} 0 0 1 ${X(-0.9)} ${at(r * 0.9)}Q${n(-q)} ${n(h + 1.4)} ${n(-q)} ${h - 1}Z`,
      c.b,
    ) +
    P(
      `M${X(0.5)} ${n(e * 0.86)}A${r} ${n(e)} 0 0 0 ${r} 0L${n(q)} ${h - 1}Q${n(q)} ${n(h + 1.4)} ${X(0.9)} ${at(r * 0.9)}A${n(q)} ${n(e)} 0 0 1 ${X(0.46)} ${at(r * 0.46)}Z`,
      c.d,
    ) +
    P(
      `M${X(-0.86)} ${n(e * 0.5 + 4.5)}A${r} ${n(e)} 0 0 0 ${X(-0.68)} ${n(e * 0.73 + 4.5)}Q${X(-0.69)} ${n(h * 0.7 + e * 0.6)} ${X(-0.6)} ${n(at(r * 0.6) - 3)}A${r} ${n(e)} 0 0 1 ${X(-0.82)} ${n(at(r * 0.82) - 3.5)}Z`,
      c.l,
    )
  );
};
const rimFront = (c, r, k) => {
  const e = r * k,
    i = r - 2.2,
    j = e - 1.4;
  return (
    P(
      `M${-r} -1.200A${r} ${n(e)} 0 0 0 ${r} -1.200V1.400A${r} ${n(e)} 0 0 1 ${-r} 1.400Z`,
      c.rimD,
    ) +
    P(
      `M${-r} -1.200A${r} ${n(e)} 0 0 0 ${r} -1.200H${n(i)}A${n(i)} ${n(j)} 0 0 1 ${-n(i)} -1.200Z`,
      c.rim,
    )
  );
};
const cover = (c, r, k) => {
  const R = r + 0.8,
    e = r * k + 0.2,
    i = R - 2.4,
    j = e - 1.5;
  return (
    P(`M${-R} -2.6V.2A${R} ${n(e)} 0 0 0 ${R} .2V-2.6Z`, c.rimD) +
    O(0, -2.6, R, e, c.rim) +
    O(0, -3.1, i, j, c.b) +
    P(
      `M${n(-i)} -3.1A${n(i)} ${n(j)} 0 0 1 ${n(i * 0.2)} ${n(-3.1 - j * 0.98)}A${n(i * 1.05)} ${n(j * 1.2)} 0 0 0 ${n(-i * 0.82)} ${n(-3.1 + j * 0.57)}A${n(i)} ${n(j)} 0 0 1 ${n(-i)} -3.1Z`,
      c.l,
    ) +
    P(
      `M${n(i)} -3.1A${n(i)} ${n(j)} 0 0 1 ${n(-i * 0.1)} ${n(-3.1 + j)}A${n(i)} ${n(j * 1.2)} 0 0 0 ${n(i * 0.9)} ${n(-3.1 - j * 0.43)}A${n(i)} ${n(j)} 0 0 1 ${n(i)} -3.1Z`,
      c.d,
    ) +
    P("M-8 -2.4L-6.5 -7.6H6.5L8 -2.4H5.4L4.6 -5.2H-4.6L-5.4 -2.4Z", c.rim) +
    P("M-4.6 -5.2H4.6L5.4 -2.4H-5.4Z", c.u)
  );
};
const ears = (c, r, y) =>
  [-1, 1]
    .map((q) => {
      const X = (v) => n(q * (r + v));
      return (
        P(
          `M${X(-1)} ${y - 1.3}H${X(3.2)}Q${X(4.6)} ${y - 1.2} ${X(4.6)} ${y}T${X(3.2)} ${y + 1.3}L${X(-1)} ${y + 1.9}Z`,
          q < 0 ? c.b : c.d,
        ) + P(`M${X(0.8)} ${n(y - 0.5)}H${X(3.2)}V${n(y + 0.4)}H${X(0.8)}Z`, c.u)
      );
    })
    .join("");
const finger = (c, x, y, a, l, f, dots = []) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${l} ${f})">` +
  P(
    "M0 -1.7C4 -1.8 5 -5.6 10.5 -6.5C18 -7.6 25 -5.2 28 -1.8L30.3 -1V2.2L27.8 3C23 6 14 6.3 8.5 4.6C5 3.5 3.5 1.7 0 1.7Z",
    c.bn,
  ) +
  P("M0 -1.7C4 -1.8 5 -5.6 10.5 -6.5C18 -7.6 25 -5.2 28 -1.8C21 -4 11 -3.8 3 -1.4Z", c.bnL) +
  P("M3 .6C10 2.4 20 2.8 28 1L27.8 3C23 6 14 6.3 8.5 4.6C5 3.5 3.5 1.7 0 1.7Z", c.bnD) +
  P("M0 -1.7C2.4 -1.8 3.7 -2.9 5 -4.2Q6 -.5 5 3C3.3 2 2 1.7 0 1.7Z", c.bnN) +
  P("M28 -1.8L30.3 -1V2.2L27.8 3Q27 .6 28 -1.8Z", c.bnT) +
  dots.map(([u, v, w = 1]) => O(u, v, w, w * 0.6, c.bnF)).join("") +
  "</g>";
const hand = (c) =>
  finger(c, 0, 0, 2, 1, 0.95, [[18, -2.6]]) +
  finger(c, 0, 0, 158, 0.86, -0.95, [[16, -1, 1.2]]) +
  finger(c, 0, 0.5, 26, 0.94, 1, [[20, -2, 1.3]]) +
  finger(c, -1, 1, 116, 0.74, -1, [[15, -2.8, 1.2]]) +
  finger(c, 0, 1, 64, 0.78, -1.04, [
    [14, 0.2, 1.2],
    [20, -2.6],
  ]) +
  P("M-4 1C-4.8 -1 -3.8 -3.2 -1.5 -3.7L2.6 -3.3C4.4 -2.2 4.2 0 3 1.6Q-.5 2.8 -4 1Z", c.bnT) +
  O(0.5, -2.6, 2.4, 1, c.bnC);
const tiffin = (c, r, k, h, m) => {
  const w = r + 2,
    step = h + 1.5,
    low = (m - 1) * step + 6,
    top = -12,
    neck = r * 0.5,
    grip = top - 11,
    rows = Array.from({ length: m }, (_, i) => i);
  const wire = `M${-w} ${n(low)}V${top + 6}C${-w} ${top - 2} ${-n(neck)} ${top + 1} ${-n(neck)} ${top - 4}V${grip}H${n(neck)}V${top - 4}C${n(neck)} ${top + 1} ${w} ${top - 2} ${w} ${top + 6}V${n(low)}`;
  return (
    rows
      .slice(1)
      .map((i) => O(0, i * step - 1.2, r, r * k, c.rimD))
      .join("") +
    rows
      .map((i) =>
        G(
          0,
          i * step,
          1,
          body(c, r, k * (1 + i * 0.08), h, i === m - 1) + rimFront(c, r, k * (1 + i * 0.08)),
        ),
      )
      .join("") +
    cover(c, r, k) +
    `<g data-part="handle">` +
    S(wire, c.stD, 2.5, ' stroke-linejoin="round"') +
    S(wire, c.stL, 1, ' stroke-linejoin="round" transform="translate(-.5 -.3)"') +
    P(`M${n(-neck + 2)} ${grip - 2.6}H${n(neck - 2)}V${grip + 2.6}H${n(-neck + 2)}Z`, c.stL) +
    P(`M${n(-neck + 2)} ${grip + 0.5}H${n(neck - 2)}V${grip + 2.6}H${n(-neck + 2)}Z`, c.st) +
    O(-neck, top - 4, 2, 2, c.st) +
    O(neck, top - 4, 2, 2, c.st) +
    "</g>" +
    rows.map((i) => ears(c, r, n(5.5 + i * step))).join("")
  );
};
const peel = (c) =>
  P("M1 -8C7 -9.2 11 -5.4 16.5 -4.8C12 -.6 5.5 -.2 0 -3Z", c.bnD) +
  P("M1 -8C7 -9.2 11 -5.4 16.5 -4.8C11.5 -3.2 6.5 -4 2 -5.6Z", c.peel) +
  P("M-.6 -8.4C-7 -9.6 -11.5 -4.4 -16.5 2.6C-10.5 7 -3 4.4 2 -3Z", c.bnD) +
  P("M-.6 -8.4C-7 -9.6 -11.5 -4.4 -16.5 2.6C-10.5 4.8 -3.6 2.6 1.4 -4Z", c.peel) +
  P("M1.4 -4C-3.6 2.6 -10.5 4.8 -16.5 2.6C-10.5 2 -5.5 -1.4 -2.6 -6.4Z", c.peelD) +
  P("M-2.6 -7.4C-2.8 -3 -4 1.2 -6 5.4C-1.6 4.4 2 1 3 -4Z", c.bn) +
  P("M-2.6 -7.4C-2.8 -3 -4 1.2 -6 5.4C-2.8 2.6 -.8 -1.6 -.4 -6Z", c.bnL) +
  P("M-.4 -7C.2 .6 4 7 11.6 11.6C11.8 4.2 9 -2.4 4.6 -8Z", c.bn) +
  P("M4.6 -8C9 -2.4 11.8 4.2 11.6 11.6C9 5 5.8 -1 2 -7Z", c.bnD) +
  P(
    "M-3.8 -6.6C-3.2 -9.6 -2.4 -11.4 -1.8 -12.6L1.4 -12.8C1.8 -10.8 3.2 -9 4.8 -7.4C2 -5 -1.6 -4.8 -3.8 -6.6Z",
    c.bnN,
  ) +
  P("M-2.6 -15.6L1.4 -16L1.8 -12.5L-2 -12.2Z", c.bnT);
const fork = (c) =>
  P("M12 -1.200L52 -1.900Q55 0 52 1.900L12 1.200Z", c.st) +
  P("M12 -1.200L52 -1.900Q54 -1 53.500 0H12Z", c.stL) +
  P(
    "M13 -1.300C9 -1.600 8 -4.600 4 -4.800L-8 -4.600V-3.200L2 -2.800V-2L-8.500 -1.800V-.5L2 -.4V.4L-8.500 .5V1.800L2 2V2.800L-8 3.200V4.600L4 4.800C8 4.600 9 1.600 13 1.300Z",
    c.stM,
  ) +
  P(
    "M13 -1.300C9 -1.600 8 -4.600 4 -4.800L-8 -4.600V-3.900L4 -3.800C7 -3.600 9 -.9 13 -.6Z",
    c.stL,
  );
const spoon = (c) =>
  P("M12 -1.300L52 -1.900Q55 0 52 1.900L12 1.300Z", c.st) +
  P("M12 -1.300L52 -1.900Q54 -1 53.500 0H12Z", c.stL) +
  O(3, 0, 11, 6.2, c.stD) +
  O(2.6, -0.5, 9.8, 5.1, c.stM) +
  P("M-6.800 -.6C-5.500 -5 6 -6.500 11.500 -2C6 -3.500 -1 -3.500 -6.800 -.6Z", c.stL);
const shadeOf = (c) =>
  P("M-11 0H11C11 6 6 9.5 0 9.5S-11 6 -11 0Z", c.glow) +
  P("M-5.5 -25Q-5.5 -28.5 0 -28.5T5.5 -25V-18H-5.5Z", c.lampD) +
  P("M-19 0C-18 -11 -12 -17 -7 -20H7C12 -17 18 -11 19 0Q0 3.5 -19 0Z", c.lamp) +
  P("M-19 0C-18 -11 -12 -17 -7 -20H-1C-6 -14 -9 -8 -9 1.7Q-14 1.2 -19 0Z", c.lit);
const arm = (c, [x, y], [a, b], w = 2.2) => {
  const l = Math.hypot(a - x, b - y),
    p = ((b - y) / l) * w,
    q = ((x - a) / l) * w;
  return (
    P(
      `M${n(x + p)} ${n(y + q)}L${n(a + p)} ${n(b + q)}L${n(a - p)} ${n(b - q)}L${n(x - p)} ${n(y - q)}Z`,
      c.lamp,
    ) +
    P(
      `M${n(x + p)} ${n(y + q)}L${n(a + p)} ${n(b + q)}L${n(a + p * 0.1)} ${n(b + q * 0.1)}L${n(x + p * 0.1)} ${n(y + q * 0.1)}Z`,
      c.lit,
    )
  );
};
const knob = (c, [x, y], r) =>
  O(x, y, r, r, c.lampD) + O(x - 0.5, y - 0.5, r * 0.5, r * 0.5, c.lit);
const cone = (c, yd, [A, B, px, py, rx, ry, q]) => {
  const cut2 = (u, v) => n(u[0] + ((v[0] - u[0]) * (yd - u[1])) / (v[1] - u[1]));
  const one = (t, wall, desk2) => {
    const a = [A[0] + ((B[0] - A[0]) * (1 - t)) / 2, A[1] + ((B[1] - A[1]) * (1 - t)) / 2],
      b = [B[0] - ((B[0] - A[0]) * (1 - t)) / 2, B[1] - ((B[1] - A[1]) * (1 - t)) / 2],
      R = rx * (t === 1 ? 1 : q),
      E = ry * (t === 1 ? 1 : q);
    const touch = (p, q2) => {
      const x = (p[0] - px) / R,
        y = (p[1] - py) / E,
        t3 = Math.atan2(y, x) + q2 * Math.acos(1 / Math.hypot(x, y));
      return [px + R * Math.cos(t3), py + E * Math.sin(t3)];
    };
    const l = touch(a, -1),
      r = touch(b, 1);
    return [
      P(`M${n(a[0])} ${n(a[1])}L${cut2(a, l)} ${yd}H${cut2(b, r)}L${n(b[0])} ${n(b[1])}Z`, wall),
      P(
        `M${cut2(a, l)} ${yd - 0.3}L${n(l[0])} ${n(l[1])}A${n(R)} ${n(E)} 0 1 0 ${n(r[0])} ${n(r[1])}L${cut2(b, r)} ${yd - 0.3}Z`,
        desk2,
      ),
    ];
  };
  const o = one(1, c.w1, c.d1),
    i = one(0.62, c.w2, c.d2);
  return [o[0] + i[0], o[1] + i[1]];
};
const ends = ([x, y, s]) => [
  [x - 15.1 * s, y + 7.8 * s],
  [x + 15.9 * s, y - 6 * s],
];
const panel = (c, d, t) => P(d, c.off) + S(t, c.tube, 1.6);
const note = (c, x, y, f, a, s = 1) =>
  G(
    x,
    y,
    s,
    P("M0 0H17V13L13 17H0Z", f) + P("M17 13H13V17Z", c.wallD) + S("M3 5.500H13M3 9H11", c.nl, 1.4),
    a,
  );
const keyboard = (c, a, b, y, d, vx, f, dx) => {
  const X = (x, t) => x + (vx - x) * f * t,
    q = (t, u, x0, x1) =>
      `M${n(X(x0, t))} ${n(y - d * t)}H${n(X(x1, t))}L${n(X(x1, u))} ${n(y - d * u)}H${n(X(x0, u))}Z`,
    w = (b - a) / 13;
  const keys = [
    [0.06, 0.24],
    [0.31, 0.48],
    [0.54, 0.71],
    [0.77, 0.93],
  ]
    .map(([t, u], i) =>
      i
        ? Array.from({ length: 12 }, (_, j) =>
            a + w * (j + 2) < 0
              ? ""
              : q(t, u, a + w * (j + 0.6 - i * 0.1), a + w * (j + 1.42 - i * 0.1)),
          ).join("")
        : q(t, u, a + w * 0.6, a + w * 2.4) +
          q(t, u, a + w * 2.7, a + w * 8.6) +
          q(t, u, a + w * 8.9, a + w * 12.4),
    )
    .join("");
  return (
    P(`M${a} ${y}L${n(a + dx)} ${y + 7}H${n(b + dx)}L${b} ${y + 2}Z`, c.sh, ` opacity="${c.so}"`) +
    (dx < 0
      ? P(
          `M${n(X(a, 1))} ${n(y - d)}L${n(X(a, 1) + dx)} ${n(y - d + 7)}L${n(a + dx)} ${y + 7}L${a} ${y}Z`,
          c.sh,
          ` opacity="${c.so}"`,
        )
      : "") +
    P(q(0, 1, a, b), c.kb) +
    P(`M${a} ${y}H${b}V${y + 3.4}H${a}Z`, c.kbD) +
    P(keys, c.key)
  );
};
const mine = (c, a) =>
  finger(c, 0, 0, a, 1, 1, [
    [14, -1],
    [19, -3],
  ]) + O(0, 0, 1.3, 2.2, c.bnT);
const leaf = (c, x, y, a, s, f = c.leaf) =>
  G(x, y, s, P("M-8 0C-4 -4.500 4 -4.500 9 0C4 4 -4 4 -8 0Z", f) + S("M-7 0H6", c.leafL, 1), a);
const crumb = (c, x, y, s, a) =>
  G(
    x,
    y,
    s,
    P("M-4 1C-5 -2 -2.5 -4 0 -3.4C1.5 -5 5 -3 4.6 -.5C5.6 2 3 4 .5 3.2C-2 4.4 -4.5 3 -4 1Z", c.kp) +
      P("M-3 0C-3 -2.4 -1 -3 .5 -2.4C2 -3.6 3.8 -2.2 3.4 -.6C1.5 -1.4 -1 -.8 -3 0Z", c.kpL),
    a,
  );
const holy = (c, x, y, a, s = 1) =>
  G(
    x,
    y,
    s,
    P(
      "M-9 .6C-6 -3.6 -1 -5 4 -3.6C7 -2.8 9 -1 10.5 1.2C7 3.8 2 4.4 -2 3.6C-5 3 -7 2 -9 .6Z",
      c.hb,
    ) + P("M-8 .5C-3 -1.8 3 -2 9 .9C3 .3 -3 .3 -8 1.2Z", c.hbL),
    a,
  );
const slice = (c, x, y, a, s = 1) =>
  G(
    x,
    y,
    s,
    P("M-4.4 1.2C-4 -.6 .6 -2 3.8 -1.7C5 -1.2 3.6 .7 1.2 1.4C-1 2.1 -4.3 2.3 -4.4 1.2Z", c.chil) +
      P("M-2.8 .7C-1.2 -.5 1 -1 2.6 -.9C1.2 .2 -.8 .8 -2.8 .7Z", c.chilL),
    a,
  );
const egg = (c) => {
  const edge =
    "M-18 0C-20 -3 -17 -5 -16 -7C-13 -10.5 -9 -9 -6 -10.5C-2 -12.5 2 -10 6 -10.5C10 -11 12 -8 15 -7C19 -5 17 -2 18.5 1C20 5 17 7 15.5 9.5C13 13.5 9.5 11 7 12.5C4 14 2 10.5 -1 10C-4 9.5 -5 13 -9 12C-13 11.5 -12.5 7.5 -15 6C-18.5 4.5 -16.5 2 -18 0Z";
  return (
    P(edge, c.kpD, ' opacity=".45" transform="translate(-.5 2)"') +
    P(edge, c.lace) +
    G(0.3, -0.3, 0.97, P(edge, c.laceL)) +
    `<g transform="scale(1.07)">` +
    P(
      "M-15.8 -.5C-16.4 -4.5 -12 -7.4 -8 -8C-3 -10.4 3 -9 8 -8.5C13 -7.4 16 -3.5 16.6 .5C17.6 5 14.6 7.4 13 9C10.5 11.4 8 9.4 6 10.5C3.5 11.6 1.5 8.4 -1.5 8.2C-4.5 8 -6 11 -9 10C-12 9 -10.5 6.4 -13 4.8C-15.8 3 -15.4 1.5 -15.8 -.5Z",
      c.egg,
    ) +
    P(
      "M16.6 .5C17.6 5 14.6 7.4 13 9C10.5 11.4 8 9.4 6 10.5C3.5 11.6 1.5 8.4 -1.5 8.2C-4.5 8 -6 11 -9 10C-12 9 -10.5 6.4 -13 4.8C-9 6 -7 6.5 -4 5.4C0 4.4 3 7.4 6 6.8C10 6.4 14.5 4.5 16.6 .5Z",
      c.riceS,
    ) +
    O(-1, -2, 6.8, 4.4, c.yolk) +
    O(-3, -3.6, 2.4, 1.2, c.yolkL) +
    "</g>"
  );
};
const grains = (c, list, f) =>
  S(
    list.map(([x, y, a]) => `M${x} ${y}l${n(2.6 * Math.cos(a))} ${n(1.5 * Math.sin(a))}`).join(""),
    f,
    1.6,
    ' stroke-linecap="round"',
  );
// few: for the small picture. mild: for somebody who asked for it not spicy, so no slice of chili lies on it
const krapao = (c, few, mild) =>
  P(
    "M-45 6C-47.5 1 -45 -4 -42 -6C-40 -11 -35 -14 -29 -14.6C-21 -16 -13 -14 -9 -9C-6.500 -5 -8 0 -11 2C-10.500 6 -13 9 -17 11.500C-22 15 -30 15.800 -36 13.800C-41 12.500 -44 10 -45 6Z",
    c.rice,
  ) +
  P(
    "M-45 6C-46.500 3 -46.300 0 -45.300 -2C-43 5 -37 9 -29 9C-21 9 -14 6.500 -11 2C-10.500 6 -13 9 -17 11.500C-22 15 -30 15.800 -36 13.800C-41 12.500 -44 10 -45 6Z",
    c.riceV,
  ) +
  S(
    "M-45.300 -1.500C-45 -4 -43.500 -5.300 -42 -6C-40 -11 -35 -14 -29 -14.600C-21 -16 -13 -14 -9 -9",
    c.riceV,
    1,
  ) +
  grains(
    c,
    [
      [-45.5, 2, 1.2],
      [-41, 8.5, 0.7],
      [-37.5, 6.8, 0.2],
      [-33, 11.5, 0.5],
      [-27, 9, -0.5],
      [-24, 12.5, 0.1],
      [-18.5, 8, -0.9],
      [-15, 7.5, 0.1],
      [-30, 14, -0.2],
      [-46.5, -3, 1.4],
      [-43, -8.5, -0.8],
      [-35.5, -14, -0.5],
      [-23, -15.8, 0.2],
      [-12, -12.5, 0.8],
    ].slice(0, few ? 4 : 14),
    c.rice,
  ) +
  grains(
    c,
    [
      [-33, -8.5, 0.5],
      [-23, -10, -0.5],
      [-27.5, -3, 0.2],
      [-38, -3.5, -0.8],
      [-17, -4.5, 0.8],
      [-21.5, 3, -0.3],
      [-34, 3.5, 0.4],
      [-41.5, 1.5, 1],
    ].slice(0, few ? 3 : 8),
    c.riceV,
  ) +
  P(
    "M-14 -2C-16 -8 -10 -12 -4 -13H34C40 -8 43 -2 40 3C37 9 28 11 14 12C6 12 3 8 -2 4C-8 3 -13 2 -14 -2Z",
    c.kpD,
  ) +
  holy(c, -9, -9, -38, 0.85) +
  holy(c, 39, -6, 50, 0.8) +
  [
    [-12, -2, 1, 0],
    [-6, -3, 1, 200],
    [1, 0, 1.1, 20],
    [15, 2, 1.1, 120],
    [29, 1, 1.1, 200],
    [40, 0, 1, 10],
    [5, 7, 1.1, 60],
    [20, 9, 1.1, 140],
    [34, 7, 1.1, 40],
    [-4, 12.5, 0.6, 0],
    [8, 1, 1.1, 300],
    [22, 2, 1.1, 30],
    [36, -3, 1, 80],
    [12, 9, 1.1, 0],
    [28, 9, 1, 220],
  ]
    .slice(0, few ? 8 : 15)
    .map((e) => crumb(c, ...e))
    .join("") +
  holy(c, -5, 1, 22, 0.75) +
  holy(c, 8, 4, -18, 0.85) +
  holy(c, 23, 5.5, 10, 0.9) +
  holy(c, 36, 2, -30, 0.75) +
  holy(c, 13, 11.5, -6, 0.85) +
  (few ? "" : holy(c, 29, 11, -14, 0.7) + holy(c, 2, -3, -50, 0.6)) +
  (mild
    ? ""
    : slice(c, -9, -5, -40) +
      slice(c, 2, 4, -20) +
      slice(c, 15, 6, 15) +
      slice(c, 31, 4.5, -25) +
      (few ? "" : slice(c, 22, 11, 10) + slice(c, 39, 5, 50, 0.9) + slice(c, 27, -0.5, 30, 0.9))) +
  (few ? "" : S("M-9 7.5Q-4 6.5 0 10", c.kpL, 1.3)) +
  G(15, -14, 1.06, egg(c), 3);
const mouthful = (c) =>
  `<g opacity="${c.so}" transform="translate(-3 4)">` +
  O(3, 0, 11, 6.2, c.sh) +
  P("M12 -1.3H52V1.9L12 1.3Z", c.sh) +
  "</g>" +
  spoon(c) +
  P("M-6 .6C-6.5 -3.5 -2 -6 3 -5.5C8 -5.5 11 -2.5 10.5 .8C7 3.4 -3 3.6 -6 .6Z", c.rice) +
  P("M-6 .6C-3 1.6 6 1.6 10.5 .8C7 3.4 -3 3.6 -6 .6Z", c.riceS) +
  crumb(c, 1, -4, 0.75, 0) +
  crumb(c, 6.5, -3, 0.7, 90) +
  holy(c, 3, -6, -16, 0.45);
const jar = (c, x, y, f, a) => {
  const V = vessel(7, 6.4, 11, 0.34);
  return G(
    x,
    y,
    1,
    V.wall(0, 1, c.jar) +
      V.wall(0.38, 0.93, f) +
      V.ring(0.38, f) +
      V.strip(0.1, 0.9, 0.55, 0.95, c.sh, 0.14) +
      P("M-7.4 -1V1A7.4 2.5 0 0 0 7.4 1V-1Z", c.st) +
      O(0, -1, 7.4, 2.5, c.stL) +
      O(0, -1.3, 5, 1.6, c.stM) +
      O(0, -2.6, 1.7, 1.2, c.stD) +
      S(`M${a * 3} -1.4L${a * 9} -6.5`, c.st, 1.5),
  );
};
const rack = (c) =>
  P("M-20 11V13.5A20 7 0 0 0 20 13.5V11Z", c.stD) +
  O(0, 11, 20, 7, c.stM) +
  O(0, 11, 17.6, 5.6, c.st) +
  jar(c, -8.5, -3, c.jv, -1) +
  jar(c, 8.5, -3, c.jr, 1) +
  S("M0 12V-16M-4.5 -16A4.5 4.5 0 1 1 4.5 -16A4.5 4.5 0 1 1 -4.5 -16", c.stD, 1.8) +
  jar(c, -7.5, 4, c.js, -1) +
  jar(c, 9, 4.5, c.jf, 1);
const water = (c, x, y, s) => {
  const V = vessel(12, 9.6, 33, 0.33),
    ice = (u, v, a) =>
      `<g transform="translate(${u} ${v}) rotate(${a})"><rect x="-3.8" y="-3.4" width="7.6" height="6.8" rx="1.6" fill="${c.ice[1]}"/><rect x="-3.8" y="-3.4" width="5.4" height="4.8" rx="1.6" fill="${c.ice[0]}"/></g>`;
  return G(
    x,
    y,
    s,
    V.wall(0, 1, c.clear, ' opacity=".34"') +
      V.wall(0.26, 0.96, c.wt, ' opacity=".88"') +
      ice(-3.6, 9, -12) +
      ice(4.4, 10, 14) +
      `<ellipse cy="8.6" rx="11" ry="3.6" fill="${c.wt}" opacity=".45"/>` +
      V.strip(0.1, 0.94, -0.8, -0.55, c.lidL, 0.75) +
      S(
        `M${n(-V.X(0))} 0L${n(-V.X(1))} ${n(V.Y(1))}A9.6 3.2 0 0 0 ${n(V.X(1))} ${n(V.Y(1))}L${n(V.X(0))} 0`,
        c.lidL,
        1.3,
      ) +
      `<ellipse rx="12" ry="4" fill="none" stroke="${c.lidL}" stroke-width="1.6"/>`,
    0,
    "water",
  );
};
const fan = (c) =>
  S("M-3 30V39M3 30V35", c.fanD, 0.9) +
  O(-3, 39, 1.3, 1.6, c.fanD) +
  O(3, 35, 1.3, 1.6, c.fanD) +
  P("M-3 10H3L4 26H-4Z", c.fanD) +
  P("M-7 24H7V31H-7Z", c.fanD) +
  O(0, 0, 17, 18, c.fanD) +
  O(-1.4, 0, 15.8, 16.8, c.fan) +
  [20, 140, 260]
    .map((a) => G(-1.4, 0, 1, P("M0 -2C4 -14 13 -13 12 -6C11 -1 5 1 0 2Z", c.blade), a))
    .join("") +
  `<ellipse cx="-1.4" rx="9.5" ry="10.2" fill="none" stroke="${c.fan}" stroke-width=".9"/>` +
  O(-1.4, 0, 4, 4.2, c.fanD);
const two = (c, W, H, { far, door, low, sun, house, pole, lamp, seat, fanAt, casts, things }) => {
  const sk = far - 10,
    night = c === C.dark,
    at = (y) => n(door + 18 + sun * (y - sk)),
    [l, e, t, q] = lamp,
    lx = (y) => n(l - 1.95 * (y - t)),
    ex = (y) => n(e + q * (y - t)),
    field = (a, b) => `M${lx(a)} ${a}H${ex(a)}L${ex(b)} ${b}H${lx(b)}Z`;
  return (
    P(`M0 0H${W}V${H}H0Z`, c.wall) +
    (night ? P(field(t, sk), c.glowW) : "") +
    P(`M0 ${sk}H${W}V${H}H0Z`, c.floor) +
    P(`M0 ${sk - 3}H${door}V${sk}H0Z`, c.railD) +
    P(night ? field(sk, far) : `M${at(sk)} ${sk}H${W}V${far}H${at(far)}Z`, c.sun) +
    P(`M${door} 0H${W}V${sk}H${door}Z`, c.street) +
    (pole
      ? P(`M${house} 18H${W}V${sk}H${house}Z`, c.far1) +
        S(
          `M${house + 5} 26H${W}M${house + 5} 38H${W}M${house + 5} 50H${W}`,
          c.far2,
          5,
          ' stroke-dasharray="5 4"',
        ) +
        S(
          `M${pole} 9V${sk}M${door + 18} 13Q${pole - 8} 19 ${pole} 17T${W} 12M${door + 18} 20Q${pole - 8} 25 ${pole} 23T${W} 19`,
          c.far3,
          1.5,
        )
      : P(`M140 16H${W}V${sk}H140Z`, c.far1) +
        S("M145 23H164", c.far2, 4, ' stroke-dasharray="4 3"')) +
    P(`M${door - 6} 0H${W}V9H${door - 6}Z`, c.sh1) +
    S(`M${door - 6} 3H${W}M${door - 6} 6H${W}`, c.sh2, 1) +
    P(`M${door - 2} 8h20.400V${sk + 4}h-20.400Z`, c.sh1) +
    S(`M${door + 3} 8V${sk + 4}M${door + 9.8} 8V${sk + 4}M${door + 16.6} 8V${sk + 4}`, c.sh2, 3.4) +
    (fanAt ? G(...fanAt, fan(c), 0, "fan") : "") +
    P(`M${l - 3} ${t - 6}H${e + 3}V${t}H${l - 3}Z`, c.sh2) +
    P(`M${l} ${t - 2}H${e}V${t + 3}H${l}Z`, c.tubeL) +
    G(...seat, chair(c), 5, "chair") +
    P(`M0 ${far}H${W}V${H}H0Z`, c.tbD) +
    P(
      night
        ? field(far, H)
        : `M${at(far)} ${far}H${W}V${low}L${n(W + sun * (H - low))} ${H}H${at(H)}Z`,
      c.tb,
    ) +
    P(`M0 ${far - 2.4}H${W}V${far + 2.2}H0Z`, c.stD) +
    P(`M0 ${far - 2.4}H${W}V${far + 0.4}H0Z`, c.stL) +
    shadows(
      c,
      casts.map(([x, y, rx, ry, q3]) => [
        x,
        y,
        rx,
        ry,
        ...(night ? [n((x - (l + e) / 2) * 0.1 * q3), 7 * q3] : [-20 * q3, 6 * q3]),
      ]),
    ) +
    things(c)
  );
};
const chair = (c) =>
  S("M-17.3 0L-15.5 -27Q-15 -34 -8 -34.5L8 -35Q15 -35 16 -28L19 0", c.chD, 3.6) +
  P("M-14.8 -28Q0 -32.5 15.4 -28.6L16.6 -13.5Q1 -17.5 -13.8 -12.8Z", c.ch) +
  P("M-14.8 -28Q0 -32.5 15.4 -28.6L15.7 -25.6Q0 -29.5 -14.6 -25Z", c.chL) +
  P("M-5 -21.5Q1 -23 7 -21.8V-19Q1 -20.2 -5 -18.7Z", c.chD);
const dish = (c, rx, k) =>
  O(0, rx * 0.05, rx, rx * k, c.pbU) +
  O(0, 0, rx, rx * k, c.pb) +
  O(0, 0.3, rx * 0.8, rx * k * 0.78, c.pbD) +
  O(0, rx * 0.03, rx * 0.78, rx * k * 0.73, c.pf);
const hers = (c, k) =>
  dish(c, 33, k) +
  P(
    "M-19 0C-16 -5.5 -7 -8 2 -6.3C-5 -6 -11 -4 -15 .6ZM-14 3.5C-12 5.8 -8 6.4 -4 5.6C-7 5 -9.5 4.2 -11 2.6Z",
    c.kpL,
  ) +
  O(5.5, -4.6, 1.1, 0.7, c.kpL) +
  holy(c, -8, -0.6, -14, 0.5) +
  G(1, 2, 0.5, fork(c), -17) +
  G(3, 5.5, 0.5, spoon(c), -17);
const yours = (c, k, few, mild) => dish(c, 62, k) + G(1, -1, 1.1, krapao(c, few, mild));
const lunchTwo = {
  wide: (c) =>
    two(c, 342, 168, {
      far: 74,
      door: 206,
      low: 136,
      sun: -3.4,
      house: 284,
      pole: 262,
      lamp: [100, 172, 21, 1.2],
      seat: [166, 74, 1.05],
      fanAt: [34, 26, 0.9],
      casts: [
        [66, 105, 23, 8, 1],
        [172, 95, 32, 10, 0.6],
        [228, 93, 12, 4, 1.2],
        [222, 142, 61, 25, 0.7],
        [306, 123, 11, 3.6, 1],
      ],
      things: () =>
        G(66, 87, 1.25, rack(c)) +
        G(172, 94, 1, hers(c, 0.33)) +
        cup(c, 229, 43, 1, { k: 0.31, lv: 0.5, h: 48 }) +
        water(c, 306, 88, 1.05) +
        G(222, 138, 1, yours(c, 0.41)) +
        G(184, 158, 1, fork(c), 156) +
        G(258, 152, 1, mouthful(c), 20, "spoon"),
    }),
  tile: (c, mild) =>
    two(c, 164, 112, {
      far: 44,
      door: 88,
      low: 98,
      sun: -2.8,
      lamp: [14, 44, 12, 2.1],
      seat: [66, 45, 0.8],
      casts: [
        [22, 59, 15, 5, 0.6],
        [71, 59, 25, 8, 0.45],
        [117, 60, 11, 3.6, 0.9],
        [82, 93, 46, 18, 0.5],
        [147, 79, 8, 2.7, 0.7],
      ],
      things: () =>
        G(22, 49, 0.8, rack(c)) +
        G(71, 58, 0.78, hers(c, 0.33)) +
        cup(c, 117, 18, 0.88, { k: 0.31, lv: 0.5, h: 47 }) +
        water(c, 147, 54, 0.76) +
        G(82, 90, 0.76, yours(c, 0.4, 1, mild)) +
        G(54, 105, 0.76, fork(c), 156) +
        G(109, 100.5, 0.76, mouthful(c), 20, "spoon"),
    }),
};
const hot = (c, x, y, a, s, stem, f = c.chil, l = c.chilL) =>
  G(
    x,
    y,
    s,
    P("M-11 -1.4C-6 -3.6 5 -3.4 14 2.4C6 2.6 -3 4 -9 2.8C-11.4 2.2 -12 -.4 -11 -1.4Z", c.chd) +
      P("M-11 -1.4C-6 -3.6 5 -3.4 14 2.4C6 .9 -3 1.9 -10.8 1.5C-11.5 .6 -11.6 -.6 -11 -1.4Z", f) +
      P("M-9 -1.2C-4 -2.6 2 -2.2 8 .2C2 -.8 -5 .2 -9 -1.2Z", l) +
      (stem
        ? P(
            "M-9.5 -2.2L-11.5 -1.6Q-14 -2.2 -16 -3.6L-16.6 -2.6Q-14.5 -.6 -11.8 .4L-10 2.6Q-11 0 -9.5 -2.2Z",
            c.g1,
          )
        : ""),
    a,
  );
const wedge = (c, x, y, a, s = 1) =>
  G(
    x,
    y,
    s,
    P("M-8.5 1.5C-9 -5.5 -4 -8.5 0 -8.5S9 -5.5 8.5 1.5L0 7Z", c.au) +
      P(
        "M-4.6 -7.3C-3 -5 -2.6 -3 -2.8 -1L-5 -.3C-5.6 -3 -5.4 -5.6 -4.6 -7.3ZM3 -8C4.6 -5.4 4.8 -3 4.4 -.5L2 -1.1C2.6 -3.6 2.4 -6 3 -8Z",
        c.auL,
      ) +
      P("M-8.5 1.5C-5 -2.4 5 -2.4 8.5 1.5L0 7Z", c.auF) +
      S("M-4 1.4l1.2 .8M3.8 1.2l-1 1M0 2.6v1.4M-1.6 .2l.8 .6", c.au, 1.1),
    a,
  );
const meat = (c, x, y, a, s = 1) =>
  G(
    x,
    y,
    s,
    P("M-8 2C-9 -3.5 -3 -6.5 2.5 -6C8 -5.5 9 0 7 3.5C3.5 6.5 -6 6.5 -8 2Z", c.ckD) +
      P("M-8 1C-8.5 -3.5 -3 -6.5 2.5 -6C7 -5.5 8 -2 6.5 .5C2 -.6 -2 3 -8 1Z", c.ck) +
      P("M-5.5 -1.8C-4 -4.6 0 -5.4 3 -4.6C1 -3.8 -2 -1.6 -5.5 -1.8Z", c.ckL),
    a,
  );
const ladle = (c) =>
  P(
    "M-15 0C-15 -7.5 -6 -9.5 3 -9C9 -8.5 12 -4 17 -2.6V2.6C12 4 9 8.5 3 9C-6 9.5 -15 7.5 -15 0Z",
    c.stD,
  ) +
  P("M-13 -.6C-12.5 -6.5 -5 -8 3 -7.6C7 -7 10 -3.6 13 -2C9 2 -5 4 -13 -.6Z", c.stM) +
  P("M14 -2.2L66 -3.8Q71 0 66 3.8L14 2.2Z", c.st) +
  P("M12 -2.8L66 -3.8Q69 -2 69 0H14Z", c.stL) +
  P("M-17 -3C-12 0 -8 -3 -3 -1C2 1 6 3.5 12 2.4L17 2.2C15 8 6 12 -3 11.5S-18 7 -17 -3Z", c.cu) +
  P("M-16 -3C-12 0 -8 -3 -3 -1C2 1 6 3.5 12 2.4C7 5.6 1 3.5 -3 1.6C-8 0 -12 3 -16 -3Z", c.cream);
const berg = (c, x, y, a, k = 1) =>
  G(
    x,
    y,
    k,
    `<rect x="-4.8" y="-4.2" width="9.6" height="8.4" rx="2" fill="${c.ice[1]}"/><rect x="-4.8" y="-4.2" width="7" height="6" rx="2" fill="${c.ice[0]}"/>`,
    a,
  );
const at5 = (v, d = 0) => `${n(3 - 0.3 * v + d)} ${n(v)}`;
const R2 = (w, h, r) =>
  `M${-w} ${r - h}Q${-w} ${-h} ${r - w} ${-h}H${w - r}Q${w} ${-h} ${w} ${r - h}V${h - r}Q${w} ${h} ${w - r} ${h}H${r - w}Q${-w} ${h} ${-w} ${h - r}Z`;
const puff = (c, x, y, s) =>
  G(
    x,
    y,
    s,
    `<g opacity=".55">` +
      P(
        "M-3 2C-9 -5 3 -12 -3 -20C-8 -28 -1 -36 6 -38C2 -32 1 -27 4 -21C8 -12 -1 -7 1 1C1 4 -1 4 -3 2Z",
        c.lidL,
      ) +
      P(
        "M12 -4C8 -10 16 -15 12 -22C9 -28 14 -33 19 -34C16 -30 16 -26 18 -21C20 -14 14 -10 15 -5C15 -2.5 13 -2.5 12 -4Z",
        c.lidL,
      ) +
      "</g>",
    0,
    "steam",
  );
const lunchFour = (() => {
  const N4 = {
    light: {
      riceU: "#c9bde0",
      f1: "#b6a9e3",
      t0: "#ddd4f6",
      t2: "#fff4d6",
      cream: "#ffe8cd",
      ck: "#f6d6b2",
      ckL: "#ffeeda",
      ckD: "#dba27b",
      chd: "#b83e38",
      br: "#f3e7c6",
      brL: "#fdf7e4",
      tof: "#fde593",
      tofS: "#dcb866",
      g1: "#4f9440",
      g2: "#7db94e",
      g3: "#b4da7c",
      mug: "#2a7ab0",
      mugL: "#74b9e4",
      mugD: "#1f5f8c",
      mugI: "#245f86",
      cov: "#f9b9b0",
      covD: "#d98a8c",
      lens: "#4a3a63",
      sw: "#e8664c",
      swL: "#f5d3bb",
    },
    dark: {
      riceU: "#b3a3c6",
      f1: "#2a2462",
      t0: "#54488f",
      t2: "#f6dcb0",
      cream: "#fbe2c6",
      ck: "#ecc9a5",
      ckL: "#fbe5cf",
      ckD: "#c68f6c",
      chd: "#a23434",
      br: "#e5d3b0",
      brL: "#f6e9cc",
      tof: "#f8e29c",
      tofS: "#c9a96e",
      g1: "#478a3c",
      g2: "#70aa48",
      g3: "#a5cb72",
      mug: "#3886bd",
      mugL: "#86c6ea",
      mugD: "#265f8f",
      mugI: "#215577",
      cov: "#ee9f9a",
      covD: "#b56c7c",
      lens: "#35284f",
      sw: "#e8664c",
      swL: "#f6d9c3",
    },
  };
  const K = 0.84;
  const E = (x, y, r, f) => O(x, y, r, r * K, f);
  const flat = (x, y, s, a, h, p = "") =>
    `<g transform="translate(${n(x)} ${n(y)}) scale(${s} ${n(s * K * 10) / 10}) rotate(${a})"${p ? ` data-part="${p}"` : ""}>${h}</g>`;
  const SQ = "M-22 -15Q-22 -22 -15 -22H15Q22 -22 22 -15V15Q22 22 15 22H-15Q-22 22 -22 15Z";
  const stool = (c, x, y, s, a) => {
    const t = (a * Math.PI) / 180,
      legs = [
        [-17, -17],
        [17, 17],
        [-17, 17],
      ].map(([u, v]) => [
        x + s * (u * Math.cos(t) - v * Math.sin(t)),
        y + s * K * (u * Math.sin(t) + v * Math.cos(t)),
      ]);
    return (
      flat(x + 12, y + 28, s, a, P(SQ, c.sh, ` opacity="${c.so}"`)) +
      legs
        .map(
          ([u, v]) =>
            P(`M${n(u - 9)} ${n(v)}H${n(u + 9)}L${n(u + 3)} ${n(v + 38)}H${n(u - 7)}Z`, c.chD) +
            P(`M${n(u - 9)} ${n(v)}H${n(u - 1)}L${n(u - 2.5)} ${n(v + 38)}H${n(u - 7)}Z`, c.ch),
        )
        .join("") +
      flat(x, y + 7, s, a, P(SQ, c.chD)) +
      flat(
        x,
        y,
        s,
        a,
        P(SQ, c.ch) +
          `<path d="${SQ}" fill="none" stroke="${c.chL}" stroke-width="2.4" transform="scale(.9)"/>` +
          P("M-7 0Q-7 -3 -4 -3H4Q7 -3 7 0T4 3H-4Q-7 3 -7 0Z", c.chD),
      )
    );
  };
  const table = (c, x, y, r, px, py, b) =>
    cast(c, x, y, r, r * K, 9, 13) +
    E(x, y + 3.5, r + 2.6, c.stD) +
    E(x, y, r + 2.6, c.stL) +
    E(x, y, r, c.t0) +
    E(px, py, b, c.t2);
  const dish2 = (c, r, d = 1) =>
    E(0, 2.8 * d, r, c.pwU) +
    E(0, 0, r, c.pw) +
    E(0, 0.5, r * 0.78, c.pwD) +
    E(0, 1.8 * d, r * 0.74, c.pw);
  const curry = (c) =>
    E(0, 9, 46, c.bwU) +
    E(0, 4, 46.6, c.bwD) +
    E(0, 0, 48, c.bwR) +
    E(0, 0, 46.4, c.bw) +
    E(0, 2.6, 41.6, c.bwD) +
    E(0, 4, 40, c.cuD) +
    E(0, 4.8, 38.8, c.cu) +
    P(
      "M-35 8C-37 -11 -17 -25 5 -24C21 -23 31 -16 33 -7C26 -13 17 -17 3 -17C-13 -17 -26 -7 -27 8C-28 16 -34 15 -35 8Z",
      c.cream,
    ) +
    P("M30 17C21 31 2 36 -14 29C-2 30 10 26 17 18C23 11 33 10 30 17Z", c.cream) +
    P(
      "M-27 8C-26 -7 -13 -17 3 -17C7 -17 12 -16.4 16 -15C0 -14 -14 -7 -18 9C-20 17 -27 15 -27 8Z",
      c.cuL,
    ) +
    E(-21, 23, 2.4, c.cuL) +
    meat(c, -15, 1, -14, 1.1) +
    meat(c, 3, 20, 8, 1.15) +
    meat(c, 5, -9, 24, 1.05) +
    wedge(c, -14, 18, -24, 1.12) +
    wedge(c, -5, -14, 14, 1.05) +
    wedge(c, 19, 17, 30, 1.1) +
    leaf(c, -9, 7, -38, 1.15) +
    leaf(c, 6, 4, 22, 1.25) +
    leaf(c, -2, 10, 78, 0.95, c.g1) +
    leaf(c, -22, -7, -62, 0.9) +
    hot(c, -10, 2, -14, 0.76);
  const glory = (c) =>
    dish2(c, 28) +
    P(
      "M-20 3C-22 -6 -13 -14 0 -14C13 -14 21 -7 20 2C19 11 9 14 0 13.5C-10 14 -19 11 -20 3Z",
      c.leafD,
    ) +
    S("M-19 5Q-6 -3 4 -13M-14 11Q2 6 18 -5M-8 -12Q4 -2 9 12M-20 -2Q-4 4 14 9", c.g1, 3.2) +
    S("M-17 8Q-8 -4 -2 -13M-6 13Q2 2 19 2M-15 -8Q2 -6 16 6M2 13Q12 6 15 -9", c.g2, 2.8) +
    S("M-19 0Q-4 -2 10 -12M-11 12Q-2 0 12 -4M-12 -10Q-4 2 -3 13", c.g3, 2) +
    leaf(c, -11, 2, 40, 0.85, c.g1) +
    leaf(c, 6, 8, 16, 0.8, c.g1) +
    S("M-17 7Q-6 1 2 12M-3 4Q8 2 17 7", c.g3, 2.4) +
    leaf(c, -7, 9, 24, 0.75, c.g2);
  const LOAF =
    "M-20 2C-22 -6 -15 -14 -7 -14.5C-2 -18 8 -16.5 12 -13C19 -11 22 -3 20 3C20 10 11 14 3 14C-5 17 -19 12 -20 2Z";
  const rice = (c, s) =>
    G(
      0,
      0,
      s,
      P(LOAF, c.riceU, ' transform="translate(2 3.5)"') +
        P(LOAF, c.riceD) +
        P(
          "M-19 0C-20 -7 -14 -13.5 -7 -14C-2 -17 7 -16 11 -12.5C16 -10 16 -5 12 -2C10 3 3 2 -1 5C-6 9 -18 8 -19 0Z",
          c.rice,
        ) +
        S(
          "M14 -6l2 1.6M11 1l2 1.6M5 5l2 1.6M-1 8l2 1.6M13 6l-1 2M4 10l2 1.6M17 1l-1 2",
          c.rice,
          1.9,
        ) +
        S(
          "M-13 -5l2 -1M-8 -9l2 1M-1 -12l2 1M6 -9l2 -1M-4 -4l2 -1M-12 1l2 1M-6 3l2 -1M9 -5l1 -2",
          c.riceD,
          1.4,
        ),
    );
  const hull = (V, R, r, f, o) =>
    P(
      `M${n(-V.X(0))} ${n(V.Y(0))}A${R} ${n(R * K)} 0 1 1 ${n(V.X(0))} ${n(V.Y(0))}L${n(V.X(1))} ${n(V.Y(1))}A${r} ${n(r * K)} 0 0 1 ${n(-V.X(1))} ${n(V.Y(1))}Z`,
      f,
      ` opacity="${o}"`,
    );
  const sip = (c, x, y, s) => {
    const V = vessel(17, 11.5, 31, K),
      I = vessel(15.8, 10.4, 31, K),
      straw = (a, b) =>
        S(`M${at5(a)}L${at5(b)}`, c.swL, 4.2) + S(`M${at5(a, 1)}L${at5(b, 1)}`, c.sw, 2.2);
    return G(
      x,
      y,
      s,
      cast(c, 0, 31, 12, 10, 10, 6) +
        hull(V, 17, 11.5, c.clear, c.clearO) +
        V.ring(1, c.lidM) +
        I.wall(0.7, 0.97, c.milk) +
        I.wave(0.7, 0.88, 1.5, c.c2) +
        I.wave(0.7, 0.8, -1.5, c.c3) +
        I.ring(0.7, c.top) +
        `<g opacity=".8">${straw(2, 22)}</g>` +
        berg(c, -4.5, 20.5, -14, 0.85) +
        berg(c, 4.5, 23.5, 12, 0.85) +
        V.strip(0.06, 0.95, -0.88, -0.62, c.lidL, 0.7) +
        S(
          `M${n(-V.X(0))} ${n(V.Y(0))}L${n(-V.X(1))} ${n(V.Y(1))}A11.5 ${n(11.5 * K)} 0 0 0 ${n(V.X(1))} ${n(V.Y(1))}L${n(V.X(0))} ${n(V.Y(0))}`,
          c.cupD,
          1,
        ) +
        P(
          `M-17.8 0V1.4A17.8 ${n(17.8 * K)} 0 0 0 17.8 1.4V0A17.8 ${n(17.8 * K)} 0 0 1 -17.8 0Z`,
          c.lidD,
        ) +
        `<g opacity=".5">${E(0, 0, 17, c.lidM)}</g><ellipse rx="16.9" ry="${n(16.9 * K)}" fill="none" stroke="${c.lidL}" stroke-width="1.9"/><ellipse rx="12.5" ry="${n(12.5 * K)}" fill="none" stroke="${c.lidL}" stroke-width="1"/>` +
        O(3, 0.4, 3, 2.2, c.lidD) +
        straw(-28, 0.6),
      0,
      "coffee",
    );
  };
  const mug4 = (c) => {
    const V = vessel(13.5, 12.4, 19, K);
    return (
      cast(c, 0, 19, 12.4, 10.4, 9, 5) +
      P(
        "M11 5C22 1 27 9 23 16C20 22 13 23 10 21L10.5 16.5C14 17.5 17 16.5 19 13C20.5 9 17 7.5 12 9.5Z",
        c.mugD,
      ) +
      V.wall(0, 1, c.mug) +
      V.strip(0.05, 0.97, -0.88, -0.46, c.mugL, 1) +
      V.strip(0.05, 0.97, 0.5, 0.97, c.mugD, 1) +
      V.ring(0, c.pl) +
      V.ring(0, c.mugI, 1.6) +
      O(0, 2.2, 10.9, 8.5, "#d3ecb4") +
      berg(c, 5, 5.5, 14, 0.62) +
      sprig
    );
  };
  // the mint in it, as in profiles.js: three leaves, each with a light and a dark half. They grow from the drink and one hangs over the rim
  const sprig = [
    [74, 0.68],
    [-58, 1.22],
    [6, 1],
  ]
    .map(
      ([a, k]) =>
        `<g transform="translate(-1.5 3.5) rotate(${a}) scale(${k})">${P("M0 1Q-5 -1 -5 -5.500Q-4.500 -10.500 0 -13V1Z", "#b9e67f")}${P("M0 1Q5 -1 5 -5.500Q4.500 -10.500 0 -13V1Z", "#5fa63a")}</g>`,
    )
    .join("");
  const phone = (c, x, y, s, a) => {
    const d = R2(12, 24, 4);
    return (
      flat(x + 4, y + 4, s, a, P(d, c.sh, ` opacity="${c.so}"`)) +
      flat(x, y + 2, s, a, P(d, c.covD)) +
      flat(
        x,
        y,
        s,
        a,
        P(d, c.cov) +
          G(
            -5.5,
            -17,
            1,
            P(R2(4.6, 5, 2), c.covD) + O(0, -2.2, 1.8, 1.8, c.lens) + O(0, 2.2, 1.8, 1.8, c.lens),
          ) +
          G(
            1,
            8,
            1,
            P("M-5 4C-9 4 -10 1 -9.6 -2C-9 -5 -6 -5 -5.6 -2V0H-4V4Z", c.g2) +
              P("M-5 10V-6C-5 -14 5.5 -14 5.5 -6V10Z", c.g1) +
              P("M-5 10V-6C-5 -10 -3.4 -12 -1.6 -12C-2.4 -8 -2.4 0 -2 10Z", c.g3) +
              P("M-2 10C-2.4 0 -2.4 -8 -1.6 -12H1C2.4 -8 2.4 0 2 10Z", c.g2),
          ),
        "phone",
      )
    );
  };
  const soup = (c) =>
    E(0, 6, 15.5, c.bwU) +
    E(0, 2.6, 17, c.bwD) +
    E(0, 0, 17.6, c.bw) +
    E(0, 1.6, 15, c.pwU) +
    E(0, 2.2, 14.4, c.br) +
    P("M-12 0C-10 -6 -4 -9 3 -9C-3 -6 -8 -2 -9 4C-11 4 -12 2 -12 0Z", c.brL) +
    [
      [4, 8, 1.4],
      [7.5, 6.5, 1.2],
      [6, 9.5, 1],
      [-10, 5, 1.1],
      [1.5, -7.5, 1.2],
    ]
      .map(([x, y, r]) => O(x, y, r * 1.3, r, c.ckD))
      .join("") +
    [
      [-4.5, -2.5],
      [6, -1],
      [-1.5, 5.5],
    ]
      .map(([x, y]) => O(x, y + 1.8, 5.4, 4.3, c.tofS) + O(x, y, 5.4, 4.3, c.tof))
      .join("") +
    S(
      [
        [-8, 7],
        [9, 4],
        [1, -3],
        [3, 3.5],
        [-9.5, -3],
      ]
        .map(([x, y]) => `M${x - 1.3} ${y}a1.3 1.1 0 1 0 2.6 0a1.3 1.1 0 1 0 -2.6 0`)
        .join(""),
      c.g1,
      1,
    );
  const ploy4 = (c, cut) =>
    dish2(c, 37) +
    P("M-4 -17C5 -22 16 -18 17 -11C17 -4 9 -1 2 -1C-4 -3 -8 -12 -4 -17Z", c.cuD) +
    P("M-3 -17C5 -21 15 -17 16 -11C16 -5 9 -2 2 -2C-3 -4 -7 -12 -3 -17Z", c.cu) +
    P("M5 -16.5C10 -17.5 14 -15 14 -11.5C11 -12 8 -12 4 -9C2 -12 2 -15.5 5 -16.5Z", c.cream) +
    G(-11, -6, 1, rice(c, 0.88)) +
    meat(c, 5, -5.5, 14, 0.7) +
    (cut ? G(-7, 10.5, 0.64, spoon(c), 153) + G(-3, 16.5, 0.64, fork(c), 151) : "") +
    [
      [14, 21.5, 2],
      [16.5, 18, -46],
      [29.5, -5, 100],
    ]
      .map(([x, y, a]) => hot(c, x, y, a, 0.8, 1))
      .join("");
  const beam4 = (c) =>
    dish2(c, 37) +
    P(
      "M-27 6C-29 -6 -20 -15 -8 -16C8 -18 20 2 17 15C10 21 2 21.5 -6 21C-18 20 -26 15 -27 6Z",
      c.cuD,
    ) +
    P(
      "M-26 5C-28 -6 -20 -15 -8 -15.5C8 -17 19 2 16 14C10 19.5 2 20 -6 19.5C-17 19 -25 14 -26 5Z",
      c.cu,
    ) +
    P("M-23 4C-23 -4 -18 -10 -12 -11C-17 -5 -18 2 -16 9C-18 13 -23 10 -23 4Z", c.cream) +
    meat(c, -14, 13, 10, 0.8) +
    G(4, -3, 1, rice(c, 1.14)) +
    [
      [-4, 8, 6, 1],
      [11, 4, 60],
      [4, -11, 14, 1],
      [-7, -3, -38],
      [6, 0, -14, 1],
      [-1, 2, 40],
    ]
      .map(([x, y, a, t]) => hot(c, x, y, a, 1.06, t))
      .join("");
  const mint4 = (c) =>
    dish2(c, 32) +
    G(-2, -1, 1, rice(c, 1)) +
    P("M3 -1C8 -5 16 -4 17 1C17 7 10 9 5 7.5C0 6 -1 2 3 -1Z", c.cu) +
    P("M5 0C8 -2.5 13 -2.5 14.5 0C11 0 8 1 5.5 3.5C3.5 3 3.5 1.2 5 0Z", c.cream) +
    leaf(c, 10, 4, -20, 0.5);
  const all = (c) => ({ ...c, ...N4[c === C.dark ? "dark" : "light"] });
  const at4 = (c, x, y, r, h, s = 1, p = "") =>
    cast(c, x, y + 2, r * 0.95, r * 0.95 * K, 7, 6) + G(x, y, s, h, 0, p);
  return {
    wide: (b) => {
      const c = all(b);
      return (
        P("M0 0H342V168H0Z", c.f1) +
        stool(c, 40, 12, 1.87, -20) +
        table(c, 230, 61, 153, 221, 84, 92) +
        sip(c, 101, 34, 1) +
        at4(c, 157, 20, 33, G(0, 0, 0.89, ploy4(c, 1))) +
        at4(c, 217, 2, 22.5, G(0, 0, 0.8, glory(c))) +
        at4(c, 272, 2, 29, G(0, 0, 0.9, mint4(c))) +
        G(315, 27, 0.94, mug4(c), 0, "mug") +
        at4(c, 139.5, 73, 18.5, G(0, 0, 1.13, soup(c))) +
        cast(c, 219, 96, 53, 53 * K, 9, 8) +
        at4(c, 313, 98, 33, G(0, 0, 0.89, beam4(c))) +
        phone(c, 310, 151, 0.78, 24) +
        at4(c, 221, 187, 43, dish2(c, 43) + G(0, -6, 1, rice(c, 1.25))) +
        G(171, 146, 0.8, fork(c), 86) +
        G(272, 147, 0.8, spoon(c), 92) +
        G(219, 84, 1.13, curry(c)) +
        G(242, 80.5, 0.9, ladle(c), -31, "ladle") +
        puff(c, 196, 74, 1.1)
      );
    },
    tile: (b) => {
      const c = all(b);
      return (
        P("M0 0H164V112H0Z", c.t0) +
        E(82, 53, 61, c.t2) +
        sip(c, 19, 18, 0.8) +
        at4(c, 20, 85, 29, G(0, 0, 0.79, ploy4(c))) +
        cast(c, 81, 54, 35, 35 * K, 8, 7) +
        at4(c, 138.5, 85, 29, G(0, 0, 0.79, beam4(c))) +
        G(81, 45, 0.75, curry(c)) +
        G(97.5, 43, 0.66, ladle(c), -24, "ladle") +
        puff(c, 66, 38, 0.76)
      );
    },
  };
})();
const desk = {
  tile: (c) => {
    const yd = 52,
      lamp = [37, 22, 0.8],
      [w, d] = cone(c, yd, [...ends(lamp), 96, 86, 106, 34, 0.72]);
    return (
      P("M0 0H164V112H0Z", c.wall) +
      P("M0 0H164V15H0Z", c.ceil) +
      panel(c, "M92 0H150L138 9H88Z", "M93 3H143M91 6.200H139") +
      panel(c, "M22 0H74L75 9H32Z", "M50 3H72M50 6.200H73") +
      P("M0 14H164V19H0Z", c.rail) +
      P(`M0 ${yd - 4}H164V${yd}H0Z`, c.railD) +
      w +
      P(`M0 ${yd}H164V112H0Z`, c.desk) +
      d +
      keyboard(c, -70, 36, 79, 14, -17, 0.1, -4) +
      shadows(c, [
        [145, 79, 12, 4, 26, 4],
        [82, 89, 21, 7, 32, 5],
        [103, 92, 16, 7, 14, 3],
        [142, 106, 10, 3, 7, 1.5],
        [43, 101.5, 10, 3.4, 9, 2],
      ]) +
      cup(c, 143.5, 28, 1) +
      G(80, 29, 0.9, tiffin(c, 25, 0.3, 19, 3)) +
      G(101, 83, 0.84, hand(c), 0, "bananas") +
      G(130.5, 103, 0.84, mine(c, -4), 0, "banana") +
      G(45, 98, 0.82, peel(c), 0, "peel") +
      `<g data-part="lamp">` +
      arm(c, [-6, 25], [28, 5]) +
      G(lamp[0], lamp[1], lamp[2], shadeOf(c), -24) +
      knob(c, [28, 4.5], 3.6) +
      "</g>"
    );
  },
  wide: (c) => {
    const top = 42,
      yd = 86,
      lamp = [164, 31, 1],
      [w, d] = cone(c, yd, [...ends(lamp), 246, 130, 134, 44, 0.72]),
      five = [-240, -140, -40, 60, 160];
    return (
      P("M0 0H342V168H0Z", c.ceil) +
      P(
        [
          [0, 9, 1, 0.84],
          [12, 16.5, 0.79, 0.72],
        ]
          .map(([y, z, g, q]) =>
            five
              .map(
                (a) =>
                  `M${n(171 + a * g)} ${y}H${n(171 + (a + 62) * g)}L${n(171 + (a + 62) * q)} ${z}H${n(171 + a * q)}Z`,
              )
              .join(""),
          )
          .join(""),
        c.off,
      ) +
      S(
        five
          .map(
            (a) =>
              `M${n(171 + (a + 5) * 0.95)} 3H${n(171 + (a + 57) * 0.95)}M${n(171 + (a + 5) * 0.9)} 6H${n(171 + (a + 57) * 0.9)}`,
          )
          .join(""),
        c.tube,
        1.2,
      ) +
      P(`M0 18H342V${top}H0Z`, c.blind) +
      S("M5 31H342", c.slat, 22, ' stroke-dasharray="2 10"') +
      P(`M0 ${top}H342V${yd}H0Z`, c.wall) +
      P(`M0 ${top - 3}H342V${top + 2}H0Z`, c.rail) +
      P(`M0 ${yd - 4}H342V${yd}H0Z`, c.railD) +
      w +
      note(c, 88, 55, c.n2, -4) +
      note(c, 110, 59, c.n3, 5) +
      P(`M0 ${yd}H342V168H0Z`, c.desk) +
      d +
      P("M26 94H46V104H26Z", c.lampD) +
      P("M12 101H62L66 106H8Z", c.kbD) +
      P("M70 45H74V93L70 96Z", c.lampD) +
      P("M-4 45H70V96H-4Z", c.scrB) +
      P("M-4 48.500H66.500V91H-4Z", c.scr) +
      P("M8 56H56V83H8Z", c.win) +
      S("M14 62.500H38M14 76.500H31", c.bar, 3) +
      S("M14 69.500H48", c.bar2, 3) +
      keyboard(c, 8, 118, 123, 15, 63, 0.1, -7) +
      shadows(c, [
        [314, 128, 14, 4.6, 30, 4],
        [210, 138, 27, 9, 40, 6],
        [245, 142, 20, 8, 18, 4],
        [294, 156, 13, 3.6, 10, 2],
        [147, 152, 12, 4.4, -7, 2],
      ]) +
      cup(c, 311, 64, 1.2) +
      G(207, 63, 1.14, tiffin(c, 25, 0.28, 19, 3)) +
      G(242, 130, 1.06, hand(c), 0, "bananas") +
      G(280, 152, 1.1, mine(c, -4), 0, "banana") +
      G(148, 147, 1.06, peel(c), 0, "peel") +
      `<g data-part="lamp">` +
      P("M90 35H104V51Q97 54.500 90 51Z", c.lamp) +
      P("M90 35H95V53L90 51Z", c.lit) +
      O(98.5, 46.5, 2.5, 2.5, c.lampD) +
      arm(c, [97, 38], [74, 14]) +
      arm(c, [74, 14], [150, 13]) +
      knob(c, [97, 38], 4) +
      knob(c, [74, 14], 4) +
      G(164, 31, 1, shadeOf(c), -24) +
      knob(c, [152, 12], 4) +
      "</g>"
    );
  },
};
// fourteen umbrellas lean at the wall beside her cupboard. She lends out everything, and today all of them came back, and three that are not hers
const CLOTH = {
  light: [
    ["#ef6a55", "#c9492f"],
    ["#4f96d2", "#3470a8"],
    ["#ffcb4a", "#dd9f2e"],
    ["#4fb3a4", "#2f8a82"],
    ["#a489df", "#8468c0"],
    ["#f59ab0", "#d6708c"],
    ["#4a5c86", "#33436b"],
  ],
  dark: [
    ["#e2604c", "#a93d33"],
    ["#4785c0", "#2c5b8f"],
    ["#f2cf5e", "#b98a45"],
    ["#3f9c90", "#256b6c"],
    ["#9a80dc", "#6a53ad"],
    ["#e58aa2", "#ad5874"],
    ["#5a6ba0", "#3a4778"],
  ],
};
const FOLDED =
  "M-.900 1L-4.800 -14Q-6 -26 -4.200 -43L-1.500 -45H1.500L4.200 -43Q6 -26 4.800 -14L.900 1Z";
const closedUmbrella = ([a, b], { strap, handle, steel }, its = "") =>
  S("M0 -44V-54Q0 -58.500 3.600 -58.500T7.200 -54.500V-53", handle, 2.6) +
  P("M-.9 0V6H.9V0Z", steel) +
  P(FOLDED, a) +
  P(
    "M0 1L1 -14L.5 -45H1.500L4.200 -43Q6 -26 4.800 -14L.900 1ZM-2.700 -12L-2.400 -42L-1.500 -44L-1.700 -20Z",
    b,
  ) +
  its +
  P("M-5.300 -28.500Q0 -26 5.300 -28.500V-25.500Q0 -23 -5.300 -25.500Z", strap);
const umbrellas = {
  tile: (c) => {
    const isDay = c === C.light,
      cloth = CLOTH[isDay ? "light" : "dark"],
      look = isDay
        ? { strap: "#fff6df", handle: "#8a5b48", steel: "#8a94b8" }
        : { strap: "#efe0c6", handle: "#3a2a44", steel: "#a9b0d2" };
    // the cook's: green and white, and mended with a square of her striped towel
    const cooks = [isDay ? "#25a287" : "#1f8a7b", isDay ? "#fff6e6" : "#e9d3bf"],
      patch =
        P("M-4.600 -21L.8 -20.300L.6 -14.300L-4.300 -15Z", "#f57f9d") +
        P("M-2.900 -20.800L-1.300 -20.600L-1.200 -14.500L-2.700 -14.800Z", "#ffe1e5");
    const row = [
      [9, 1, -3],
      [17, 4, 3],
      [24.5, 0, -2],
      [32, 5, 4],
      [39.5, 2, -4],
      [47, 3, 2],
      [54.5, 6, -4],
      [62, 1, 4],
      [69.5, 0, -2],
      [77, 5, 4],
      [84.5, 3, -3],
      [92, 1, 4],
      [99.5, 6, -4],
      [107.5, 2, 3],
    ];
    return (
      P("M0 0H164V112H0Z", c.wall) +
      P("M0 0H164V12H0Z", c.ceil) +
      panel(c, "M20 0H78L80 8H30Z", "M50 2.600H75M50 5.400H76") +
      P("M0 11H164V15H0Z", c.rail) +
      P("M0 90H164V94H0Z", c.railD) +
      P("M0 94H164V112H0Z", c.desk) +
      // the light of the window runs over the wall, and the umbrellas throw it back as one flat shadow
      P("M0 15H52L118 90H30L0 58Z", c.glowW) +
      P("M6 104H116L126 97H18Z", c.sh2, ' opacity=".55"') +
      P("M118 60H164V106H118Z", c.sh2) +
      P("M122 65H164V82H122ZM122 86H164V102H122Z", c.sh1) +
      P("M138 72H152V74.500H138ZM138 93H152V95.500H138Z", c.cupD) +
      P("M113 54H164V60.500H113Z", c.pw) +
      P("M113 58H164V60.500H113Z", c.pwD) +
      shadows(c, [[145, 54.5, 6.5, 2, 12, 1]]) +
      cup(c, 143, 28.5, 0.5) +
      row
        .toSorted((a, b) => a[1] - b[1])
        .map(([x, y, turn]) => {
          const i = row.findIndex(([other]) => other === x);
          return G(
            x,
            95 + y,
            1,
            i === 9 ? closedUmbrella(cooks, look, patch) : closedUmbrella(cloth[(i * 3) % 7], look),
            turn,
            i === 9 ? "her-umbrella" : "",
          );
        })
        .join("")
    );
  },
};
export default {
  names: ["desk", "lunch-two", "lunch-two-not-spicy", "lunch-four", "umbrellas"],
  draw: ({ name, format, theme }) =>
    `<svg viewBox="0 0 ${format === "tile" ? "164 112" : "342 168"}">${{ desk, "lunch-two": lunchTwo, "lunch-two-not-spicy": { tile: (c) => lunchTwo.tile(c, true) }, "lunch-four": lunchFour, umbrellas }[name]?.[format](C[theme]) ?? ""}</svg>`,
};
