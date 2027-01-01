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

// the clear cup of ploy.js, 50 high, its foot on 0 0: Ploy's iced coffee, and the three drinks at the station. d: what is in it, from the bottom to the top, and its surface. s: the straw, light side and body
const cup = (C, d, s) =>
  `${oval(0.5, 0.8, 15, 4.6, C.shade, soft(0.2))}${P("M-18-50L-12 0A12 3.500 0 0 0 12 0L18-50Z", C.cupIn, soft(C.cupO))}${line("M3-50L0-35", s[0], 4.2)}${line("M4-50L1-35", s[1], 2.2)}${P("M-15-37L-11-1.500A11 3.200 0 0 0 11-1.500L15-37Z", d[0])}${P("M-15-37L-12-12.500Q-6.700-6.600 0-9.600T12-12.500L15-37Z", d[1])}${P("M-15-37L-13.300-21.300Q-7.300-21.200 0-18.200T13.300-21.300L15-37Z", d[2])}${oval(0, -37, 15, 4.4, d[3])}${[
    [-8, -37.6, -14],
    [9, -38, 10],
    [0.5, -35.4, -4],
  ]
    .map(
      ([x, y, a]) =>
        `<g transform="translate(${x} ${y}) rotate(${a})">${P("M-4.800-4.200H4.800V4.200H-4.800Z", C.iceLow)}${P("M-4.800-4.200H2.200V1.800H-4.800Z", C.ice)}</g>`,
    )
    .join(
      "",
    )}${P("M-14.800-44.200L-10.400-1.100L-7.700-.2L-10.900-43Z", C.lidHi, soft(0.55))}${line("M17.600-49.800L11.600 0M-17.600-49.800L-11.600 0A12 3.500 0 0 0 11.600 0", C.cupEdge, 0.8)}${oval(0, -48.7, 19.2, 5.6, C.lidLow)}${oval(0, -50, 19.2, 5.6, C.lidHi)}${oval(0, -50, 16.4, 4.8, C.lid)}${oval(3.1, -50.6, 2.7, 1.1, C.lidLow)}${line("M8-75L3.100-50.600", s[0], 4.2)}${line("M9-75L4.100-50.600", s[1], 2.2)}`;

