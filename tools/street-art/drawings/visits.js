// Visits and parties: ploys-home, birthday, friend-arrives. Each place has one camera: world in metres, X to the right, Y up, Z towards you.

const i0 = (v) => Math.round(v),
  n = (v) => +v.toFixed(1),
  n2 = (v) => +v.toFixed(2),
  xy = (p) => `${i0(p[0])} ${i0(p[1])}`;
const P = (d, fill, more = "") => `<path d="${d}" fill="${fill}"${more}/>`;
const line = (d, stroke, w, more = "") =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}"${more}/>`;
const shape = (Q) => `M${Q.map(xy).join(" ")}Z`,
  fine = (Q) => `M${Q.map((p) => `${n(p[0])} ${n(p[1])}`).join(" ")}Z`;
const oval = (x, y, rx, ry, fill, more = "") =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${more}/>`;
const move = (x, y, html, more = "") =>
  `<g transform="translate(${n(x)} ${n(y)})${more}">${html}</g>`;
const put = (x, y, s, html) => move(x, y, html, ` scale(${n2(s)})`);
const part = (name, x, y, s, html) => put(x, y, s, `<g data-part="${name}">${html}</g>`);
const soft = (o) => ` opacity="${o}"`;
const rect = (x0, x1, z0, z1) => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
];
const camera = ({ x, y, z, a, f, cx, hy }) => {
  const c = Math.cos((a * Math.PI) / 180),
    s = Math.sin((a * Math.PI) / 180),
    far = (X, Z) => Math.max(0.12, (z - Z) * c - (X - x) * s);
  const at = (X, Y, Z = 0) => {
      const d = far(X, Z);
      return [cx + (f * ((X - x) * c + (z - Z) * s)) / d, hy - (f * (Y - y)) / d];
    },
    px = (X, Z) => f / far(X, Z),
    flat = (X, Y, Z) => (y - Y) / far(X, Z);
  return {
    at,
    px,
    flat,
    up: (x0, x1, y0, y1, Z = 0) =>
      shape([at(x0, y0, Z), at(x1, y0, Z), at(x1, y1, Z), at(x0, y1, Z)]),
    lay: (Q, Y = 0) => shape(Q.map(([X, Z]) => at(X, Y, Z))),
    disc: (X, Y, Z, r, fill, more) => {
      const [u, v] = at(X, Y, Z),
        k = px(X, Z) * r;
      return oval(u, v, k, k * flat(X, Y, Z), fill, more);
    },
  };
};
// cuts a polygon on the ground to a convex one; both are lists of [X, Z]
const cut = (A, B) => {
  const turn = Math.sign(
    B.reduce((t, p, i) => {
      const q = B[(i + 1) % B.length];
      return t + p[0] * q[1] - q[0] * p[1];
    }, 0),
  );
  return B.reduce((Q, p, i) => {
    const q = B[(i + 1) % B.length],
      side = (k) => ((q[0] - p[0]) * (k[1] - p[1]) - (q[1] - p[1]) * (k[0] - p[0])) * turn,
      o = [];
    Q.forEach((k, j) => {
      const m = Q[(j + 1) % Q.length],
        u = side(k),
        v = side(m);
      if (u >= 0) o.push(k);
      if (u * v < 0)
        o.push([k[0] + ((m[0] - k[0]) * u) / (u - v), k[1] + ((m[1] - k[1]) * u) / (u - v)]);
    });
    return o;
  }, A);
};

// ---- what more than one picture needs
// her iced coffee, 25 wide and 44 high without the straw. top: what stands in it besides the straw
const coffee = (C, top = "") =>
  `${oval(4, 0, 13, 4.5, C.shade, soft(0.25))}${P("M1.2-44L8.4-70.6L12.8-69.4L5.6-43Z", "#fff3e6")}${P("M2.9-43.6L10.1-70.1L12.8-69.4L5.6-43Z", "#e8664c")}${P("M-12.5-42L-9-2C-8 2.4 8 2.4 9-2L12.5-42Z", "#fff6e6")}${P("M-11.4-34L-8.3-3C-7 1 7 1 8.3-3L11.4-34C6-31-6-31-11.4-34Z", "#fbe3c8")}${P("M-11.4-34L-9.8-17C-7-13-4-19-1-15C2-11 6-18 9.7-16L11.4-34C6-31-6-31-11.4-34Z", "#dba171")}${P("M-11.4-34L-10.5-25C-7-22-5-27-1-24C3-21 6-26 10.5-25L11.4-34C6-31-6-31-11.4-34Z", "#ab6a4c")}${P("M-8-37L-2-38.5L0-32L-6.5-30.5ZM2-36L8-37.5L9-31L3.5-30Z", "#fbe3c8")}${P("M9.6-33L7.4-32.7L5.3-4H7Z", "#fff6e6")}${oval(0, -42, 13.5, 4, "#c9bce6")}${oval(0, -43.2, 13.5, 4, "#fff6e6")}${top}`;
const LEAF = "M0 0C2-3.3 7.5-3.3 10 .4C7 3.3 2 3.3 0 0Z",
  HALF = "M0 0C2-3.3 7.5-3.3 10 .4C6-.3 3-.2 0 0Z";

// ==== 1. ploys-home, seen from the porch at dusk
const HOME = {
  light: {
    wall: "#ac9dda",
    glowA: "#c3b1de",
    glowB: "#dfc9dc",
    trim: "#eee6f6",
    trimLow: "#c9bce6",
    al: "#4d427c",
    alLit: "#8575b4",
    porch: "#9c8dca",
    p1: "#d5b6c6",
    p1line: "#c5a2ba",
    p2: "#ffdfae",
    p2line: "#f0c493",
    track: "#fff3d4",
    room: "#ffdf98",
    roomHi: "#ffebb3",
    floor: "#f3b877",
    pool: "#ffd08a",
    stair: "#eeb06f",
    stairLow: "#d08c5e",
    cage: "#fff3d4",
    cur: "#ffc9a4",
    curLow: "#f6b596",
    curHi: "#ffd8b8",
    table: "#ee7f66",
    tableLow: "#c95a4a",
    tableHi: "#ffa98a",
    under: "#d9955f",
    plate: "#fffaf0",
    plateIn: "#efe6f4",
    blue: "#6f9fd0",
    steel: "#b9b1d8",
    steelHi: "#ece7f8",
    steelLow: "#8f84b8",
    steam: "#fffbee",
    lamp: "#4d427c",
    lampHi: "#7a69ab",
    glow: "#fffbe6",
    seat: ["#a78fd6", "#8671ba", "#c6b3e8"],
    seat3: ["#f08a6c", "#cf6450", "#ffb796"],
    seat2: ["#5fb0b4", "#3f8b98", "#9bd3cc"],
    leaf: "#4f9086",
    leafHi: "#8cc097",
    leafLow: "#356b72",
    stem: "#7d5a6c",
    bud: "#e08a78",
    jar: "#3f9ca6",
    jarHi: "#7fcbc6",
    jarLow: "#2b7486",
    soil: "#5d4560",
    shade: "#40265e",
  },
  dark: {
    wall: "#3d3272",
    glowA: "#51407f",
    glowB: "#76598a",
    trim: "#6a5b9f",
    trimLow: "#4c3f80",
    al: "#1e1842",
    alLit: "#574a8c",
    porch: "#31275f",
    p1: "#694976",
    p1line: "#5b3e6a",
    p2: "#eab986",
    p2line: "#d39c74",
    track: "#ffe3b4",
    room: "#ffd78d",
    roomHi: "#ffe4a4",
    floor: "#e6a76b",
    pool: "#f4bc7c",
    stair: "#dd9d63",
    stairLow: "#bd7b52",
    cage: "#ffeccb",
    cur: "#f7b692",
    curLow: "#e6a187",
    curHi: "#fdc4a2",
    table: "#e4735c",
    tableLow: "#b54c3f",
    tableHi: "#fb9d80",
    under: "#c48558",
    plate: "#fff6e6",
    plateIn: "#e9dcec",
    blue: "#6293c6",
    steel: "#aca3d0",
    steelHi: "#e4ddf4",
    steelLow: "#8276ae",
    steam: "#fffaea",
    lamp: "#2a2156",
    lampHi: "#54478a",
    glow: "#fff4cc",
    seat: ["#9a82cb", "#7661ab", "#b9a5de"],
    seat3: ["#dc7359", "#b65143", "#f0a184"],
    seat2: ["#54a3a8", "#357d8b", "#8bc6c1"],
    leaf: "#2f6a6e",
    leafHi: "#65a086",
    leafLow: "#1f4a57",
    stem: "#5f4560",
    bud: "#c77468",
    jar: "#2f7f8c",
    jarHi: "#62b0b0",
    jarLow: "#1f5a6e",
    soil: "#38264a",
    shade: "#120a2c",
  },
};
// what stands on the table. A plate is 20 wide, e says how flat a circle looks from here
const plate = (C, e) =>
  `${oval(0.8, 1.4, 10.4, 10.4 * e, C.tableLow)}${oval(0, 0, 10, 10 * e, C.plate)}${oval(0, 0.1, 8.3, 8.3 * e, "none", ` stroke="${C.blue}" stroke-width=".9"`)}`;
const STICKS = "M-10-1l6-4M-6 2l5-3M-5-5l5-4M0-4l6 1M3-9l3 5M1 2l6-3M6-5l5 4",
  BITS =
    "M-10-1l4-3 3 3-4 3zM-5-6l4-3 3 3-4 3zM2-8l4-1 2 4-5 1zM-1 0l4-3 3 3-3 3zM6-3l4-1 2 4-4 1z";
const HEAPS = [
  [-31, -13, 10, "#cf86a8", BITS, "#f4cbd9"],
  [-6, -13, 10, "#8fb84f", BITS, "#dbea9f"],
  [-41, -6, 11, "#e0c069", STICKS, "#fff1bd"],
  [22, -6, 11, "#c98a4b", STICKS, "#f6dba8"],
  0,
  [-24, 6, 12, "#e0744a", BITS, "#ffc9a8"],
  [33, 6, 12, "#7da24a", BITS, "#ef8f6c"],
  [12, 12, 13, "#c9935a", BITS, "#f3d3a2"],
];
const FOOD = {
  // miang kham: leaves, on each a small heap of one thing, the syrup in the middle. One wraps it by hand
  miang: (C, e, lite) =>
    lite
      ? put(
          0,
          0,
          0.152,
          `${oval(4, 8, 69, 22, C.tableLow)}${oval(0, 3, 66, 20, C.steel)}${oval(0, 0, 66, 20, C.blue)}${oval(0, -0.5, 63, 19, C.plate)}${P("M-60-6C-44-22-14-16-4 0C-20 13-46 11-60-6ZM60-7C44-22 16-16 6 0C22 12 46 10 60-7ZM-26 9C-6-4 26 0 34 15C12 25-16 22-26 9Z", "#7fb56c")}${P("M-22-14Q-22-3-2-1Q18-3 18-14Z", C.plateIn)}${oval(-2, -14, 20, 5.5, C.plate)}${oval(-2, -14, 16, 4, "#9b5a3c")}${[
            [-33, 0, "#ee8750"],
            [35, -1, "#e9c65e"],
            [4, 15, "#c88a5c"],
          ]
            .map(([x, y, c]) =>
              put(x, y, 1.7, P("M-11 1C-11-3-7-5-5-7S1-10 4-7C7-6 11-3 11 1C10 5-10 5-11 1Z", c)),
            )
            .join("")}`,
        )
      : put(
          0,
          0,
          0.152,
          `${oval(4, 8, 69, 22, C.tableLow)}${oval(0, 3, 66, 20, C.steel)}${oval(0, 0, 66, 20, C.blue)}${oval(0, -0.5, 63, 19, C.plate)}${P("M-7-8C26-3 9-14-6-19C-21-18-35-12-7-8ZM-22-5C-25-14-54-12-63-8C-53-1-14 8-22-5ZM1 3C-31 2 1 19 29 26C41 20 31 2 1 3Z", "#66a070")}${P("M-18-8C2-12-29-18-45-19C-50-15-38-3-18-8ZM6-4C29 8 46-1 39-7C19-12-14-14 6-4ZM-14 0C-39-9-47 3-38 12C-14 16 20 11-14 0ZM10 0C2 11 49 17 65 13C51 4 14-8 10 0Z", "#7fb56c")}${HEAPS.map(
            (q) => {
              if (!q)
                return `${P("M-22-12Q-22-2-6 1Q10-2 10-12Z", C.plateIn)}${oval(-6, -12, 16, 4.5, C.plate)}${oval(-6, -12, 13, 3.3, "#9b5a3c")}`;
              const [x, y, s, f, t, g] = q;
              return put(
                x,
                y,
                s / 10,
                P("M-11 1C-11-3-7-5-5-7S1-10 4-7C7-6 11-3 11 1C10 5-10 5-11 1Z", f) +
                  (t === BITS ? P(t, g) : line(t, g, 2)),
              );
            },
          ).join("")}`,
        ),
  // soup, with the ladle in it
  pot: (C, e) =>
    `${oval(1.5, 2, 11.5, 11.5 * e, C.tableLow)}${P("M-14-9H14L13-6H-13Z", C.steelLow)}${P("M-11-11C-11-3-10 0-8 1.5C-4 3.5 4 3.5 8 1.5C10 0 11-3 11-11Z", C.steel)}${P("M5-11C5-4 4.5 0 3 2.9C5 2.7 7 2.2 8 1.5C10 0 11-3 11-11Z", C.steelHi)}${P("M-11-11C-11-3-10 0-8 1.5C-7.5 1.8-7 2-6 2.3C-7.5-2-7.5-6-7.3-11Z", C.steelLow)}${oval(0, -11, 11, 11 * e, C.steelHi)}${oval(0, -10.6, 9.5, 9.5 * e, "#ee8750")}${P("M-6-10.5C-5-12-2-12-1-10.8C-2-9.4-5-9.4-6-10.5Z", "#ffc3a0")}${P("M-2-9L2-10L1-8.3Z", "#7fb56c")}${line("M4.5-10.2L9.6-21.5Q11-24 13-22.3", C.steelLow, 1.8)}`,
  fish: (C, e) => {
    const f = e * 1.45,
      body =
        "M-10.5 0C-8-4.4-3-5.4 1-4.6C4-4 6-2 7-.9L12.6-6.2C11-2 11 1.6 12.6 6L7 .9C5 3.2 1 5-3 4.8C-7 4.4-9.5 2.2-10.5 0Z";
    return `${oval(0.8, 1, 14.5, 7.6 * f, C.tableLow)}${oval(0, 0.4, 14, 7.3 * f, C.steel)}${oval(0, 0, 14, 7.3 * f, C.blue)}${oval(0, 0, 13, 6.6 * f, C.plate)}<g transform="scale(1 ${n2(f)})">${P(body, "#a9633c")}<g transform="translate(0-2.5)">${P("M-5-4.5L-2.5-7.2L3.5-6.2L4.5-3.3Z", "#a9633c")}${P(body, "#e0984f")}${P("M-10.5 0C-8-4.4-3-5.4 1-4.6C4-4 6-2 7-.9C2-2.6-5-2.6-10.5 0Z", "#f8c481")}${P("M-10.5 0C-9-2.7-7.4-4-5.6-4.6C-4.2-2-4.2 2-5.6 4.6C-7.8 3.8-9.6 2-10.5 0Z", "#b9723f")}${P("M-2.6-4L-.4 3.6L.8 3.4L-1.3-4.2ZM.9-3.7L2.9 3L4 2.5L2.2-3.5Z", "#a25c4a")}${P("M7-.9L12.6-6.2C11-2 11 1.6 12.6 6L7 .9Z", "#b9723f")}${oval(-7.8, -1, 1.3, 2, "#fff3dc")}${oval(-7.9, -1, 0.7, 1.2, "#5b2b4a")}</g></g>`;
  },
  // a bowl heaped with rice, the spoon stands in it. Its lid lies beside it
  lid: (C, e) =>
    `<g transform="translate(16 2)">${oval(-15.5, -1, 8.5, 8.5 * e, C.tableLow)}${oval(-16, -10.5, 2, 1.9, "#6f97bf")}${P("M-24-2C-24-7-20-9.5-16-9.5S-8-7-8-2C-11 .6-21 .6-24-2Z", "#dcecf4")}${P("M-8-2C-8-7-12-9.5-16-9.5C-12.5-7-11.5-3-12.5-.4C-10.5-.7-9-1.2-8-2Z", "#b3cfe3")}</g>`,
  rice: (C, e) =>
    `${oval(1.5, 1, 9, 9 * e, C.tableLow)}${line("M-1-15L-6.5-26", C.steelLow, 2)}${P("M-10-8C-10-12-7-13-6-15S-2-19 1-19S6-17 7-14.5S10-12 10-8C5-5-5-5-10-8Z", "#fffdf6")}${P("M10-8C10-12 8-12.5 7-14.5S4.5-18.5 2.5-18.8C3-15.5 5.5-14.5 5.3-11.5C5.2-9.5 5-8 4.5-6.2C7-6.5 8.5-7.2 10-8Z", "#ecdccb")}${P("M-10.5-8.5C-10-3-8 0-4.5 1.3C-1.5 2.1 1.5 2.1 4.5 1.3C8 0 10-3 10.5-8.5C5-5.8-5-5.8-10.5-8.5Z", "#9cc0dc")}${P("M10.5-8.5C10-3 8 0 4.5 1.3C3 1.7 1.5 1.9 .5 1.9C4-.5 5.3-3.5 5.5-6.8C7.5-7.2 9-7.7 10.5-8.5Z", "#6f97bf")}`,
  // a place for a guest: fork left, spoon right
  place: (C, e, lite) =>
    `${plate(C, e)}${lite ? "" : line("M-14-.5L-13.2 3.5M14-1.5L14.8 3.5", C.steelHi, 1)}${lite ? "" : P("M-15.7-5.3L-15.4-1.7L-14.5-.3H-13.5L-12.9-1.7L-13.1-5.3H-13.6L-13.7-2.4H-14.1L-14.2-5.3H-14.7L-14.6-2.4H-15L-15.2-5.3Z", C.steelHi)}${lite ? "" : oval(13.8, -2.8, 1.3, 1.8, C.steelHi)}`,
  cup: (C) => put(0, 0, 0.3, coffee(C)),
};
const SOLE =
  "M0-14C3-14 5-11.5 5-7.5C5-3 3.9-1 3.9 4C3.9 10 3 14 0 14C-3 14-3.7 10-3.7 4C-3.6-1-4.3-3-4.3-7.5C-4.2-11.5-3-14 0-14Z";
const SHOES = { you: ["#8d84c4", "#6c5f9c", "#cdc6ee"], dad: ["#5d6296", "#3f4172", "#a9aed6"] };
// one flat shoe on the porch: [colour, x, z, where the toes point, left or right foot, size]
const shoe = (V, C, [tone, X, Z, a, foot, s]) => {
  const { at, px } = V.cam,
    t = (a * Math.PI) / 180,
    o = at(X, 0, Z),
    q = 0.1 * s,
    u = at(X + q * Math.cos(t), 0, Z + q * Math.sin(t)),
    v = at(X - q * Math.sin(t), 0, Z + q * Math.cos(t)),
    m = [
      ((u[0] - o[0]) / 10) * foot,
      ((u[1] - o[1]) / 10) * foot,
      (v[0] - o[0]) / 10,
      (v[1] - o[1]) / 10,
    ]
      .map(n2)
      .join(" ");
  const th = px(X, Z) * 0.024 * s,
    L = V.L,
    r = 0.034 * s,
    c = at(X + (X - L[0]) * r, 0, Z + (Z - L[2]) * r),
    lay = (p, y, html) => `<g transform="matrix(${m} ${n(p[0])} ${n(p[1] + y)})">${html}</g>`,
    [b, l, h] = SHOES[tone];
  return (
    lay(c, 0, P(SOLE, C.shade, soft(0.26))) +
    lay(o, 0, P(SOLE, l)) +
    lay(
      o,
      -th,
      P(SOLE, b) +
        (tone === "you"
          ? P("M0-8C3-8 2.6 10.5 0 10.5C-2.6 10.5-3-8 0-8Z", l, soft(0.3)) +
            line("M-4 0C-4-6-2-8.5 0-9.5C2.5-8.5 4.6-6 4.7 0", h, 2.1)
          : P("M0-3C3.5-3 3.6 1 3 5C2.8 10 2 12 0 12C-2 12-2.8 10-3 5C-3.4 1-3.4-3 0-3Z", l) +
            P(
              "M0 0C2.4 0 2.4 3 2 5C1.8 9 1.3 10.5 0 10.5C-1.3 10.5-1.8 9-2 5C-2.3 3-2.2 0 0 0Z",
              h,
            )),
    )
  );
};
// the friend's trainers, the only laces at this door, seen from behind: the heel in front, the opening, the laces beyond, the toes towards the house. One stands neatly, the other askew a step away, its lace open. 110 long
const trainer = (lace) =>
  `${P("M-22 32C-27 10-31-15-33-36C-34-58-19-71 0-71S34-58 33-36C31-15 27 10 22 32C19 44-19 44-22 32Z", "#8f5f8c")}${P("M-22 26C-27 5-31-20-33-41C-34-63-19-76 0-76S34-63 33-41C31-20 27 5 22 26C19 38-19 38-22 26Z", "#fff3e2")}${P("M-20 6C-24-10-28-28-28-43C-28-61-16-70 0-70S28-61 28-43C28-28 24-10 20 6V22C17 32-17 32-20 22Z", "#e96f55")}${P("M-20 8C-12 22 12 22 20 8V22C17 32-17 32-20 22Z", "#c94f42")}${P("M-20 4C-21-20-12-26 0-26S21-20 20 4C18 20-18 20-20 4Z", "#f58a6b")}${P("M-16 4C-17-17-11-25 0-25S17-17 16 4C14 17-14 17-16 4Z", "#6f3048")}${P("M-16 4C-14 17 14 17 16 4C15 1 14-1 12-2C9 6-9 6-12-2C-14-1-15 1-16 4Z", "#a84c4a")}${P("M-11-13C-14-29-9-38 0-38S14-29 11-13C5-19-5-19-11-13Z", "#ffb093")}${P("M-18-55C-12-65 8-67 15-59C6-61-6-59-13-51Z", "#ff9f7e")}${line(`M-16-22Q0-31 16-22M-17-31Q0-40 17-31M-16-40Q0-49 16-40${lace}`, "#fff6e2", 3.6)}`;
const trainers = (V, C, Q) =>
  Q.map(([x, y, z, s, a], i) => {
    const [u, v] = V.cam.at(x, y, z);
    return put(
      u,
      v,
      V.cam.px(x, z) * 0.0021 * s,
      `<g transform="rotate(${a})">${move(-9, 7, P("M-22 34C-27 10-31-15-33-38C-34-62-19-77 0-77S34-62 33-38C31-15 27 10 22 34C20 47-20 47-22 34Z", C.shade, soft(0.24)))}${trainer(i ? "M-16-22C-34-28-40-10-50-14S-58 4-68 0M16-22C30-20 32-2 42-4S46 14 56 14" : "M-16-22C-26-20-24-10-31-8M16-22C25-18 24-9 30-8")}</g>`,
    );
  }).join("");
// a cushion on the floor
const cushion = (V, [X, Z, r, tone], C) => {
  const [u, v] = V.cam.at(X, V.step, Z),
    k = (V.cam.px(X, Z) * r) / 20,
    [b, l, h] = C[tone],
    e = V.cam.flat(X, 0, Z);
  return put(
    u,
    v,
    k,
    `${oval(0, 1, 22, 22 * e, C.under)}${oval(0, -1, 20, 20 * e, l)}${oval(0, -3.5, 20, 20 * e, b)}${oval(-1, -5, 14, 13 * e, h)}`,
  );
};
const rubber = (C) =>
  `${line("M0 0C-2-20 3-44 0-78", C.stem, 2.6)}${[
    [-1, -8, 166, 29, 0],
    [1, -12, 17, 32, 1],
    [-1, -26, 189, 33, 0],
    [1, -31, -8, 34, 1],
    [0, -43, 208, 31, 0],
    [1, -49, -32, 31, 1],
    [0, -60, 228, 27, 0],
    [1, -66, -58, 25, 1],
    [0, -72, 252, 21, 0],
  ]
    .map(
      ([x, y, a, l, lit]) =>
        `<g transform="translate(${x} ${y}) rotate(${a}) scale(${n2(l / 10)})">${P(LEAF, lit ? C.leaf : C.leafLow)}${P(HALF, lit ? C.leafHi : C.leaf)}</g>`,
    )
    .join("")}${P("M-1.5-76C-2-84 0-92 3-97C3.5-88 3-82 1.5-76Z", C.bud)}`;
const jar = (C) =>
  `${P("M-14-27C-21-20-20-6-12 0C-7 3 7 3 12 0C20-6 21-20 14-27Z", C.jar)}${P("M14-27C21-20 20-6 12 0C9 1.6 6 2.3 3 2.5C12-7 13-20 7-27Z", C.jarHi)}${P("M-14-27C-21-20-20-6-12 0C-10 1.2-8 2-5 2.4C-13-7-14-20-9-27Z", C.jarLow)}${oval(0, -27, 16, 4.8, C.jarHi)}${oval(0, -27, 13, 3.4, C.soil)}`;
// the fan that every house has, turned to the table: it blows the steam out of the door
const standFan = (V, C) => {
  const [X, Z] = V.fan,
    [u, v] = V.cam.at(X, V.step, Z);
  return put(
    u,
    v,
    V.cam.px(X, Z) * 0.012,
    `${oval(0, 0, 17, 5, C.stairLow)}${P("M-2 0L-1.5-62H1.5L2 0Z", C.stairLow)}${P("M-2-78H12C17-78 17-66 12-66H-2Z", C.stairLow)}${move(-4, -72, `${oval(3, 0, 18, 23, C.stairLow)}${oval(0, 0, 18, 23, C.cage)}<g transform="scale(.78 1)"><g data-part="fan">${[0, 120, 240].map((a) => `<g transform="rotate(${a})">${P("M0 0C-14-3-13-19-3-20C5-19 5-8 0 0Z", C.stair)}</g>`).join("")}</g></g>${oval(0, 0, 3.5, 4.3, C.stairLow)}`)}`,
  );
};

const ploysHome = (V, C, [w, h]) => {
  const { at, px, flat, up, lay, disc } = V.cam,
    { xa, xb, xc, step, L } = V,
    back = -V.deep,
    head = 2.4,
    R = 5;
  const ray = (X, Z) => L[0] + ((X - L[0]) * (Z - L[2])) / -L[2],
    beam = (x0, x1, z0, z1) => [
      [ray(x0, z0), z0],
      [ray(x1, z0), z0],
      [ray(x1, z1), z1],
      [ray(x0, z1), z1],
    ];
  // the room: the light of its lamp, the stairs, the fan
  const la = at(...L),
    lk = px(L[0], L[2]) * 0.01;
  let o =
    P(`M0 0H${w}V${h}H0Z`, C.room) +
    P(
      `M${i0(la[0] - 18 * lk)} ${i0(la[1])}H${i0(la[0] + 18 * lk)}L${xy(at(L[0] + 1.5, step, back))}L${xy(at(L[0] - 1.5, step, back))}Z`,
      C.roomHi,
    ) +
    P(lay(rect(-R, R, back, 0), step), C.floor) +
    P(up(-R, R, step, step + 0.07, back), C.cage) +
    disc(L[0], step, L[2] + 0.1, V.pool, C.pool);
  const S = V.stairs;
  if (S) {
    const sz = back + 0.9,
      end = S.x - S.count * S.run,
      steps = [[S.x, step]];
    for (let i = 1; i <= S.count; i++)
      steps.push([S.x - (i - 1) * S.run, step + i * S.rise], [S.x - i * S.run, step + i * S.rise]);
    o +=
      P(shape([...steps, [end, step]].map(([X, Y]) => at(X, Y, sz))), C.stair) +
      line(
        `M${xy(at(S.x + 0.05, step, sz))}L${xy(at(S.x + 0.05, step + 1, sz))} ${xy(at(end, step + 1 + S.count * S.rise, sz))}`,
        C.stairLow,
        n(px(S.x, sz) * 0.045),
      );
  }
  if (V.fan) o += standFan(V, C);
  // a low table that is laid
  const [tx, tz, tr, ty] = V.table,
    leg = (a) => {
      const b2 = a > 0.5 && a < 3 ? 0.74 : 0.88,
        X = tx + tr * b2 * Math.cos(a),
        Z = tz + tr * b2 * Math.sin(a),
        q = at(X, ty, Z),
        g = at(X + 0.03 * Math.cos(a), step, Z + 0.03 * Math.sin(a)),
        k = px(X, Z) * 0.024;
      return `M${n(q[0] - k)} ${n(q[1])}H${n(q[0] + k)}L${n(g[0] + k * 0.7)} ${n(g[1])}H${n(g[0] - k * 0.7)}Z`;
    };
  o +=
    V.seats
      .filter((q) => q[1] < tz)
      .map((q) => cushion(V, q, C))
      .join("") +
    disc(tx, step, tz, tr * 0.96, C.under) +
    P([3.25, -0.1, 0.85, 2.3].map(leg).join(""), C.al) +
    disc(tx, ty - 0.04, tz, tr, C.tableLow) +
    disc(tx, ty, tz, tr, C.table) +
    disc(tx, ty, tz, tr * 0.93, "none", ` stroke="${C.tableHi}"`);
  o += V.food
    .map(([k, X, Z, q]) => {
      const [x, y] = at(X, ty, Z);
      return put(x, y, (px(X, Z) * q) / 10, FOOD[k](C, flat(X, ty, Z), V.lite));
    })
    .join("");
  const pot = V.food.find(([k]) => k === "pot"),
    sp = at(pot[1], ty + pot[3] * 1.15, pot[2]);
  o += part(
    "steam",
    sp[0],
    sp[1],
    px(pot[1], pot[2]) * 0.01 * V.steam,
    line(
      V.lite
        ? "M-5 0C-10-6 0-10-5-16S-2-25-5-29M4-2C-1-8 9-12 4-18S7-27 4-31"
        : "M-7 0C-12-8-4-13-10-20C-15-25-23-23-29-28M2-1C-4-10 7-17-1-26C-8-33-18-30-27-38",
      C.steam,
      2.9,
    ),
  );
  o += V.seats
    .filter((q) => q[1] >= tz)
    .map((q) => cushion(V, q, C))
    .join("");
  o +=
    line(`M${n(la[0])} 0V${i0(la[1] - 20 * lk)}`, C.lamp, n(Math.max(1, lk * 2.5))) +
    part(
      "room-lamp",
      la[0],
      la[1],
      lk * 1.15,
      `${oval(0, 1, 11, 6, C.glow)}${P("M-25 1C-24-14-14-21-3-23V-27H3V-23C14-21 24-14 25 1C12 4-12 4-25 1Z", C.lamp)}${P("M-25 1C-24-14-14-21-3-23C-12-18-17-10-18 2.6Z", C.lampHi)}${oval(0, 1.3, 19, 2.4, C.glow)}`,
    );
  // the front wall left and right of the door. A lamp on it throws its light down
  const T = 0.09,
    W = V.wallLamp,
    wx = i0(at(xa, 0)[0]),
    ground = (X) => at(X, 0)[1];
  o += P(`M0 0H${wx}V${h}H0Z`, C.wall);
  if (W) {
    const [x, y] = at(W[0], W[1]),
      k = px(W[0], 0) * 0.01,
      b3 = (r) =>
        `M${i0(x - 9 * k)} ${i0(y)}H${i0(x + 9 * k)}L${i0(x + r * k)} ${i0(ground(W[0]) + 9)}H${i0(x - r * k)}Z`;
    o +=
      P(b3(W[2]), C.glowA) +
      P(b3(W[2] * 0.6), C.glowB) +
      part(
        "wall-lamp",
        x,
        y,
        k,
        `${P("M-4-26H4V-14H-4Z", C.alLit)}${oval(0, 0, 9, 4, C.glow)}${P("M-15 1C-14-12-8-16 0-16S14-12 15 1Z", C.lamp)}${P("M-15 1C-14-12-8-16 0-16C-6-12-8-6-8 1Z", C.lampHi)}`,
      );
  }
  o +=
    P(up(xa - T, xa, 0, head), C.trim) +
    P(up(xb, 7, 0, head), C.wall) +
    P(up(xb, xb + T, 0, head), C.trim);
  // the glass panel that is pushed aside, its curtain, its handle
  let low = "",
    hi = "";
  const m = V.folds,
    s = (xc - xa) / m;
  for (let i = 0; i < m; i++) {
    const u = xa + s * (i + 0.5);
    low += shape([
      at(u - s * 0.3, head),
      at(u, head),
      at(u + s * 0.2, step),
      at(u - s * 0.3, step),
    ]);
    hi += shape([
      at(u + s * 0.18, head),
      at(u + s * 0.34, head),
      at(u + s * 0.42, step),
      at(u + s * 0.28, step),
    ]);
  }
  const [bx, by] = at(xc, head, -0.05),
    [, bb] = at(xc, step + 0.02, -0.05),
    b = 0.055;
  o +=
    P(up(xa, xc, step, head), C.cur) +
    P(low, C.curLow) +
    P(hi, C.curHi) +
    `<g transform="translate(${n(bx)} ${n(by)})"><g data-part="curtain"><g transform="scale(${n2((V.bunch * px(xc, 0)) / 10)} ${n2((bb - by) / 100)})">${P("M0 0H10C10 25 6 38 5 50C6 66 9 80 8.5 99L0 100Z", C.cur)}${P("M5 0H8C7.5 25 4 38 3.3 50C4 66 6.5 80 6 99.5H3C3.5 80 2 64 2 50C2.5 36 4.5 20 5 0Z", C.curLow)}${P("M0 47.3L5.3 48.5V52.5L0 51.3Z", C.table)}</g></g></g>`;
  o +=
    P(
      up(xa, xa + b, 0, head) +
        up(xb - b, xb, 0, head) +
        up(xc - b * 1.7, xc + b * 0.4, 0, head) +
        up(xa, xc, 0, step + 0.03),
      C.al,
    ) + P(up(xc, xc + b * 0.4, 0, head) + up(xc - b * 1.25, xc - b * 0.55, 0.9, 1.25), C.alLit);
  // the porch and the light that runs out over the track
  const Z1 = 1.6,
    yard = rect(-7, 7, 0, Z1),
    f1 = beam(xa, xb, 0, Z1),
    f2 = beam(xc + 0.03, xb - b, 0, Z1),
    e = 0.001;
  const seen = (A, B) => {
    const p = at(A[0], 0, A[1]),
      q = at(B[0], 0, B[1]);
    return Math.hypot(p[0] - q[0], p[1] - q[1]) < 4 ||
      Math.max(p[0], q[0]) < 0 ||
      Math.min(p[0], q[0]) > w ||
      Math.min(p[1], q[1]) > h
      ? ""
      : `M${xy(p)}L${xy(q)}`;
  };
  const grid = (B, col) => {
    let t = "";
    const g = 0.5;
    for (let X = -4; X <= 5; X += g) {
      const z = cut(rect(X, X + e, 0, Z1), B).map((v) => v[1]);
      if (z.length) t += seen([X, Math.min(...z)], [X, Math.max(...z)]);
    }
    for (let Z = 0.3; Z < Z1; Z += g) {
      const x = cut(rect(-7, 7, Z, Z + e), B).map((v) => v[0]);
      t += seen([Math.min(...x), Z], [Math.max(...x), Z]);
    }
    return line(t, col, 0.6);
  };
  o +=
    P(up(-7, xa, 0, step) + up(xb, 7, 0, step), C.trimLow) +
    P(up(xc, xb - b, 0, step), C.p2line) +
    line(`M${xy(at(xc + 0.03, step))}L${xy(at(xb - b, step))}`, C.track, 1);
  o +=
    P(lay(yard), C.porch) +
    P(lay(f1), C.p1) +
    grid(f1, C.p1line) +
    P(lay(f2), C.p2) +
    grid(f2, C.p2line);
  if (V.plant) {
    const [X, Z, s2] = V.plant,
      [u, v] = at(X, 0, Z);
    o += put(
      u,
      v,
      px(X, Z) * 0.01 * s2,
      oval(-10, 2, 19, 6, C.shade, soft(0.22)) + move(0, -26, rubber(C)) + jar(C),
    );
  }
  return o + V.shoes.map((q) => shoe(V, C, q)).join("") + trainers(V, C, V.trainers);
};
const HOMEVIEW = {
  wide: {
    cam: camera({ x: 1, y: 1.42, z: 2.6, a: 10, f: 212, cx: 160, hy: 14 }),
    xa: -0.42,
    xb: 2.2,
    xc: 0,
    step: 0.05,
    deep: 3.3,
    L: [1.1, 1.5, -1.35],
    folds: 2,
    bunch: 0.2,
    steam: 1.5,
    pool: 1.5,
    stairs: { x: 0.1, count: 3, run: 0.24, rise: 0.2 },
    fan: [2.7, -2.95],
    table: [1.1, -1.35, 0.95, 0.36],
    wallLamp: [-1.03, 1.45, 50],
    plant: [-1.02, 0.2, 1.02],
    food: [
      ["pot", 1.3, -2.02, 0.25],
      ["lid", 0.55, -1.86, 0.125],
      ["rice", 0.88, -1.93, 0.15],
      ["cup", 0.27, -1.56, 0.17],
      ["fish", 1.64, -1.56, 0.255],
      ["place", 0.5, -1.27, 0.15],
      ["miang", 1.08, -1.31, 0.32],
      ["place", 0.72, -0.84, 0.15],
      ["place", 1.45, -0.84, 0.15],
    ],
    seats: [
      [0.03, -1.36, 0.25, "seat3"],
      [0.66, -0.3, 0.25, "seat"],
      [1.55, -0.3, 0.25, "seat2"],
    ],
    shoes: [
      ["dad", -0.42, 0.36, 32, -1, 1.25],
      ["dad", -0.22, 0.48, 12, 1, 1.25],
      ["you", 0.62, 0.27, 0, -1, 1.3],
      ["you", 0.78, 0.27, 2, 1, 1.3],
    ],
    trainers: [
      [1.4, 0, 0.28, 1.1, -4],
      [1.72, 0, 0.27, 1.1, 34],
    ],
  },
  tile: {
    cam: camera({ x: 1, y: 1.42, z: 2.6, a: 10, f: 150, cx: 52, hy: 3 }),
    lite: 1,
    xa: -0.12,
    xb: 2.12,
    xc: 0,
    step: 0.05,
    deep: 3.3,
    L: [1.05, 1.32, -1.3],
    folds: 1,
    bunch: 0.14,
    steam: 1.5,
    pool: 1.5,
    table: [1.08, -1.25, 1.08, 0.36],
    food: [
      ["pot", 1.26, -1.96, 0.28],
      ["lid", 0.42, -1.74, 0.14],
      ["rice", 0.79, -1.84, 0.165],
      ["cup", 0.14, -1.38, 0.19],
      ["fish", 1.66, -1.46, 0.3],
      ["place", 0.48, -1.1, 0.17],
      ["miang", 1.08, -1.14, 0.37],
      ["place", 0.7, -0.62, 0.17],
      ["place", 1.45, -0.62, 0.17],
    ],
    seats: [],
    shoes: [
      ["you", 0.57, 0.24, 0, -1, 1.95],
      ["you", 0.82, 0.24, 2, 1, 1.95],
    ],
    trainers: [
      [1.2, 0, 0.255, 1.48, -4],
      [1.56, 0, 0.25, 1.48, 34],
    ],
  },
};

// ==== 2. birthday: Ploy's birthday at work. Your present is wrapped with great care, and everybody sees what it is
const BIRTHDAY = {
  light: {
    wall: "#b3a3dd",
    frame: "#f1eafa",
    sky: "#ffe7c2",
    far: "#d9a9c6",
    near: "#b58cc4",
    slat: "#d9ccee",
    slatLow: "#c6b6e2",
    table: "#8f7dc4",
    edge: "#6f5fa6",
    sun: "#f3d3b2",
    sun2: "#d8b3c0",
    win: "#ffe7c2",
    b: "#f07a5f",
    s: "#ff9c7c",
    l: "#d65d49",
    d: "#b84c42",
    cream: "#fff1da",
    back: "#ffc9a6",
    tape: "#ffd98c",
    tapeLow: "#dba65c",
    r: "#4fa9ad",
    rl: "#2f8690",
    rh: "#93d3ce",
    cord: "#4d427c",
    cordHi: "#8575b4",
    pin: "#5d5190",
    plastic: "#f4effc",
    plasticLow: "#c9bce4",
    plasticR: "#c9bce4",
    side: "#d65d49",
    sideR: "#b84c42",
    fan: "#7fb3dc",
    fanLow: "#4f79a8",
    shade: "#40265e",
    halo: "#cdbbe2",
    halo2: "#f3dcd2",
  },
  dark: {
    wall: "#3b3073",
    frame: "#6a5b9f",
    sky: "#2f568f",
    far: "#1f3767",
    near: "#182b56",
    slat: "#4b3f84",
    slatLow: "#3a3069",
    table: "#4a3a78",
    edge: "#241c4d",
    sun: "#d99f76",
    sun2: "#875a7c",
    win: "#ffe1a0",
    b: "#e06a54",
    s: "#bd4d45",
    l: "#ee8369",
    d: "#98393f",
    cream: "#ffe8cb",
    back: "#f2b08e",
    tape: "#f5cb7e",
    tapeLow: "#bd8a50",
    r: "#489ca1",
    rl: "#256e7b",
    rh: "#84c4c0",
    cord: "#16113a",
    cordHi: "#574a8c",
    pin: "#4b3f84",
    plastic: "#bcacdc",
    plasticLow: "#8f7fbd",
    plasticR: "#ecdff4",
    side: "#ee8369",
    sideR: "#c9584c",
    fan: "#5b94bf",
    fanLow: "#35608c",
    shade: "#120a2c",
    lamp: "#1e1842",
    lampHi: "#54478a",
    glow: "#63497f",
    glow2: "#85607f",
    bulb: "#fff4cc",
    halo: "#8d6683",
    halo2: "#d9a482",
  },
};
// the fan in its paper, 150 high, its foot on 0 0. One sheet with broad stripes lies over the round guard, its edge is folded over and taped, a bow holds it at the neck
const wrappedFan = (C) => {
  const M = [-5, -98],
    rim = [
      0, 0.36, 0.62, 1.06, 1.3, 1.78, 2.1, 2.56, 2.84, 3.32, 3.6, 4.06, 4.34, 4.82, 5.16, 5.6, 5.9,
    ].map((a) => [M[0] + 43.5 * Math.cos(a), M[1] + 50.5 * Math.sin(a)]);
  const stripes = (a, from, step, wide, clip) => {
    const u = [Math.cos(a) * 90, Math.sin(a) * 90];
    let d = "";
    for (let i = from; i < 60; i += step) {
      const q = (t, e) => [M[0] - (u[1] * t) / 90 + e * u[0], M[1] + (u[0] * t) / 90 + e * u[1]],
        Q = cut([q(i, -1), q(i, 1), q(i + wide, 1), q(i + wide, -1)], clip);
      if (Q.length > 2) d += shape(Q);
    }
    return d;
  };
  const flap = cut(rim, [
    [17, -152],
    [90, -152],
    [90, -40],
    [-25, -44],
  ]);
  const tip = (i, x, y) => shape([rim[i], [x, y], rim[i + 1]]);
  // the paper has torn: through the gap one sees the wires of the guard and a blade
  const tear = [
      [-4, -83],
      [5, -95],
      [28, -93],
      [39, -78],
      [31, -61],
      [10, -57],
    ],
    O = (t, m) => [M[0] + 43 * m * Math.cos(t), M[1] + 50 * m * Math.sin(t)],
    bit = (Q) => {
      const c = cut(Q, tear);
      return c.length > 2 ? fine(c) : "";
    };
  const disc = (m) => bit(Array.from({ length: 16 }, (_, i) => O((i * Math.PI) / 8, m))),
    ray = (a) => bit([O(a - 0.05, 0.3), O(a + 0.05, 0.3), O(a + 0.018, 1.05), O(a - 0.018, 1.05)]),
    arc = (q) =>
      [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5]
        .map((a) => bit([O(a, q), O(a + 0.25, q), O(a + 0.25, q - 0.035), O(a, q - 0.035)]))
        .join("");
  const gap =
    P(shape(tear), C.plasticLow) +
    P(
      bit([
        [-5, -98],
        [22, -97],
        [40, -84],
        [34, -70],
        [14, -79],
      ]) +
        bit([
          [-5, -98],
          [6, -74],
          [17, -56],
          [2, -50],
          [-8, -76],
        ]),
      C.fan,
    ) +
    P(disc(0.33), C.fanLow) +
    P([0.14, 0.4, 0.66, 0.92, 1.18, 1.44].map(ray).join("") + arc(0.8), C.plastic) +
    P("M28-93L39-78L43-92ZM39-78L31-61L45-64ZM31-61L10-57L22-49ZM10-57L-4-83L-5-62Z", C.back);
  const head =
    P("M28-120L42-119L53-110L57-97L53-84L44-77L28-78Z", C.side) +
    P("M42-119L53-110L57-97L53-84L44-77C48-90 48-104 42-119Z", C.sideR) +
    P("M6-147L24-143L38-131L49-115L52-97L48-78L37-61L22-51L4-48Z", C.side) +
    P("M24-143L38-131L49-115L52-97L48-78L37-61L22-51L32-66L40-82L43-98L40-116L33-131Z", C.sideR) +
    P(tip(8, -52, -106) + tip(11, -32, -147) + tip(6, -40, -58), C.s) +
    P(tip(13, 9, -153) + tip(15, 36, -139) + tip(2, 27, -54), C.l) +
    P(shape(rim), C.b) +
    P(stripes(-0.95, -48, 23, 10, rim), C.cream) +
    P("M-46-113L-27-103L-45-86ZM-31-137L-22-119L-14-147ZM-38-66L-24-80L-22-54Z", C.d, soft(0.3)) +
    P("M-46-113L-27-103L-31-137ZM-45-86L-24-80L-38-66Z", "#fff", soft(0.2)) +
    P("M17-152L-25-44L-32-52L9-149Z", C.d, soft(0.45)) +
    P(shape(flap), C.b) +
    P(stripes(0.5, -52, 23, 10, flap), C.cream) +
    P("M36-116L18-104L38-90ZM4-50L4-72L24-62ZM12-146L16-126L26-136Z", C.d, soft(0.3)) +
    P("M26-136L16-126L36-116Z", "#fff", soft(0.2)) +
    P("M14-147L-22-54L-16-50L19-143Z", C.back) +
    P("M-17-106L7-98L4.5-90L-19.5-98Z", C.tape) +
    gap;
  // below the bow the paper opens again, but it is too short: the foot of the fan looks out, with its four buttons
  const foot =
    P("M-31-13H31C36-13 39-1 37 4C25 11-25 11-37 4C-39-1-36-13-31-13Z", C.plastic) +
    P("M14-13H31C36-13 39-1 37 4C31 7.5 23 9 15 9.4C20 2 19-6 14-13Z", C.plasticR) +
    P("M-37 4C-25 11 25 11 37 4C38 9-22 15-36 7Z", C.plasticLow) +
    P("M-20-1.5L-13-.9V4.3L-20 3.6ZM-10-.7L-3-.4V4.8L-10 4.5Z", C.r) +
    P("M0-.4L7-.7V4.5L0 4.8Z", C.b) +
    P("M10-.9L17-1.5V3.6L10 4.3Z", C.r) +
    P(
      "M-7-44H7L11-27L24-20L33-12L27-6L17-8L8-4L-3-7L-13-4L-22-8L-33-7L-31-14L-22-20L-11-27Z",
      C.b,
    ) +
    P("M-7-44H-2L-8-22L-13-4L-22-8L-27-7.5L-13-24ZM3-44H6L10-26L17-8L8-4L4-22Z", C.cream) +
    P("M7-44L11-27L24-20L33-12L27-6L17-8L10-26L6-44Z", C.l) +
    P("M-7-44L-11-27L-22-20L-31-14L-33-7L-27-7.5L-13-24Z", C.s) +
    P("M-5-52H6L8-42H-7Z", C.l);
  const loop = `${P("M0-43C-7-57-24-62-31-54C-35-46-24-38 0-41Z", C.r)}${P("M-6-44C-11-51-21-55-26-51C-27-46-18-43-6-44Z", C.rl)}`;
  const bow = `${P("M-3-42C-7-32-15-25-25-20L-17-18L-16-10C-7-16 1-27 4-40Z", C.rl)}${P("M-2-41C2-30 9-22 18-16L19-24L27-25C17-30 10-36 5-43Z", C.r)}${loop}<g transform="scale(-1 1)">${loop}</g>${P("M-31-54C-24-62-7-57 0-43C-8-51-20-57-31-54Z", C.rh)}${P("M-6-48L5-48.5L6-37L-5-36.5Z", C.r)}${P("M-6-48L5-48.5L5.3-45L-5.7-44.5Z", C.rh)}`;
  return foot + head + bow;
};
// what is left: the last torn scrap of the same paper, and the sticky tape
const leftovers = (V, C) => {
  const { at, px, lay } = V.cam,
    [dx, dz, q] = V.rest,
    g = ([X, Z]) => [dx + X * q, dz + Z * q];
  const scrap = [
      [-0.01, -0.03],
      [0.03, -0.045],
      [0.055, -0.033],
      [0.09, -0.05],
      [0.118, -0.03],
      [0.108, 0.005],
      [0.135, 0.03],
      [0.112, 0.055],
      [0.12, 0.09],
      [0.01, 0.09],
    ],
    on = (Q) => lay(Q.map(g)),
    bar = (x) =>
      on(
        cut(scrap, [
          [x, -0.1],
          [x + 0.022, -0.1],
          [x + 0.04, 0.1],
          [x + 0.018, 0.1],
        ]),
      );
  const [tx, tz, ts] = V.tape,
    [u, v] = at(tx, 0, tz),
    ring = "M-9-9a9 9 0 1 0 18 0a9 9 0 1 0-18 0zM-5-9a5 5 0 1 1 10 0a5 5 0 1 1-10 0z";
  return (
    P(on(scrap.map(([x, z]) => [x + 0.006, z + 0.01])), C.shade, soft(0.24)) +
    P(on(scrap), C.b) +
    P([0.008, 0.058].map(bar).join(""), C.cream) +
    P(
      on([
        [0.118, -0.03],
        [0.108, 0.005],
        [0.072, -0.012],
        [0.09, -0.05],
      ]),
      C.back,
    ) +
    put(
      u,
      v,
      px(tx, tz) * 0.003 * ts,
      `${oval(4, 0, 11, 2.6, C.shade, soft(0.3))}${move(4, 0, `<path d="${ring}" fill="${C.tapeLow}" fill-rule="evenodd"/>`)}<path d="${ring}" fill="${C.tape}" fill-rule="evenodd"/>${P("M0-18H9L16-13L15-10L8-15H0Z", C.tape)}`,
    )
  );
};
const CANDLE = (_C) =>
  `${P("M-7-43L-7-64H-2.5L-2.5-43Z", "#fff6e6")}${P("M-7-46L-2.5-50V-54L-7-50ZM-7-56L-2.5-60V-64L-7-60Z", "#a78fd6")}${line("M-4.7-64V-67", "#5d4560", 1)}<g transform="translate(-4.7 -66)"><g data-part="flame">${P("M0 1C-5-1-5-7 0-15C5-7 5-1 0 1Z", "#ffd176")}${P("M0 0C-2.5-1-2.5-5 0-9C2.5-5 2.5-1 0 0Z", "#fff6d0")}</g></g>`;
const birthday = (V, C, [w, h]) => {
  const { at, px, lay, flat } = V.cam,
    back = -V.deep,
    far = V.far,
    front = V.front,
    W = V.window,
    night = C.shade === "#120a2c",
    lamp = V.lamp,
    blind = night ? 0.4 : 0.66;
  const [wx, wy] = at(W[0], W[3], back),
    [ex, ey] = at(W[1], W[2], back),
    ww = ex - wx,
    wh = ey - wy,
    X = (q2) => i0(wx + ww * q2),
    Y = (q3) => i0(wy + wh * q3),
    box = (a, b, c2, d) => `M${X(a)} ${Y(b)}H${X(c2)}V${Y(d)}H${X(a)}Z`,
    sill = i0(at(0, 0, far)[1]),
    rimY = i0(at(0, 0, front)[1]);
  // the table. In the evening the lamp lights it, by day the sun comes through the blind: one patch with a few broad bars, from the wall to the edge
  let o = P(`M0 0H${w}V${h}H0Z`, C.table);
  const ground = lamp && [(lamp[0] - V.cx) / px(0, V.pool[1]), V.pool[1]];
  if (night) {
    const [u2, v2] = at(V.pool[0], 0, V.pool[1]),
      k2 = px(0, V.pool[1]) * V.pool[2],
      e = flat(0, 0, V.pool[1]);
    o += oval(u2, v2, k2 * 1.6, k2 * 1.6 * e, C.sun2) + oval(u2, v2, k2, k2 * e, C.sun);
  } else {
    const [l, r, lean] = V.sun,
      bar = (t0, t1) =>
        fine(
          [
            [l, t0],
            [r, t0],
            [r, t1],
            [l, t1],
          ].map(([x, t]) => {
            const Z = far + (front - far) * t;
            return at(x + (Z - far) * lean, 0, Z);
          }),
        );
    o += P(bar(0, 1), C.sun2) + P(bar(0.04, 0.2) + bar(0.3, 0.5) + bar(0.63, 0.9), C.sun);
  }
  o += P(`M0 ${rimY}H${w}V${h}H0Z`, C.edge);
  // the wall, the window with its blind, the city
  o +=
    P(`M0 0H${w}V${sill}H0Z`, C.wall) +
    P(
      `M${i0(wx - V.rim)} ${i0(wy - V.rim)}H${i0(ex + V.rim)}V${i0(ey + V.rim)}H${i0(wx - V.rim)}Z`,
      C.frame,
    ) +
    P(box(0, 0, 1, 1), C.sky);
  o +=
    P(box(0.04, 0.52, 0.2, 1) + box(0.3, 0.36, 0.44, 1) + box(0.56, 0.6, 0.8, 1), C.far) +
    P(
      box(0, 0.88, 0.12, 1) +
        box(0.17, 0.62, 0.34, 1) +
        box(0.42, 0.9, 0.6, 1) +
        box(0.68, 0.5, 0.84, 1) +
        box(0.9, 0.7, 1, 1),
      C.near,
    );
  if (night) o += P(V.lit.map(([a, b]) => box(a, b, a + 0.035, b + 0.045)).join(""), C.win);
  let slats = "";
  const m = V.slats;
  for (let i = 1; i < m; i++) {
    const y = (i / m) * blind;
    slats += `M${X(0)} ${Y(y)}H${X(1)}`;
  }
  o +=
    P(box(-0.01, 0, 1.01, blind), C.slat) +
    line(slats, C.slatLow, 0.7) +
    P(box(-0.02, blind, 1.02, blind + 0.05), C.slatLow) +
    P(`M${X(0.485)} ${Y(blind)}H${X(0.515)}V${Y(1)}H${X(0.485)}Z`, C.frame);
  if (night) {
    const [u3, v3, k3] = lamp;
    o +=
      [
        [78, C.glow],
        [48, C.glow2],
      ]
        .map(([q4, c3]) =>
          P(
            `M${n(u3 - 19 * k3)} ${v3}H${n(u3 + 19 * k3)}L${n(u3 + q4 * k3)} ${sill}H${n(u3 - q4 * k3)}Z`,
            c3,
          ),
        )
        .join("") +
      line(`M${u3} 0V${v3}`, C.lamp, 1.5) +
      part(
        "lamp",
        u3,
        v3,
        k3,
        `${oval(0, 1, 11, 6, C.bulb)}${P("M-25 1C-24-14-14-21-3-23V-27H3V-23C14-21 24-14 25 1C12 4-12 4-25 1Z", C.lamp)}${P("M-25 1C-24-14-14-21-3-23C-12-18-17-10-18 2.6Z", C.lampHi)}${oval(0, 1.3, 19, 2.4, C.bulb)}`,
      );
  }
  // every shadow turns away from the light: by day from the window, in the evening from the lamp
  const dark = (x, z, r, l, q5) => {
    let s = [0.5, 1];
    if (night) {
      const a2 = x - ground[0],
        b = z - ground[1] + 0.1,
        t = Math.hypot(a2, b);
      s = [a2 / t, b / t];
    }
    const a = [x + s[0] * l, Math.min(front - q5, z + s[1] * l)],
      e = [-s[1] * q5, s[0] * q5];
    return (
      V.cam.disc(x + s[0] * 0.012, 0, z + s[1] * 0.012, r, C.shade, soft(0.24)) +
      P(
        lay([
          [x - e[0], z - e[1]],
          [x + e[0], z + e[1]],
          [a[0] + e[0], a[1] + e[1]],
          [a[0] - e[0], a[1] - e[1]],
        ]),
        C.shade,
        soft(0.24),
      )
    );
  };
  const [fx, fz, fs] = V.fan,
    c = V.cord.map(([x, z]) => at(x, 0, z)),
    q = c.at(-1);
  o += leftovers(V, C) + dark(fx, fz, 0.11, 0.3, 0.03);
  // the cord comes out of the paper, and its plug lies in the open
  o +=
    line(
      `M${xy(c[0])}C${xy(c[1])} ${xy(c[2])} ${xy(c[3])}S${xy(c[4])} ${xy(c[5])}`,
      C.cord,
      V.wire,
    ) +
    `<g transform="translate(${xy(q)}) scale(${-V.plug} ${V.plug})">${P("M-3-4C4-7 10-8 17-7V7C10 8 4 7-3 4Z", C.cord)}${P("M-3-4C4-7 10-8 17-7V-3C10-4 4-3-3-1Z", C.cordHi)}${P("M17-5H28V-2.5H17ZM17 2H28V4.5H17Z", C.pin)}</g>`;
  o += part("present", ...at(fx, 0, fz), px(fx, fz) * 0.003 * fs, wrappedFan(C));
  const [cx, cz, cs] = V.cup,
    [u, v] = at(cx, 0, cz),
    k = px(cx, cz) * 0.01 * cs;
  o +=
    oval(u - 4.7 * k, v - 73 * k, V.halo * k, V.halo * k, C.halo) +
    oval(u - 4.7 * k, v - 73 * k, V.halo * 0.6 * k, V.halo * 0.6 * k, C.halo2) +
    dark(cx, cz, 0.035, 0.1, 0.025) +
    part("coffee", u, v, k, coffee(C, CANDLE(C)));
  return o;
};
const BIRTHDAYVIEW = {
  wide: {
    cx: 200,
    cam: camera({ x: 0, y: 0.36, z: 1.1, a: 0, f: 365, cx: 200, hy: 23 }),
    deep: 0.75,
    far: -0.55,
    front: 0.127,
    rim: 5,
    window: [-0.95, -0.06, 0.02, 0.6],
    slats: 6,
    lit: [
      [0.2, 0.7],
      [0.27, 0.76],
      [0.06, 0.6],
      [0.38, 0.5],
      [0.35, 0.66],
    ],
    lamp: [248, 18, 0.9],
    halo: 19,
    sun: [-0.72, -0.06, 0.5],
    pool: [0.16, -0.05, 0.42],
    rest: [0.078, -0.05, 1.1],
    tape: [0.252, -0.005, 0.78],
    fan: [-0.07, 0, 0.885],
    cord: [
      [-0.165, -0.02],
      [-0.26, -0.07],
      [-0.33, 0],
      [-0.25, 0.03],
      [-0.18, 0.07],
      [-0.28, 0.07],
    ],
    wire: 2.6,
    plug: 1,
    cup: [0.355, -0.03, 0.36],
  },
  tile: {
    cx: 62,
    cam: camera({ x: 0, y: 0.36, z: 1.1, a: 0, f: 245, cx: 62, hy: 14 }),
    deep: 0.75,
    far: -0.55,
    front: 0.14,
    rim: 4,
    window: [-0.6, 0.04, 0.02, 0.6],
    slats: 5,
    lit: [
      [0.32, 0.56],
      [0.3, 0.74],
    ],
    lamp: [107, 10, 0.6],
    halo: 14,
    sun: [-0.6, 0, 0.5],
    pool: [0.16, -0.05, 0.36],
    rest: [0.1, -0.02, 0.92],
    tape: [0.247, -0.04, 0.8],
    fan: [-0.015, 0, 0.84],
    cord: [
      [-0.1, 0],
      [-0.17, -0.05],
      [-0.23, 0],
      [-0.18, 0.03],
      [-0.1, 0.08],
      [-0.155, 0.08],
    ],
    wire: 2,
    plug: 0.75,
    cup: [0.35, -0.03, 0.38],
  },
};

// ==== 3. friend-arrives: two people have waited a long time at the station. The third drink hangs on the bench, it is for the friend
const STATION = {
  light: {
    sky: "#ffe6ad",
    sky2: "#ffd59a",
    sun: "#fffbe0",
    sunGlow: "#fff0c0",
    hill: "#b9d3a0",
    tree: "#86b98c",
    tree2: "#5f9f86",
    palm: "#77b092",
    grass: "#c3d88f",
    bed: "#cdbd98",
    sleeper: "#9b8a86",
    rail: "#6b6583",
    railHi: "#fff6d6",
    floor: "#f3e2ac",
    mark: "#ffc956",
    side: "#8fae8c",
    cast: "#cfcf97",
    wall: "#d5e3b3",
    roof: "#57a08c",
    roofHi: "#9ccba3",
    post: "#3f8073",
    postHi: "#9cc79a",
    brass: "#dfb04f",
    brassHi: "#ffe9a3",
    brassLow: "#a87a44",
    light: "#fffbe0",
    halo: "#fff0c0",
    train: "#ee8142",
    trainLow: "#c9633c",
    pane: "#40466a",
    stripe: "#b5d9e6",
    slat: "#74bba6",
    back: "#5aa593",
    edge: "#367c7b",
    gap: "#245f66",
    iron: "#2b4f62",
    bag: "#fffdf4",
    bagLow: "#cfddd0",
    band: "#e8b84a",
    tea: "#f0904a",
    teaHi: "#ffb773",
    teaLow: "#d6713d",
    ice: "#ffdcae",
    wet: "#b9d6c6",
    empty: "#f6f8ec",
    emptyLow: "#b5cdc6",
    bagHi: "#ffffff",
    wallUp: "#c8d9a8",
    shade: "#1f4a55",
    b: "#e0523f",
    l: "#f67c62",
    d: "#bd3d3b",
    u: "#85263a",
    lace: "#fbf1d6",
    laceShade: "#d8c195",
    tape: "#f6cda6",
    tapeIn: "#e0a984",
  },
  dark: {
    sky: "#1d4d66",
    sky2: "#3c7f8b",
    sun: "#3c7f8b",
    sunGlow: "#3c7f8b",
    hill: "#1f5563",
    tree: "#1a4a55",
    tree2: "#133c48",
    palm: "#1d4f58",
    grass: "#225a55",
    bed: "#24454f",
    sleeper: "#18353f",
    rail: "#0f2833",
    railHi: "#a6d6cc",
    floor: "#285a61",
    mark: "#c9a96a",
    side: "#173a44",
    cast: "#56806f",
    wall: "#28606a",
    roof: "#173f4a",
    roofHi: "#2b606a",
    post: "#12333e",
    postHi: "#5d9486",
    brass: "#d9ab58",
    brassHi: "#ffe3a0",
    brassLow: "#96703f",
    light: "#fff4cc",
    halo: "#6f9a80",
    cone: "#4b7f78",
    pool: "#9aa87d",
    train: "#d9713b",
    trainLow: "#a9533a",
    pane: "#16283c",
    stripe: "#8fbccb",
    slat: "#5f9f8f",
    back: "#559488",
    edge: "#235a60",
    gap: "#123843",
    iron: "#0e2a38",
    bag: "#eef0dd",
    bagLow: "#a3bdb2",
    band: "#d9ab58",
    tea: "#e58443",
    teaHi: "#ffae6b",
    teaLow: "#c56436",
    ice: "#ffd09c",
    wet: "#8fb5a5",
    empty: "#dfe8d6",
    emptyLow: "#8fada5",
    bagHi: "#f6f8ea",
    shade: "#06161f",
    b: "#d94e3d",
    l: "#f2795f",
    d: "#ab3439",
    u: "#6a2035",
    lace: "#f3e6c4",
    laceShade: "#bda67b",
    tape: "#e3b792",
    tapeIn: "#c18d6d",
  },
};
// iced tea in a clear bag. It hangs by the loop of its rubber band, 0 0 is the knob of the bench: the drink pulls it long, its belly is round and heavy, its two corners are soft
const fullBag = (C) =>
  `${P("M-3.5 23C-5 31-9 33-14 40C-22 52-29 64-29 78C-29 88-26 94-23 98C-14 100-8 102 0 102S14 100 23 98C26 94 29 88 29 78C29 64 22 52 14 40C9 33 5 31 3.5 23Z", C.bag, soft(0.82))}${P("M-18 50C-24 59-27 68-27 78C-27 87-24 92-21.5 96C-14 98.5-7 100 0 100S14 98.5 21.5 96C24 92 27 87 27 78C27 68 24 59 18 50C8 53-8 53-18 50Z", C.tea)}${P("M-18 50C-24 59-27 68-27 78C-27 87-24 92-21.5 96C-17 97.5-13 98.5-9 99C-16 88-17 66-9 51.8C-12 51.5-15 51-18 50Z", C.teaHi)}${P("M18 50C24 59 27 68 27 78C27 87 24 92 21.5 96C17 97.5 12 98.7 7 99.4C17 90 19 66 11 51.6C14 51.2 16 50.7 18 50Z", C.teaLow)}${line("M-2 62L7 20L13 1", "#f29a9f", 3.4)}${P("M-14 46L-5 43.5L-2.5 52.5L-11.5 55ZM3 47L11 44L14 52.5L6 55.5ZM-7 57L1.5 55L3.5 63.5L-5 65.5Z", C.ice)}${line("M-2 25C-4 33-9 38-13 45M0 25V39M2 25C4 33 8 37 11 42", C.bagLow, 1.3)}${P("M-3.5 24C-6 19-10 17-15 12C-10 13-9 9-5 12C-1 9 3 13 6 10C9 13 12 11 16 12C11 17 6 19 3.5 24Z", C.bag, soft(0.92))}${P("M0 24C0 19-2 16-5 12C-1 9 3 13 6 10C5 15 3 19 2 24Z", C.bagLow)}${oval(0, 0, 3.8, 3.8, C.iron)}${line("M-1 24L-4.3 .5A4.3 4.3 0 0 1 4.3 .5L1 24", C.band, 1.3)}${line("M-4 21.5L4 22.5M-4.2 24H4.2M-4 26L4 25", C.band, 1.3)}${P("M-21 66C-24 74-24 82-21 89L-17.5 89C-20 81-20 74-17 66Z", "#fff6e6")}`;
// an empty one: flat, creased and angular, its mouth open and limp, a last thin line of tea along its lowest edge, its rubber band loose beside it. 70 long
const limpBag = (C) =>
  `${P("M-37 3L-12 8L22 5L34-1L30-6L-30-2Z", C.shade, soft(0.28))}${P("M-38 1L-34-9L-35-18L-17-20L-4-17L12-19L29-17L26-11L33-9L29-3L31 1L12 2L-10 5Z", C.empty, soft(0.66))}${P("M-28-18.8L-17-20L-13-8L-25 2.5L-27-9ZM-4-17L12-19L7-9L-3-4ZM12 2L16-9L26-11L29-3L31 1Z", C.bagHi, soft(0.45))}${P("M29-17L26-11L33-9L29-3L31 1L23-2L21-9L23-15Z", C.emptyLow)}${P("M-38 1L-37-1.8L-10 2L11-.6L12 2L-10 5Z", C.tea)}${line("M-38 1L-34-9L-35-18L-17-20L-4-17L12-19L29-17M-31 .5L-28-9L-29-18M-13-8L-10 2M7-9L16-9", C.bagHi, 1.3)}${line("M0-6L26-8L44-21", "#f29a9f", 3)}${oval(20, 9, 6, 2.8, "none", ` stroke="${C.band}" stroke-width="1.6"`)}`;
// Golf's gloves, as in the pictures of his room: one stands, one lies
const gloveUp = (g, lite) =>
  `<path d="M-9-15C-13-17-13-21-15-25S-18-34-19-40S-21-54-23-60S-29-72-30-78S-32-90-31-95S-26-105-22-108S-10-112-4-113S9-113 14-111S26-104 29-98S33-82 33-75S31-60 29-54S24-41 22-36S18-28 16-25S13-17 9-15S-5-13-9-15Z" fill="${g.b}"/><path d="M15-20C17-26 26-45 29-54S33-68 33-75S32-92 29-98S17-109 14-111C15-108 21-99 22-93S23-80 22-74S20-63 18-54S11-27 9-22ZM-10-30C-8-31 0-34 2-38S4-47 2-53S-5-66-11-72S-28-84-31-87L-30-78C-27-70-13-38-10-30Z" fill="${g.d}"/><path d="M-27-90C-26-92-26-99-23-102S-16-107-11-108S3-108 6-108L-7-99C-10-97-24-91-27-90Z" fill="${g.l}"/><path d="M-8-33C-7-34-1-37-2-42S-8-59-13-65S-30-75-33-77L-30-72C-26-68-12-52-8-46S-8-35-8-33Z" fill="${g.u}"/>${lite ? "" : `<path d="M3-91C8-88 14-78 16-67C11-71 4-82 3-91Z" fill="${g.u}"/><g transform="translate(9 -79) rotate(-18)"><rect x="-15" y="-5.5" width="30" height="11" rx="5.5" fill="${g.tape}"/><rect x="-5.5" y="-5.5" width="11" height="11" fill="${g.tapeIn}"/></g>`}<path d="M-13-24C-16-23-22-25-26-28S-35-35-38-39S-44-49-45-54S-47-64-46-68S-42-75-39-76S-31-75-28-73S-21-67-18-63S-10-53-8-49S-4-40-5-36S-9-25-13-24Z" fill="${g.b}"/><path d="M-13-24C-15-25-22-25-26-28S-35-35-38-39S-44-51-45-54L-34-45C-32-43-26-38-22-36S-11-34-9-34Z" fill="${g.d}"/><path d="M-24 0Q0 6 24 0L19-26H-18Z" fill="${g.b}"/><path d="M24 0L19-26Q17-12 9 1Q17 2 24 0Z" fill="${g.d}"/><path d="M-23-8Q0-2 23-8L25 0Q0 7-25 0Z" fill="${g.lace}"/><path d="M-24-3Q0 3 9 1Q10-3 11-6Q18-6 23-8L25 0Q0 7-25 0Z" fill="${g.laceShade}"/><path d="M-14 2L-7 3L-8-25L-12-25Z" fill="${g.u}"/><path d="M-18-9L-4-14L-17-18L-5-23L-15-26M-3-10L-18-14L-4-18L-16-23L-6-26" fill="none" stroke="${g.lace}" stroke-width="1.7"/>`;
const gloveDown = (g) =>
  `<path d="M16-9C18-13 20-13 25-15S38-19 44-22S57-27 62-30S69-39 74-42S85-47 90-46S100-42 104-38S111-27 112-20S114-5 113 2S110 15 106 20S97 28 92 30S82 32 76 32S62 30 56 28S43 23 38 21S29 17 25 15S18 13 16 9S15-5 16-9Z" fill="${g.b}"/><path d="M25 15C27 16 33 19 38 21S50 26 56 28S70 32 76 32S87 32 92 30S103 25 106 20S112 9 113 2S114-13 112-20S105-35 104-38C104-34 104-21 103-14S103 1 101 6S96 16 91 18S80 22 72 21S54 16 46 14S29 9 26 8ZM28 0C31 0 41 2 48 1S62-2 68-5S81-10 84-16S84-34 84-38L72-24C65-20 35-4 28 0Z" fill="${g.d}"/><path d="M78 32Q63 12 73-8" fill="none" stroke="${g.u}" stroke-width="1.7"/><path d="M32-4C35-4 44-3 50-4S62-7 67-10S78-16 80-20S83-28 82-32S77-40 76-42L72-34C72-32 77-25 70-20S38-7 32-4Z" fill="${g.u}"/><path d="M21-12C20-15 24-19 27-22S35-29 40-32S51-37 56-38S67-38 71-37S78-32 78-29S76-22 73-20S66-16 62-14S53-10 48-9S39-4 34-5S22-9 21-12Z" fill="${g.b}"/><path d="M29-21C31-22 37-28 41-30S51-35 56-35S68-35 70-35L56-28C52-27 34-22 29-21Z" fill="${g.l}"/><path d="M0-17L25-15V16L0 17Z" fill="${g.b}"/><path d="M0 17L25 16Q12 14 0 8Z" fill="${g.d}"/><path d="M0-18L8-17A8 17 0 0 1 8 17L0 18Z" fill="${g.lace}"/><path d="M0 18L8 17A8 17 0 0 0 15 6L0 5Z" fill="${g.laceShade}"/><ellipse cx="0" cy="0" rx="8.4" ry="17.6" fill="${g.lace}"/><ellipse cx="-0.4" cy="0" rx="6.6" ry="15.4" fill="${g.u}"/><path d="M4-3Q30-3 60 4Q30 11 4 9Z" fill="${g.u}"/><path d="M19-4L27 10L35-3L43 9L51-1M19 10L27-4L35 10L43-2L51 8" fill="none" stroke="${g.lace}" stroke-width="1.8"/>`;
// the front of a Thai engine, 16 wide
const train = (C) =>
  `${P("M-8 0V-13C-8-16-5-18 0-18S8-16 8-13V0Z", C.train)}${P("M-7.6-14.5C-6-17-3-18 0-18S6-17 7.6-14.5Z", C.trainLow)}${P("M-6.8-13.8H-.6V-8.6H-6.8ZM.6-13.8H6.8V-8.6H.6ZM-7.4 0H7.4V2.2H-7.4Z", C.pane)}${P("M-8-7H8V-5.2H-8Z", C.stripe)}${oval(0, -16.8, 2.3, 1.9, C.light)}`;
const bell = (C) =>
  `${P("M-3 0H3V5H-3Z", C.brassLow)}${P("M-10 9C-9 3 9 3 10 9C11 22 14 27 21 33H-21C-14 27-11 22-10 9Z", C.brass)}${P("M-10 9C-9 5-5 4-2 4C-5 14-6 26-11 33H-21C-14 27-11 22-10 9Z", C.brassHi)}${P("M6 5C9 6 10 7 10 9C11 22 14 27 21 33H12C7 25 7 15 6 5Z", C.brassLow)}${P("M-21 33H21V36.5H-21Z", C.brassLow)}${line("M0 36V54", C.post, 2)}${oval(0, 56, 3, 5, C.brass)}`;
// a sugar palm: stiff fans round one point, with air between them, on a tall thin trunk
const fan = ([a, q]) => {
  const t = (a * Math.PI) / 180,
    e = ([x, y]) =>
      `${n((x * Math.cos(t) - y * Math.sin(t)) * q)} ${n((x * Math.sin(t) + y * Math.cos(t)) * q)}`;
  return `M${[
    [1, 0],
    [6, -2.4],
    [9.5, -2.6],
    [9, -1],
    [10.8, 0],
    [9, 1],
    [9.5, 2.6],
    [6, 2.4],
  ]
    .map(e)
    .join(" ")}Z`;
};
const by2 = (t) => 0.52 + 0.46 * t;
const station = (V, C, [w, h]) => {
  const { at, px, lay, disc } = V.cam,
    night = C.shade === "#06161f",
    FAR = -2000,
    near = -0.7,
    E = V.edge,
    [vx, vy] = V.vp,
    K = V.k;
  const side = (X, y0, y1, z0, z1) =>
    shape([at(X, y0, z0), at(X, y0, z1), at(X, y1, z1), at(X, y1, z0)]);
  // the evening beyond the rails
  let o = P(`M0 0H${w}V${h}H0Z`, C.sky) + P(`M0 ${vy - 16 * K}H${w}V${h}H0Z`, C.sky2);
  if (!night) {
    const [x, y, q] = V.sunAt;
    o += oval(x, y, q * 1.7, q * 1.7, C.sunGlow) + oval(x, y, q, q, C.sun);
  }
  const bush = (x, q) =>
    `M${n(vx + x * K)} ${vy + 1}a${n(q * K)} ${n(q * K * 0.9)} 0 0 1 ${n(2 * q * K)} 0z`;
  o +=
    P(
      `M0 ${n(vy - 7 * K)}Q${n(vx * 0.5)} ${n(vy - 14 * K)} ${vx} ${n(vy - 3 * K)}V${vy + 4}H0Z`,
      C.hill,
    ) +
    P(`M0 ${n(vy - 1 * K)}H${vx}V${vy + 6}H0Z` + V.bushes.map((q) => bush(...q)).join(""), C.tree);
  const palm = (x, top, q) =>
    line(`M${n(vx + x * K)} ${vy + 2}V${n(vy - top * K)}`, C.tree2, n(1.6 * q * K)) +
    move(
      vx + x * K,
      vy - top * K,
      P(
        [
          [-8, 1],
          [-76, 0.95],
          [-142, 1],
          [172, 0.95],
          [28, 0.95],
          [140, 0.85],
          [62, 0.75],
        ]
          .map(fan)
          .join(""),
        C.tree2,
      ) +
        P(
          [
            [-42, 1.05],
            [-110, 1.05],
            [-172, 0.8],
            [104, 0.62],
          ]
            .map(fan)
            .join("") + "M-3 0L0-3L3 0L0 3Z",
          C.palm,
        ),
      ` scale(${n2(q * K)})`,
    );
  o += V.palms.map((q) => palm(...q)).join("");
  // the track, and the train in the middle of it, far away, its light on. It is the last minute
  const bed = -0.75,
    rails = V.rails,
    mid = (rails[0] + rails[1]) / 2;
  o +=
    P(
      lay(
        [
          [-60, FAR],
          [E, FAR],
          [E, near],
          [-60, near],
        ],
        bed,
      ),
      C.grass,
    ) +
    P(
      lay(
        [
          [mid - 1.3, FAR],
          [mid + 1.3, FAR],
          [mid + 1.3, near],
          [mid - 1.3, near],
        ],
        bed,
      ),
      C.bed,
    );
  let ties = "";
  for (let z = near - 0.5, d = 0.64; z > V.ties; z -= d) {
    if (z < -9) d = 1.28;
    const Q = [
      [mid - 0.9, z],
      [mid + 0.9, z],
      [mid + 0.9, z - 0.24],
      [mid - 0.9, z - 0.24],
    ].map(([X, Z]) => at(X, bed, Z));
    if (Q[0][1] < h + 20 && Q[1][0] > 0) ties += (z > -5 ? shape : fine)(Q);
  }
  o +=
    P(ties, C.sleeper) +
    P(rails.map((X) => side(X + 0.05, bed, bed + 0.14, near, FAR)).join(""), C.rail) +
    P(
      rails
        .map((X) =>
          lay(
            [
              [X - 0.05, FAR],
              [X + 0.05, FAR],
              [X + 0.05, near],
              [X - 0.05, near],
            ],
            bed + 0.14,
          ),
        )
        .join(""),
      C.railHi,
    );
  const tr = at(mid, bed + 0.14, V.train),
    tk = px(mid, V.train) * 0.18;
  o +=
    oval(tr[0], tr[1] - 16 * tk, 9 * tk, 9 * tk, C.halo, soft(night ? 0.6 : 0.8)) +
    part("train", ...tr, tk, train(C));
  // the platform, one plain wall, one roof edge
  o +=
    P(
      shape([
        at(V.roofX, V.roof, FAR),
        at(V.wallX, V.roof, FAR),
        at(V.wallX, V.roof, near),
        at(V.roofX, V.roof, near),
      ]),
      C.roof,
    ) +
    P(side(V.wallX, 0, V.roof, near, FAR), C.wall) +
    P(side(V.roofX, V.roof - 0.05, V.roof + 0.2, near, FAR), C.roofHi) +
    P(
      lay([
        [E, FAR],
        [V.wallX, FAR],
        [V.wallX, near],
        [E, near],
      ]),
      C.floor,
    ) +
    P(side(E, bed, 0, near, FAR), C.side) +
    P(
      lay([
        [E + 0.14, FAR],
        [E + 0.26, FAR],
        [E + 0.26, near],
        [E + 0.14, near],
      ]),
      C.mark,
    );
  if (!night) o += P(side(V.wallX, V.shadeY, V.roof, near, FAR), C.wallUp);
  const { x: X0, z: Z0, l: LL, d: D } = V.bench,
    Z1 = Z0 - LL,
    XB = X0 + D,
    bx = (t) => XB + 0.04 + 0.1 * t;
  // one lamp, one cone of light
  if (night) {
    const [u, v] = V.lamp,
      [a, b] = at(X0 + 0.3, 0, Z0 - 0.5),
      r = px(X0, Z0 - 0.5) * 1.15;
    o +=
      P(`M${u - 8} ${v}H${u + 8}L${n(a + r)} ${n(b)}H${n(a - r)}Z`, C.cone) +
      disc(X0 + 0.3, 0, Z0 - 0.5, 1.15, C.pool) +
      put(
        u,
        v,
        K,
        `${P("M-1.5-45H1.5V-12H-1.5Z", C.post)}${P("M-17 0C-16-11-8-14 0-14S16-11 17 0Z", C.post)}${oval(0, 0, 13, 3.5, C.light)}`,
      );
  }
  // the post with the bell, behind the yellow line
  {
    const [X, z, top, s3, arm] = V.post,
      q = 0.07,
      k = px(X, z) * 0.01;
    o +=
      P(
        shape([at(X - q, 0, z), at(X + q, 0, z), at(X + q, V.roof, z), at(X - q, V.roof, z)]),
        C.post,
      ) +
      P(
        shape([
          at(X - q, 0, z),
          at(X - q * 0.2, 0, z),
          at(X - q * 0.2, V.roof, z),
          at(X - q, V.roof, z),
        ]),
        C.postHi,
      );
    const [u, v] = at(X, top, z),
      f = at(X, 0, z);
    o +=
      (night
        ? P(
            lay([
              [X, z - 0.1],
              [X - 0.5, z - 0.3],
              [X - 0.5, z - 0.08],
              [X, z + 0.12],
            ]),
            C.shade,
            soft(0.3),
          )
        : P(
            lay([
              [X, z - 0.1],
              [X + 0.55, z + 0.08],
              [X + 0.55, z + 0.3],
              [X, z + 0.12],
            ]),
            C.cast,
          )) +
      put(
        f[0],
        f[1],
        k,
        P("M-13 3V-6L-9-12H9L13-6V3Z", C.post) + P("M-13 3V-6L-9-12H-2V3Z", C.postHi),
      ) +
      put(u, v, k, line(`M0 0H${arm}M${arm}-1V8M0 20L${arm * 0.55} 0`, C.post, 4)) +
      part("bell", u + arm * k, v + 6 * k, k * s3, bell(C));
  }
  // the bench. Its shadow, its far frame, four straight slats, three in the back
  const iron = (z) => {
    const k = px(X0, z),
      q = (X, Y) => xy(at(X, Y, z));
    return (
      line(
        `M${q(XB - 0.18, 0)}L${q(XB - 0.14, 0.4)}M${q(XB + 0.03, 0.4)}L${q(bx(1.06), by2(1.06))}M${q(X0 + 0.07, 0)}L${q(X0 + 0.1, 0.4)}V${i0(at(X0, 0.68, z)[1])}M${q(X0, 0.4)}L${q(XB + 0.04, 0.4)}`,
        C.iron,
        n(k * 0.035),
      ) + line(`M${q(X0 + 0.07, 0.68)}L${q(bx(0.36), 0.68)}`, C.iron, n(k * 0.055))
    );
  };
  const strip = (Q) => shape(Q.map((q) => at(...q)));
  o +=
    P(
      lay([
        [X0 + 0.34, Z0 - 0.08],
        [XB + 0.36, Z0 - 0.08],
        [XB + 0.36, Z1],
        [X0 + 0.34, Z1],
      ]),
      night ? C.shade : C.cast,
      night ? soft(0.32) : "",
    ) +
    iron(Z1) +
    P(
      lay(
        [
          [X0, Z0],
          [XB, Z0],
          [XB, Z1],
          [X0, Z1],
        ],
        0.42,
      ),
      C.gap,
    ) +
    P(
      [0, 1, 2, 3]
        .map((i) =>
          lay(
            [
              [X0 + (D * i) / 4, Z0],
              [X0 + (D * (i + 0.8)) / 4, Z0],
              [X0 + (D * (i + 0.8)) / 4, Z1],
              [X0 + (D * i) / 4, Z1],
            ],
            0.44,
          ),
        )
        .join(""),
      C.slat,
    ) +
    P(
      side(X0, 0.37, 0.44, Z0, Z1) +
        [0, 1, 2, 3]
          .map((i) =>
            strip([
              [X0 + (D * i) / 4, 0.44, Z0],
              [X0 + (D * (i + 0.8)) / 4, 0.44, Z0],
              [X0 + (D * (i + 0.8)) / 4, 0.39, Z0],
              [X0 + (D * i) / 4, 0.39, Z0],
            ]),
          )
          .join(""),
      C.edge,
    );
  o += P(
    [0, 0.36, 0.72]
      .map((t) =>
        strip([
          [bx(t), by2(t), Z0],
          [bx(t + 0.28), by2(t + 0.28), Z0],
          [bx(t + 0.28), by2(t + 0.28), Z1],
          [bx(t), by2(t), Z1],
        ]),
      )
      .join(""),
    C.back,
  );
  const on = ([X, Z, s4, flip = 1, a = 0], html) => {
    const [u, v] = at(X0 + X, 0.44, Z0 - Z),
      k = px(X0 + X, Z0 - Z) * 0.01 * s4;
    return `<g transform="translate(${n(u)} ${n(v)}) rotate(${a}) scale(${n2(k * flip)} ${n2(k)})">${html}</g>`;
  };
  o +=
    `<g data-part="gloves">${on(V.up, oval(8, 0, 32, 5, C.shade, soft(0.3)) + gloveUp(C, V.lite))}${on(V.down, `${oval(62, 2, 54, 6, C.shade, soft(0.3))}<g transform="translate(0-30)">${gloveDown(C)}</g>`)}</g>` +
    V.limp.map((q) => on(q, limpBag(C))).join("") +
    iron(Z0);
  // the full one, and what drips from it
  const hook = at(bx(1.06), by2(1.06), Z0),
    [pu] = at(bx(1), 0, Z0),
    s = V.bag;
  const drop = (x, y, q) =>
    `M${n(hook[0] + x * s)} ${n(y)}q${n(3 * q)} ${n(5 * q)} 0 ${n(6.5 * q)}q${n(-3 * q)} ${n(-1.5 * q)} 0 ${n(-6.5 * q)}Z`;
  return (
    o +
    put(
      pu,
      V.drip,
      s,
      P("M-27 1C-31-3-20-5-12-4S2-7 12-5S30-4 32 0S22 4 15 4S4 8-6 6S-22 6-27 1Z", C.wet),
    ) +
    part("bag", hook[0], hook[1] - 1, s, fullBag(C)) +
    P(drop(-21, hook[1] + 97 * s, s * 1.4), C.wet)
  );
};
const STATIONVIEW = {
  wide: {
    vp: [82, 33],
    k: 1,
    cam: camera({ x: 0, y: 1.2, z: 0, a: 0, f: 230, cx: 82, hy: 33 }),
    edge: -0.3,
    rails: [-1.15, -2.15],
    wallX: 4,
    roofX: 0.6,
    roof: 2.8,
    shadeY: 1.7,
    sunAt: [22, 20, 12],
    ties: -24,
    train: -42,
    bushes: [
      [-92, 15],
      [-70, 11],
      [-54, 16],
      [-26, 8],
    ],
    palms: [
      [-62, 22, 0.95],
      [-40, 16, 0.66],
    ],
    lamp: [226, 8],
    post: [0.36, -4.2, 1.78, 0.8, 32],
    bench: { x: 1.24, z: -2.09, l: 3.9, d: 0.6 },
    bag: 0.74,
    drip: 161,
    up: [0.14, 3.02, 0.6],
    down: [0.2, 2.25, 0.57],
    limp: [
      [0.29, 0.84, 0.7, -1],
      [0.42, 0.16, 0.56],
    ],
  },
  tile: {
    vp: [28, 21],
    k: 0.7,
    lite: 1,
    cam: camera({ x: 0, y: 1.2, z: 0, a: 0, f: 156, cx: 28, hy: 21 }),
    edge: -0.3,
    rails: [-1.1, -2.1],
    wallX: 3,
    roofX: 0.4,
    roof: 2.8,
    shadeY: 1.7,
    sunAt: [7, 12, 8],
    ties: -7,
    train: -36,
    bushes: [
      [-44, 12],
      [-24, 8],
    ],
    palms: [],
    lamp: [100, 4],
    post: [0.2, -4.2, 1.82, 0.74, 24],
    bench: { x: 0.76, z: -2.09, l: 4, d: 0.62 },
    bag: 0.54,
    drip: 108,
    up: [0.22, 3.05, 0.76],
    down: [0.24, 2.2, 0.7],
    limp: [
      [0.27, 0.86, 0.68, -1],
      [0.4, 0.15, 0.54],
    ],
  },
};

const SIZE = { wide: [342, 168], tile: [164, 112] };
const SCENES = {
  "ploys-home": [ploysHome, HOMEVIEW, HOME],
  birthday: [birthday, BIRTHDAYVIEW, BIRTHDAY],
  "friend-arrives": [station, STATIONVIEW, STATION],
};
const short = (svg) => svg.replace(/ c[xy]="-?0"/g, "").replace(/(["( -])0\./g, "$1.");
const draw = ({ name, format, theme }) => {
  const [scene, view, colours] = SCENES[name],
    [w, h] = SIZE[format];
  return short(`<svg viewBox="0 0 ${w} ${h}">${scene(view[format], colours[theme], [w, h])}</svg>`);
};
export default { names: Object.keys(SCENES), draw };