// ==== 2. birthday: Ploy's birthday at work. Your present is a fan. It wears a bow, it is plugged in already, and it blows the whole party to one side
const BIRTHDAY = {
  light: {
    wall: "#b9aae2",
    low: "#a797d6",
    frame: "#f3edfb",
    sky: "#fff0cf",
    far: "#e9c6cf",
    near: "#cba6cd",
    wire: "#a58bc0",
    slat: "#e0d5f2",
    slatLow: "#cbbde6",
    floor: "#8f7dc4",
    sun: "#f8dcb4",
    sun2: "#c9acc4",
    shade: "#40265e",
    b: "#f07a5f",
    bl: "#ff9f82",
    br: "#d65d49",
    bs: "#d65d49",
    u: "#b84c42",
    in: "#ddd0ef",
    back: "#9a88cc",
    mesh: "#fff8ea",
    cream: "#fff1da",
    pipe: "#e9e3f7",
    cord: "#4d427c",
    r: "#4fa9ad",
    rl: "#2f8690",
    rh: "#93d3ce",
    stool: "#4fa9ad",
    stoolLow: "#2f8690",
    stoolHi: "#a5dcd6",
    y: "#ffd45e",
    yl: "#ecb33f",
    yh: "#fff0ba",
    p: "#f9a9b8",
    pl: "#e5849b",
    ph: "#ffdbe2",
    w: "#fff6e6",
    wl: "#e0cce6",
    v: "#8674c2",
    vl: "#7c68ac",
    vh: "#b7a6e4",
    string: "#fff6e6",
    lamp: "#4d427c",
    lampHi: "#7a69ab",
    bulb: "#f4ecd8",
    cupIn: "#ffffff",
    cupO: 0.5,
    cupEdge: "#9a8ccb",
    lidHi: "#ffffff",
    lid: "#e3dcf5",
    lidLow: "#b9aede",
    ice: "#ffffff",
    iceLow: "#d9e1f8",
  },
  dark: {
    wall: "#3b3073",
    low: "#31275f",
    frame: "#6a5b9f",
    sky: "#2f568f",
    far: "#1f3767",
    near: "#182b56",
    wire: "#182b56",
    slat: "#4b3f84",
    slatLow: "#3a3069",
    win: "#ffe1a0",
    floor: "#4a3a78",
    sun: "#dba27a",
    sun2: "#875a7c",
    shade: "#120a2c",
    b: "#e76f57",
    bl: "#c9584c",
    br: "#fb9478",
    bs: "#b34a43",
    u: "#98393f",
    in: "#5d4a8c",
    back: "#4a3a80",
    mesh: "#ffeed2",
    cream: "#ffe8cb",
    pipe: "#cfc3e6",
    cord: "#16113a",
    r: "#489ca1",
    rl: "#256e7b",
    rh: "#84c4c0",
    stool: "#489ca1",
    stoolLow: "#256e7b",
    stoolHi: "#93d0ca",
    y: "#f0d080",
    yl: "#cfa055",
    yh: "#ffeab0",
    p: "#ee9cae",
    pl: "#c06f8c",
    ph: "#ffd0da",
    w: "#fbeedb",
    wl: "#bda5cb",
    v: "#7a68b8",
    vl: "#56469a",
    vh: "#b09ad0",
    string: "#e9dcec",
    lamp: "#1e1842",
    lampHi: "#54478a",
    bulb: "#fff4cc",
    glow: "#63497f",
    glow2: "#85607f",
    cupIn: "#cfc4ff",
    cupO: 0.26,
    cupEdge: "#8d80cc",
    lidHi: "#d6cdf4",
    lid: "#9a8fce",
    lidLow: "#5e529c",
    ice: "#f6f1ff",
    iceLow: "#c9c0ea",
  },
};
// a paper streamer in the wind, knotted to the cage at x y. It folds k times, one side is lit, the other is in the shade. Its end is cut at a slant
const streamer = ([x, y, len, rise, w, tone], C, k = 4) => {
  let lit = "",
    low = `M${x - 3} ${y - 1}H${x + 2}V${y + w + 1}H${x - 3}Z`;
  for (let i = 0; i < k; i++) {
    const a = x + (len * i) / k,
      b = x + (len * (i + 1)) / k,
      c = y + (rise * i) / k,
      e = y + (rise * (i + 1)) / k,
      m = (a + b) / 2,
      h = (c + e) / 2 + (i % 2 ? 1 : -1) * w * (0.5 + 0.45 * i),
      end = i === k - 1,
      d = `M${n(a)} ${n(c)}Q${n(m)} ${n(h)} ${n(b)} ${n(e)}${end ? `L${n(0.04 * a + 0.32 * m + 0.64 * b)} ${n(0.04 * c + 0.32 * h + 0.64 * e + w)}Q${n(0.2 * a + 0.8 * m)} ${n(0.2 * c + 0.8 * h + w)}` : `V${n(e + w)}Q${n(m)} ${n(h + w)}`} ${n(a)} ${n(c + w)}Z`;
    if (i % 2) low += d;
    else lit += d;
  }
  return P(lit, C[tone]) + P(low, C[tone + "l"]);
};
const e2 = (x, rx, ry, c, more) => oval(x, -124, rx, ry, c, more);
const wires = (k, a, b) => {
  let d = "";
  for (let i = 0; i < k; i++) {
    const t = ((i + 0.5) * 2 * Math.PI) / k;
    d += `M${n(Math.cos(t) * a)} ${n(Math.sin(t) * a)}L${n(Math.cos(t) * b)} ${n(Math.sin(t) * b)}`;
  }
  return d;
};
// a fan as in every Thai house, 170 high, its foot on 0 0, turned to the right: a wide flat foot, a pole that grows thin, a thin pipe, a cage of wires, the motor behind it
const standing = (C, lite) => {
  const foot = `${oval(C.glow ? -12 : 12, 3, 42, 8, C.shade, soft(0.24))}${P("M-31-8C-31-13-18-15 0-15S31-13 31-8V-2C31 4 18 6 0 6S-31 4-31-2Z", C.bs)}${P("M-31-8C-31-13-18-15 0-15S31-13 31-8C31-3 18-1 0-1S-31-3-31-8Z", C.b)}${P("M-31-8C-31-13-18-15 0-15C-14-12-20-7-14-1.6C-25-2.500-31-5-31-8Z", C.bl)}`;
  const pole = `${P("M-2.500-90H2.500V-62H-2.500Z", C.pipe)}${P("M-8-8L-5.500-66H5.500L8-8C5-6-5-6-8-8Z", C.b)}${P("M2-66H5.500L8-8C7-7 5-6.600 3-6.500Z", C.br)}${P("M-8-8L-5.500-66H-3L-4.500-6.700C-6-7-7.300-7.400-8-8Z", C.bl)}${P("M-2-42H2V-38H-2ZM-2-34H2V-30H-2ZM-2-26H2V-22H-2Z", C.cream)}`;
  const motor = `${P("M-27-146H-22V-139H-27Z", C.bl)}${P("M-12-140H-28C-41-140-46-133-46-124S-41-108-28-108H-12Z", C.b)}${P("M-12-115H-44C-41-110-36-108-28-108H-12Z", C.u)}${P("M-7-106H5L3-84H-4Z", C.u)}`;
  const behind = `${e2(-7, 31, 40, C.back)}<g transform="translate(-7-124) scale(.77 1)">${line(wires(lite ? 12 : 20, 12, 40), C.b, lite ? 1.6 : 1.1)}</g>${e2(-7, 31, 40, "none", ` stroke="${C.u}" stroke-width="2"`)}`;
  const blades = `<g transform="scale(.82 1)"><g data-part="blades">${[14, 134, 254].map((a) => `<g transform="rotate(${a})">${P("M0 0C-10-7-17-19-13-31C-6-40 12-41 20-33C21-22 10-10 0 0Z", C.b)}${P("M0 0C6-11 9-24 6-38.500C12-39 17-36 20-33C21-22 10-10 0 0Z", C.br)}</g>`).join("")}</g></g>`;
  const front = `<g transform="scale(.82 1)">${line(`${wires(lite ? 16 : 28, 11, 43)}M0-28A28 28 0 1 1-.1-28`, C.mesh, lite ? 1.3 : 0.9)}</g>${oval(0, 0, 8.5, 10.5, C.cream)}${oval(0.8, 0, 5.5, 7, C.b)}`;
  return (
    foot +
    motor +
    behind +
    pole +
    e2(5, 38, 46, C.b) +
    P("M5-170C26-170 43-149 43-124S26-78 5-78C22-82 36-100 36-124S22-166 5-170Z", C.br) +
    P("M5-170C-16-170-33-149-33-124S-16-78 5-78C-14-82-28-100-28-124S-14-166 5-170Z", C.bl) +
    e2(5, 33.5, 41.5, C.in) +
    move(5, -124, blades + front)
  );
};
// a real bow with two open loops, its two long ends already fly
const bow = (C) => {
  const loop = (f) =>
    `<g transform="${f}">${P("M0 2C-10-20-30-30-38-20C-43-9-30 8 0 5Z", C.r)}${P("M-5 1C-13-12-26-20-31-14C-33-7-22 3-5 1Z", C.rl)}${P("M0 2C-10-20-30-30-38-20C-28-25-12-16-5 1Z", C.rh)}</g>`;
  return `${P("M2 2C10 16 24 12 34 24L37 17L46 18C36 4 18 8 6-3Z", C.rl)}${P("M3 1C18 10 34-4 54 6L52-1L60-6C42-14 22-2 6-5Z", C.r)}${loop("rotate(-8)")}${loop("scale(-.92 1) rotate(-2)")}${P("M-6-6C-2-8 3-8 6-6L7 6C3 8-3 8-7 6Z", C.rh)}${P("M2-7.400L6-6L7 6L2.500 7.300Z", C.r)}`;
};
// a balloon, its knot on 0 0
const balloon = (C, t) =>
  `${P("M-3.500 4L0-1L3.500 4Z", C[t + "l"])}${P("M0 0C-9-3-17-13-17-25C-17-36-9-44 0-44S17-36 17-25C17-13 9-3 0 0Z", C[t])}${P("M0 0C9-3 17-13 17-25C17-33 13-39 7.500-42.400C13-29 10-11-1.500-.6Z", C[t + "l"])}${P("M-11-30C-10-35-7-39-3-39.500C-6-36-7.500-33-8-28Z", C[t + "h"])}`;
// her stool: blue-green plastic, as under every table in Thailand. Its seat on 0 0
const stool = (C) =>
  `${oval(8, 67, 36, 6, C.shade, soft(0.24))}${P("M-19 4H19L21 30H-21Z", C.stoolLow)}${P("M-23 2H-10L-16 66H-27ZM10 2H23L27 66H16Z", C.stool)}${P("M-23 2H-17L-22 66H-27Z", C.stoolHi)}${P("M-18 24H18V31H-18.600Z", C.stool)}${P("M-25-3H25V5C14 9-14 9-25 5Z", C.stool)}${oval(0, -3, 25, 6.5, C.stoolHi)}${oval(0, -3, 20, 4.6, C.stool, soft(0.45))}`;
// one tassel of the garland: a knot and strips of thin paper
const tassel = (C, t) =>
  `${P("M-2 2H2L7 20L3.500 18.500L0 20.500L-3.500 18.500L-7 20Z", C[t])}${P("M.5 2H2L7 20L3.500 18.500L2.500 19Z", C[t + "l"])}${P("M-2.600-1H2.600V3.500H-2.600Z", C[t + "l"])}`;
const birthday = (V, C, [w, h]) => {
  const night = C.shade === "#120a2c",
    {
      floor: fy,
      window: [wx, wy, ex, ey],
      fan: [fx, yf, fs],
      stool: [sx, sy, ss],
      lamp,
    } = V,
    ww = ex - wx,
    wh = ey - wy,
    X = (q) => i0(wx + ww * q),
    Y = (q) => i0(wy + wh * q),
    box = (a, b, c, d) => `M${X(a)} ${Y(b)}H${X(c)}V${Y(d)}H${X(a)}Z`,
    blind = 0.34;
  // wall, window, and behind it a street with its wires
  let o =
    P(`M0 0H${w}V${h}H0Z`, C.wall) +
    P(`M${wx - V.rim} 0H${ex + V.rim}V${ey + V.rim}H${wx - V.rim}Z`, C.frame) +
    P(box(0, 0, 1, 1), C.sky) +
    P(box(0, 0.62, 0.2, 1) + box(0.3, 0.42, 0.52, 1) + box(0.8, 0.55, 1, 1), C.far) +
    P(box(0.12, 0.78, 0.36, 1) + box(0.46, 0.66, 0.74, 1), C.near);
  if (night)
    o += P(
      [
        [0.36, 0.5],
        [0.44, 0.58],
        [0.52, 0.74],
        [0.62, 0.82],
        [0.88, 0.64],
      ]
        .map(([a, b]) => box(a, b, a + 0.05, b + 0.06))
        .join(""),
      C.win,
    );
  o +=
    line(
      `M${X(0)} ${Y(0.5)}Q${X(0.4)} ${Y(0.64)} ${X(0.86)} ${Y(0.45)}L${X(1)} ${Y(0.5)}M${X(0)} ${Y(0.57)}Q${X(0.45)} ${Y(0.76)} ${X(0.86)} ${Y(0.5)}L${X(1)} ${Y(0.56)}`,
      C.wire,
      1,
    ) + P(box(0.84, 0.36, 0.88, 1) + box(0.79, 0.45, 0.93, 0.48), C.wire);
  let slats = "";
  for (let i = 1; i < V.slats; i++) {
    const y = (i / V.slats) * blind;
    slats += `M${X(0)} ${Y(y)}H${X(1)}`;
  }
  o +=
    P(box(-0.01, 0, 1.01, blind), C.slat) +
    line(slats, C.slatLow, 0.8) +
    P(box(-0.02, blind, 1.02, blind + 0.05), C.slatLow);
  // the floor. By day the sun of the window lies on it, in the evening the light of the lamp
  o += P(`M0 ${fy}H${w}V${h}H0Z`, C.floor);
  if (night) {
    const [u, v, k, r] = lamp;
    o +=
      [
        [78, C.glow],
        [48, C.glow2],
      ]
        .map(([q, c]) =>
          P(`M${n(u - 19 * k)} ${v}H${n(u + 19 * k)}L${n(u + q * r)} ${fy}H${n(u - q * r)}Z`, c),
        )
        .join("") +
      oval(u, V.pool, 78 * r, h * 0.2, C.sun2) +
      oval(u, V.pool, 52 * r, h * 0.13, C.sun);
  } else {
    const [a, b, c, d] = V.sun,
      bar = (t0, t1) =>
        `M${n(a + (c - a) * t0)} ${n(fy + (h - fy) * t0)}L${n(b + (d - b) * t0)} ${n(fy + (h - fy) * t0)}L${n(b + (d - b) * t1)} ${n(fy + (h - fy) * t1)}L${n(a + (c - a) * t1)} ${n(fy + (h - fy) * t1)}Z`;
    o += P(bar(0, 1), C.sun2) + P(bar(0.05, 0.25) + bar(0.34, 0.58) + bar(0.68, 0.96), C.sun);
  }
  o += P(`M0 ${fy - 5 * V.k}H${w}V${fy}H0Z`, C.low);
  // the garland: on the left it hangs, on the right the wind has it
  o += V.garland
    .map(
      ([d, list]) =>
        line(d, C.string, 0.9) +
        list
          .map(
            ([x, y, a, t]) =>
              `<g transform="translate(${x} ${y}) rotate(${a}) scale(${V.tassel})">${tassel(C, t)}</g>`,
          )
          .join(""),
    )
    .join("");
  if (lamp) {
    const [u, v, k] = lamp;
    o +=
      line(`M${u} 0V${v}`, C.lamp, 1.5) +
      part(
        "lamp",
        u,
        v,
        k,
        `${oval(0, 1, 11, 6, C.bulb)}${P("M-25 1C-24-14-14-21-3-23V-27H3V-23C14-21 24-14 25 1C12 4-12 4-25 1Z", C.lamp)}${P("M-25 1C-24-14-14-21-3-23C-12-18-17-10-18 2.6Z", C.lampHi)}${oval(0, 1.3, 19, 2.4, C.bulb)}`,
      );
  }
  // the fan is plugged in

  o +=
    line(V.cord, C.cord, 1.6 * V.k) +
    P(`M${V.socket[0]} ${V.socket[1]}h${9 * V.k}v${9 * V.k}h${-9 * V.k}z`, C.frame) +
    P(
      `M${V.socket[0] + 2 * V.k} ${V.socket[1] + 2 * V.k}h${5 * V.k}v${5 * V.k}h${-5 * V.k}z`,
      C.cord,
    );
  o +=
    V.balloons
      .map(([x, y]) =>
        line(
          `M${sx + 18 * ss} ${sy + 2}Q${n((sx + 18 * ss) * 0.45 + x * 0.55 + 4)} ${n(sy * 0.8 + y * 0.2)} ${x} ${y}`,
          C.string,
          0.9,
        ),
      )
      .join("") +
    `<g data-part="balloons">${V.balloons.map(([x, y, a, q, t]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${q})">${balloon(C, t)}</g>`).join("")}</g>`;
  o +=
    put(sx, sy, ss, stool(C)) +
    part(
      "coffee",
      sx - 1 * ss,
      sy - 2.5 * ss,
      V.cup,
      cup(C, ["#fff4e2", "#e0a070", "#b86f49", "#cf8a5e"], ["#f5d3bb", "#e8664c"]),
    );
  o += part(
    "present",
    fx,
    yf,
    fs,
    standing(C, V.lite) +
      `<g data-part="streamers">${V.streamers.map((q) => streamer(q, C)).join("")}</g><g transform="translate(0-63) scale(${V.bow})">${bow(C)}</g>`,
  );
  return o;
};
const BIRTHDAYVIEW = {
  wide: {
    k: 1,
    floor: 122,
    window: [16, 0, 96, 78],
    rim: 5,
    slats: 5,
    sun: [36, 126, 66, 232],
    lamp: [232, 13, 0.74, 1.05],
    pool: 146,
    socket: [26, 98],
    cord: "M31 104C34 128 20 142 52 148S104 138 138 152",
    fan: [154, 160, 0.9],
    bow: 1.05,
    stool: [272, 106, 0.9],
    cup: 0.74,
    tassel: 0.8,
    garland: [
      [
        "M0 6Q64 36 140-2",
        [
          [13, 11, 0, "p"],
          [34, 17, 0, "y"],
          [56, 20, 0, "w"],
          [78, 18, 0, "r"],
          [100, 14, 0, "p"],
        ],
      ],
      [
        "M168-4Q250 26 342 0",
        [
          [190, 3.5, -52, "p"],
          [261, 12, -66, "y"],
        ],
      ],
    ],
    streamers: [
      [30, -148, 72, -4, 7, "y"],
      [35, -128, 84, 2, 7, "w"],
      [31, -106, 66, 8, 7, "p"],
    ],
    balloons: [
      [314, 68, 20, 0.86, "v"],
      [326, 92, 36, 0.84, "y"],
      [294, 52, 12, 0.84, "p"],
    ],
  },
  tile: {
    k: 0.7,
    lite: 1,
    floor: 80,
    window: [-20, 0, 24, 44],
    rim: 4,
    slats: 4,
    sun: [2, 44, 12, 104],
    lamp: [103, 7, 0.52, 0.74],
    pool: 97,
    socket: [-20, 70],
    cord: "M0 84C8 96 20 94 40 101",
    fan: [53, 107, 0.605],
    bow: 1.12,
    stool: [124, 76, 0.64],
    cup: 0.55,
    tassel: 0.6,
    garland: [],
    streamers: [
      [29, -146, 74, 2, 9, "y"],
      [34, -124, 64, 4, 9, "w"],
      [29, -102, 54, 8, 9, "p"],
    ],
    balloons: [
      [144, 42, 16, 0.72, "p"],
      [156, 60, 34, 0.68, "y"],
    ],
  },
};

// ==== 3. friend-arrives: you and Golf wait for his friend. The train comes in, the bell is ringing, and three cold drinks stand ready, one for each
const STATION = {
  light: {
    sky: "#ffe6ad",
    sky2: "#ffd59a",
    sun: "#fffbe0",
    sunGlow: "#fff0c0",
    tree: "#86b98c",
    tree2: "#5f9f86",
    palm: "#77b092",
    grass: "#c3d88f",
    bed: "#cdbd98",
    sleeper: "#9b8a86",
    rail: "#6b6583",
    railHi: "#fff6d6",
    floor: "#f3e2ac",
    kerb: "#fff4d8",
    kerb2: "#e58a72",
    side: "#a9a487",
    mark: "#ffc956",
    wall: "#d5e3b3",
    wallLow: "#a9cf9b",
    wallUp: "#c3d8a6",
    roof: "#57a08c",
    beam: "#47907f",
    roofHi: "#a8d3ab",
    post: "#3f8073",
    postHi: "#9cc79a",
    cast: "#d3cf9a",
    brass: "#dfb04f",
    brassHi: "#ffe9a3",
    brassLow: "#a87a44",
    grip: "#8a5a3f",
    light: "#fffbe0",
    halo: "#fff0c0",
    train: "#f07f45",
    trainHi: "#ffa469",
    trainSide: "#cf6540",
    cap: "#9b4a4b",
    amber: "#ffb54a",
    amberSide: "#d98f42",
    pane: "#3d4a70",
    paneHi: "#7f93b8",
    frame: "#7a4650",
    stripe: "#fff6e6",
    stripe2: "#4a8fbe",
    dark: "#4a4258",
    red: "#d65345",
    coach: "#8d6fae",
    coachWin: "#fff0c0",
    yellow: "#ffd45e",
    bench: "#fff3d6",
    benchLow: "#dcc9a0",
    benchDark: "#b79f7c",
    shade: "#1f4a55",
    cupIn: "#ffffff",
    cupO: 0.5,
    cupEdge: "#7fa6a0",
    lidHi: "#ffffff",
    lid: "#e4f0ea",
    lidLow: "#a9c8c0",
    ice: "#ffffff",
    iceLow: "#dcebf2",
    tea: ["#ffb877", "#f0904a", "#f0904a", "#ffc48c"],
    milk: ["#f48aa6", "#f9a9b8", "#fdc6cf", "#fdd6dc"],
    green: ["#fff6e2", "#bcd98c", "#8fbf62", "#a9d07c"],
    flower: "#f08ab8",
    flowerLow: "#d9609a",
    flowerLip: "#b93a6e",
    flowerHi: "#fff6e6",
    ring: "#c9973f",
    straw: ["#ffe08a", "#eda92c"],
  },
  dark: {
    sky: "#1d4d66",
    sky2: "#3c7f8b",
    sun: "#3c7f8b",
    sunGlow: "#3c7f8b",
    tree: "#1a4a55",
    tree2: "#133c48",
    palm: "#1d4f58",
    grass: "#225a55",
    bed: "#35555a",
    sleeper: "#31494b",
    rail: "#0f2833",
    railHi: "#fbe6ae",
    floor: "#2f666b",
    kerb: "#8fb5a5",
    kerb2: "#a8554c",
    side: "#173a44",
    mark: "#c9a96a",
    wall: "#28606a",
    wallLow: "#21525d",
    wallUp: "#235761",
    roof: "#173f4a",
    beam: "#12333e",
    roofHi: "#3b7378",
    post: "#12333e",
    postHi: "#5d9486",
    cast: "#56806f",
    brass: "#d9ab58",
    brassHi: "#ffe3a0",
    brassLow: "#96703f",
    grip: "#7a4f3b",
    light: "#fff8dc",
    halo: "#a9b184",
    cone: "#4b7f78",
    beamed: "#8f8a68",
    train: "#e2743f",
    trainHi: "#f5935c",
    trainSide: "#a84f3a",
    cap: "#6d3340",
    amber: "#e6964a",
    amberSide: "#a86a3a",
    pane: "#1c2c4a",
    paneHi: "#4f6a8c",
    frame: "#4f2c3c",
    stripe: "#ffeed2",
    stripe2: "#3f7fa8",
    dark: "#1f2236",
    red: "#bd453d",
    coach: "#54487f",
    coachWin: "#ffe1a0",
    yellow: "#efd083",
    bench: "#f6e3ba",
    benchLow: "#b9a27a",
    benchDark: "#7d6c58",
    shade: "#06161f",
    cupIn: "#d9f0ea",
    cupO: 0.3,
    cupEdge: "#6fa09c",
    lidHi: "#e9f4ea",
    lid: "#a9c9c0",
    lidLow: "#5f8f8c",
    ice: "#f6f8ea",
    iceLow: "#bcd6d6",
    tea: ["#f7aa68", "#e58443", "#e58443", "#f6b47c"],
    milk: ["#e57d98", "#ee9cae", "#f7bcc6", "#f9cdd4"],
    green: ["#fbeed4", "#adc97f", "#82b05a", "#9cc272"],
    flower: "#f29abb",
    flowerLow: "#cf5f8f",
    flowerLip: "#a83866",
    flowerHi: "#fff6e6",
    ring: "#ffe3a0",
    straw: ["#fff2c4", "#f3cf72"],
  },
};
// the front of a Thai engine in centimetres, 0 0 is the middle between the rails: two large panes, one light on the roof, a blue stripe that dips, yellow and dark ends, a red snow plough that has never seen snow
const engine = (C, lite) =>
  `${P("M-128-66H128L106-12H-106Z", C.red)}${P(`M-90-58H-78V-20H-84ZM-50-58H-38V-20H-46ZM-8-58H8V-20H-8ZM50-58H38V-20H46ZM90-58H78V-20H84Z`, C.dark)}${P("M-138-122H138V-62H-138Z", C.dark)}${P("M-138-122L-112-62H-90L-116-122ZM138-122L112-62H90L116-122Z", C.yellow)}${P("M-20-100H20V-70H-20Z", C.frame)}${P("M-134-118V-268C-134-322-70-356 0-356S134-322 134-268V-118Z", C.train)}${P("M-134-118V-268C-134-300-112-326-80-340C-104-322-116-300-116-268V-118Z", C.trainHi)}${P("M-126-304C-104-340-50-356 0-356S104-340 126-304C60-316-60-316-126-304Z", C.cap)}${P("M-112-296Q0-306 112-296V-214Q0-210-112-214Z", C.frame)}${P("M-103-288Q-55-294-7-295V-220Q-55-220-103-222ZM103-288Q55-294 7-295V-220Q55-220 103-222Z", C.pane)}${P("M-103-288Q-85-291-70-292L-90-221.600L-103-222ZM26-294.500Q40-294 56-293L36-220.400H7V-240Z", C.paneHi)}${P("M-134-196L-24-172H24L134-196V-118H-134Z", C.amber)}${P("M-134-208L-24-184H24L134-208V-180L24-156H-24L-134-180Z", C.stripe)}${P("M-134-200L-24-176H24L134-200V-187L24-163H-24L-134-187Z", C.stripe2)}${lite ? "" : P("M-100-208H-60V-203H-100ZM60-208H100V-203H60Z", C.frame)}${[-96, 96].map((x) => oval(x, -144, 15, 15, C.frame) + oval(x, -144, 11, 11, C.light)).join("")}${P("M-30-352H30V-306H-30Z", C.frame)}${oval(0, -329, 21, 20, C.light)}`;
const bell = (C) =>
  `${P("M-3 0H3V5H-3Z", C.brassLow)}${P("M-10 9C-9 3 9 3 10 9C11 22 14 27 21 33H-21C-14 27-11 22-10 9Z", C.brass)}${P("M-10 9C-9 5-5 4-2 4C-5 14-6 26-11 33H-21C-14 27-11 22-10 9Z", C.brassHi)}${P("M6 5C9 6 10 7 10 9C11 22 14 27 21 33H12C7 25 7 15 6 5Z", C.brassLow)}${P("M-21 33H21V36.500H-21Z", C.brassLow)}`;
// the orchid on the friend's cup, as on a welcome drink in a hotel
const orchid = (C) =>
  `${P(
    [-90, 42, 138]
      .map((a) => {
        const t = (a * Math.PI) / 180,
          e = (x, y) =>
            `${n(x * Math.cos(t) - y * Math.sin(t))} ${n(x * Math.sin(t) + y * Math.cos(t))}`;
        return `M0 0C${e(3, -4.6)} ${e(9, -4.4)} ${e(12.5, 0)}C${e(9, 4.4)} ${e(3, 4.6)} 0 0Z`;
      })
      .join(""),
    C.flowerLow,
  )}${P("M0 0C1-8 9-12 13-7C15-2 9 3 0 0ZM0 0C-1-8-9-12-13-7C-15-2-9 3 0 0Z", C.flower)}${P("M-3 0C-5 4-3 8 0 9C3 8 5 4 3 0Z", C.flowerLip)}${oval(0, -0.3, 2.6, 2.2, C.flowerHi)}`;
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
const station = (V, C, [w, h]) => {
  const { at, px, lay } = V.cam,
    night = C.shade === "#06161f",
    FAR = -2000,
    near = -1.2,
    [vx, vy] = V.vp,
    K = V.k,
    M = V.mid,
    bed = -0.55,
    rail = bed + 0.15,
    zf = V.front,
    side = (X, y0, y1, z0, z1) =>
      shape([at(X, y0, z0), at(X, y0, z1), at(X, y1, z1), at(X, y1, z0)]);
  let o = P(`M0 0H${w}V${h}H0Z`, C.sky) + P(`M0 ${n(vy - 18 * K)}H${w}V${h}H0Z`, C.sky2);
  if (!night) {
    const [x, y, q] = V.sunAt;
    o += oval(x, y, q * 1.6, q * 1.6, C.sunGlow) + oval(x, y, q, q, C.sun);
  }
  const bush = (x, q) =>
    `M${n(vx + x * K)} ${vy + 1}a${n(q * K)} ${n(q * K * 0.9)} 0 0 1 ${n(2 * q * K)} 0z`;
  o +=
    P(V.bushes.map((q) => bush(...q)).join(""), C.tree) +
    P(V.bushes2.map((q) => bush(...q)).join(""), C.tree2);
  o += V.palms
    .map(
      ([x, top, q]) =>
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
        ),
    )
    .join("");
  // the track
  o +=
    P(
      lay(
        [
          [-60, FAR],
          [0, FAR],
          [0, near],
          [-60, near],
        ],
        bed,
      ),
      C.grass,
    ) +
    P(
      lay(
        [
          [M - 1.5, FAR],
          [0, FAR],
          [0, near],
          [M - 1.5, near],
        ],
        bed,
      ),
      C.bed,
    );
  if (night)
    o += P(
      lay(
        [
          [M - 0.5, zf + 0.4],
          [M + 0.5, zf + 0.4],
          [M + 1.25, near],
          [M - 1.8, near],
        ],
        bed,
      ),
      C.beamed,
    );
  let ties = "";
  for (let z = zf + 0.6; z < near; z += 0.7)
    ties += lay(
      [
        [M - 1, z],
        [M + 1, z],
        [M + 1, z + 0.28],
        [M - 1, z + 0.28],
      ],
      bed + 0.01,
    );
  o +=
    P(ties, C.sleeper) +
    P([M - 0.55, M + 0.5].map((X) => side(X + 0.05, bed, rail, near, zf - 1)).join(""), C.rail) +
    P(
      [M - 0.55, M + 0.5]
        .map((X) =>
          lay(
            [
              [X - 0.05, zf - 1],
              [X + 0.05, zf - 1],
              [X + 0.05, near],
              [X - 0.05, near],
            ],
            rail,
          ),
        )
        .join(""),
      C.railHi,
    );
  // the train, close by now: its long side, then its front
  const S = M + 1.34,
    E1 = zf - 11,
    E2 = zf - 11.8,
    flank = (y0, y1, z0, z1) =>
      fine(
        [
          [y0, z0],
          [y0, z1],
          [y1, z1],
          [y1, z0],
        ].map(([y, z]) => at(S, rail + y, z)),
      ),
    s = (y0, y1, z0, z1, c) => P(flank(y0, y1, z0, z1), c),
    win = (z0, z1, y0, y1, k2, q) =>
      Array.from({ length: k2 }, (_, i) =>
        flank(y0, y1, z0 + ((z1 - z0) * i) / k2, z0 + ((z1 - z0) * (i + q)) / k2),
      ).join("");
  let t =
    s(0.6, 2.9, zf, -90, C.dark) +
    s(1.1, 3.2, E2, -90, C.coach) +
    P(win(E2 - 0.8, E2 - 24, 1.9, 2.75, 5, 0.66), C.coachWin) +
    s(1.1, 3, zf, E1, C.trainSide) +
    s(1.1, 1.9, zf, E1, C.amberSide) +
    s(1.8, 2.08, zf, E1, C.stripe) +
    s(1.87, 2.01, zf, E1, C.stripe2) +
    P(win(zf - 0.5, zf - 1.6, 2.2, 2.85, 1, 1) + win(zf - 3.2, E1, 2.2, 2.85, 4, 0.75), C.pane);
  const g = at(M, rail, zf),
    k = px(M, zf) * 0.01,
    hx = g[0],
    hv = g[1] - 329 * k;
  o += `<g data-part="train">${t}${put(g[0], g[1], 1, `<g transform="scale(${+k.toFixed(3)})">${engine(C, V.lite)}</g>`)}</g>`;
  // the platform: its edge, its roof, its wall
  o +=
    P(side(0, bed, 0, near, FAR), C.side) +
    P(
      lay([
        [0, FAR],
        [60, FAR],
        [60, near],
        [0, near],
      ]),
      C.floor,
    );
  let red = "";
  for (let z = -2, q = 0; z > -40; z -= 0.9 + q * 0.1, q++)
    if (q % 2)
      red += lay([
        [0, z],
        [0.3, z],
        [0.3, z - 0.9 - q * 0.1],
        [0, z - 0.9 - q * 0.1],
      ]);
  o +=
    P(
      lay([
        [0, FAR],
        [0.3, FAR],
        [0.3, near],
        [0, near],
      ]),
      C.kerb,
    ) +
    P(red, C.kerb2) +
    P(
      lay([
        [0.62, FAR],
        [0.8, FAR],
        [0.8, near],
        [0.62, near],
      ]),
      C.mark,
    );
  const { wallX: WX, roofX: RX, roof: RY } = V;
  o +=
    P(side(WX, 0, RY, near, FAR), C.wall) +
    P(side(WX, 0, 0.9, near, FAR), C.wallLow) +
    P(side(WX, RY - 1, RY, near, FAR), C.wallUp) +
    P(shape([at(RX, RY, FAR), at(WX, RY, FAR), at(WX, RY, near), at(RX, RY, near)]), C.roof) +
    P(
      V.beams
        .map((z) =>
          shape([at(RX, RY, z), at(WX, RY, z), at(WX, RY, z - 0.35), at(RX, RY, z - 0.35)]),
        )
        .join(""),
      C.beam,
    ) +
    P(side(RX, RY - 0.05, RY + 0.3, near, FAR), C.roofHi);
  // posts along the platform, the near one carries the bell
  o += V.posts
    .map((z) => {
      const q = 0.09,
        X = V.postX;
      return (
        P(shape([at(X - q, 0, z), at(X + q, 0, z), at(X + q, RY, z), at(X - q, RY, z)]), C.post) +
        P(shape([at(X - q, 0, z), at(X, 0, z), at(X, RY, z), at(X - q, RY, z)]), C.postHi) +
        (z > -8
          ? P(
              shape([
                at(X - q * 1.8, 0, z),
                at(X + q * 1.8, 0, z),
                at(X + q * 1.5, 0.5, z),
                at(X - q * 1.5, 0.5, z),
              ]),
              C.post,
            )
          : "")
      );
    })
    .join("");
  // the light of the engine
  o +=
    oval(hx, hv, V.glow, V.glow, C.halo, soft(0.55)) +
    oval(hx, hv, V.glow * 0.6, V.glow * 0.6, C.light, soft(0.6)) +
    oval(hx, hv, 21 * k, 20 * k, C.light);
  if (night) {
    const [u, v, q] = V.lamp;
    o += P(
      `M${n(u - 14 * q)} ${v}H${n(u + 14 * q)}L${n(u + V.cone)} ${h}H${n(u - V.cone)}Z`,
      C.cone,
      soft(0.7),
    );
  }
  {
    const [u, v, q] = V.lamp;
    o += put(
      u,
      v,
      q,
      `${P("M-1.500-45H1.500V-12H-1.500Z", C.post)}${P("M-17 0C-16-11-8-14 0-14S16-11 17 0Z", C.post)}${oval(0, 0, 13, 3.5, C.light)}`,
    );
  }
  {
    const [u, v, q, a, z] = V.bell,
      X = z && at(V.postX, 0, z)[0];
    o +=
      (z
        ? line(`M${n(X)} ${v}H${n(u + 5 * q)}`, C.post, 4 * q) +
          line(`M${n(X)} ${n(v + 16 * q)}L${n(u + (X - u) * 0.35)} ${v}`, C.post, 2.5 * q)
        : line(`M${u} 0V${v + 2}`, C.brassLow, 3 * q)) +
      `<g transform="translate(${u} ${v}) scale(${q})"><g data-part="bell"><g transform="rotate(${a})">${oval(-a * 0.3, 39, 4.5, 5, C.brassLow)}${line(`M${n(-a * 0.3)} 42Q${n(-a * 0.35)} 50 ${n(-a * 0.6)} 57`, C.grip, 1.5)}${bell(C)}</g></g>${line("M-32 20Q-34 30-29 39M-39 18Q-42 31-35 43M31 14Q37 22 36 32M38 10Q46 21 44 34", C.ring, 1.8)}</g>`;
  }
  // the bench with the drinks
  const [bx, by, bd, bt] = V.bench,
    e = bd * 0.9;
  o +=
    P(
      `M${n(bx + 16 * K)} ${n(by + bt + 6 * K)}H${w}V${h}H${n(bx + 6 * K)}Z`,
      night ? C.shade : C.cast,
      night ? soft(0.3) : "",
    ) +
    P(`M${bx + e} ${by - bd}H${w + 9}V${by}H${bx}Z`, C.bench) +
    line(
      [0.33, 0.66].map((q) => `M${n(bx + e * (1 - q))} ${n(by - bd * (1 - q))}H${w}`).join(""),
      C.benchLow,
      1.2 * K,
    ) +
    P(`M${bx} ${by}H${w}V${by + bt}H${bx}Z`, C.benchLow) +
    P(
      `M${n(bx + 8 * K)} ${by + bt}H${n(bx + 18 * K)}L${n(bx + 15 * K)} ${h}H${n(bx + 5 * K)}Z`,
      C.benchDark,
    );
  return (
    o +
    `<g data-part="drinks">${V.cups.map(([x, y, q, d, st]) => put(x, y, q, cup(C, C[d], st ?? C.straw))).join("")}</g>` +
    put(...V.orchid, orchid(C))
  );
};
const STRAW = { you: ["#cdc6ee", "#8d84c4"], golf: ["#c4e08a", "#7fb04a"] };
const STATIONVIEW = {
  wide: {
    vp: [180, 58],
    k: 1,
    cam: camera({ x: 1.9, y: 1.45, z: 0, a: 0, f: 230, cx: 180, hy: 58 }),
    mid: -1.55,
    front: -8,
    sunAt: [22, 26, 13],
    glow: 14,
    wallX: 5,
    roofX: 0.75,
    roof: 3.6,
    beams: [-4, -6, -9, -14],
    postX: 2.62,
    posts: [-20, -11, -6],
    bushes: [
      [-180, 20],
      [-120, 26],
      [-60, 18],
      [-20, 12],
    ],
    bushes2: [
      [-196, 13],
      [-150, 14],
      [-36, 9],
    ],
    palms: [[-160, 32, 1.1]],
    lamp: [272, 9, 0.9],
    cone: 76,
    bell: [243, 11, 0.7, -18, -6],
    bench: [198, 147, 17, 7],
    cups: [
      [234, 140, 0.88, "tea"],
      [275, 140, 0.88, "milk", STRAW.you],
      [314, 140, 0.88, "green", STRAW.golf],
    ],
    orchid: [222, 95, 0.95],
  },
  tile: {
    vp: [86, 38],
    k: 0.7,
    lite: 1,
    cam: camera({ x: 1.6, y: 1.45, z: 0, a: 0, f: 150, cx: 86, hy: 38 }),
    mid: -1.55,
    front: -8,
    sunAt: [5, 12, 8],
    glow: 9.5,
    wallX: 5,
    roofX: 0.75,
    roof: 3.6,
    beams: [-4, -7, -12],
    postX: 3.7,
    posts: [-26, -10],
    bushes: [
      [-120, 20],
      [-60, 18],
      [-20, 12],
    ],
    bushes2: [[-36, 9]],
    palms: [],
    lamp: [132, 4, 0.6],
    cone: 46,
    bell: [109, 6, 0.5, -18, 0],
    bench: [76, 101, 12, 5],
    cups: [
      [97, 97, 0.63, "tea"],
      [123, 97, 0.61, "milk", STRAW.you],
      [148, 97, 0.61, "green", STRAW.golf],
    ],
    orchid: [89, 65, 0.8],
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
