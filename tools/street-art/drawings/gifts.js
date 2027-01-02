// What the whole street brings her after one line of hers: fans, school books, pots of rice, ice and two plates. 1 unit = 1 cm, and 0 0 is where a thing stands.
// The lamp is on the left, so the shadow falls to the right. Golf's own things have a plaster, as his boxing gloves do.

const COLOURS = {
  light: {
    shade: "#123a52",
    plaster: "#f7c9a0",
    plaster1: "#e2a87c",
    paper: "#fff6df",
    paper1: "#e6d5b2",
    sun: "#ffd24a",
    rice: "#ffffff",
    rice1: "#e1e8f0",
    steam: "#ffffff",
    metal: "#8ba0b2",
    ice: "#ffffff",
    ice1: "#d8eef5",
    ice2: "#a9d3e2",
    wood: "#c98a5e",
    wood1: "#a5694a",
    wood2: "#dfa777",
    dish: "#ffffff",
    dish1: "#dbe6ee",
    fried: "#edba62",
    fried1: "#d0954a",
    green: "#6cb356",
    yolk: "#ffbf3a",
    hue: {
      purple: ["#a791e4", "#8468c0", "#c9baf2", "#efe9fc"],
      coral: ["#f5876f", "#cf5740", "#ffb7a4", "#fdeae4"],
      teal: ["#56bcb0", "#2f8a86", "#9bdcd2", "#e2f6f1"],
      yellow: ["#f9cf5c", "#d79b34", "#ffe59c", "#fff6dc"],
      tin: ["#b9c8d3", "#8499a8", "#dbe5eb", "#eef3f6"],
      blue: ["#5a9fd6", "#3573ab", "#9cc9ea", "#e3f0f9"],
    },
  },
  dark: {
    shade: "#03121d",
    plaster: "#f2c096",
    plaster1: "#c9906a",
    paper: "#fbeecf",
    paper1: "#cdb894",
    sun: "#f5d36a",
    rice: "#fff8ea",
    rice1: "#cfd3dc",
    steam: "#d5e2e4",
    metal: "#8fa6b8",
    ice: "#eef8fb",
    ice1: "#bfe0ea",
    ice2: "#86b6c8",
    wood: "#b0764f",
    wood1: "#80503d",
    wood2: "#cf9a6c",
    dish: "#fdf6e6",
    dish1: "#c9cbd6",
    fried: "#dda95a",
    fried1: "#b67f44",
    green: "#5f9f4e",
    yolk: "#fbd95c",
    hue: {
      purple: ["#927bd6", "#6450a6", "#bfaef0", "#dcd3f5"],
      coral: ["#ec765c", "#b34a3a", "#ffae98", "#f6d5cb"],
      teal: ["#45a99e", "#236f70", "#8fd6cb", "#cfe9e4"],
      yellow: ["#f2cf5e", "#c0924a", "#fbe59a", "#f6ecce"],
      tin: ["#a3b5c3", "#6c8294", "#cbd8e1", "#dfe7ec"],
      blue: ["#4c8fc9", "#2c6299", "#8dbfe6", "#cfe2f0"],
    },
  },
};

const P = (d, fill, more = "") => `<path d="${d}" fill="${fill}"${more}/>`;
const L = (d, stroke, w, more = "") =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}"${more}/>`;
const O = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const E = (x, y, rx, ry, fill) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const at = (x, y, html, more = "") => `<g transform="translate(${x} ${y})${more}">${html}</g>`;
const part = (name, html) => `<g data-part="${name}">${html}</g>`;
const cast = (d, C) => P(d, C.shade, ' opacity=".22"');
const plaster = (C, x, y, turn) =>
  at(
    x,
    y,
    P(
      "M-5.500 -2.300H5.500Q7.500 -2.300 7.500 0T5.500 2.300H-5.500Q-7.500 2.300 -7.500 0T-5.500 -2.300Z",
      C.plaster,
    ) + P("M-2.300 -2.300H2.300V2.300H-2.300Z", C.plaster1),
    ` rotate(${turn})`,
  );

// a fan that stands on the floor, as in every room without air-conditioning
const BLADE = "M0 -3C-3 -9 -12 -12 -11 -19C-10 -24.500 0 -25 5 -20C9 -15.500 6 -8 3 -2Z";
const turns = (n, html) =>
  Array.from({ length: n }, (_, i) => `<g transform="rotate(${(360 / n) * i})">${html}</g>`).join(
    "",
  );
export const fan = (theme, hue, isGolfs) => {
  const C = COLOURS[theme],
    [a, b, l, pale] = C.hue[hue];
  return (
    cast("M-14 2L-4 -8H34Q44 -4 34 1Q20 5 0 4Z", C) +
    P("M-20 -1Q-20 -8 -9 -9H9Q20 -8 20 -1Q20 3 0 3T-20 -1Z", b) +
    P("M-20 -2Q-20 -8 -9 -9H9Q20 -8 20 -2Q14 1 0 1T-20 -2Z", a) +
    P("M-2.800 -8V-50H2.800V-8Z", b) +
    P("M-2.800 -8V-50H-.600V-8Z", l) +
    P("M-5.500 -36H5.500V-19H-5.500Z", a) +
    P(
      "M-3.500 -33H3.500V-31H-3.500ZM-3.500 -29H3.500V-27H-3.500ZM-3.500 -25H3.500V-23H-3.500Z",
      pale,
    ) +
    at(
      0,
      -74,
      O(0, 0, 28, b) +
        O(0, 0, 25.5, pale) +
        part(
          "blades",
          turns(
            3,
            P(BLADE, a) + P("M-8.500 -19C-7.500 -22.500 -1 -23 3 -20C-2 -20 -5 -17 -6 -13Z", l),
          ),
        ) +
        L(
          "M0 -25.500V25.500M-22 -12.750L22 12.750M-22 12.750L22 -12.750M-12.750 -22L12.750 22M12.750 -22L-12.750 22M-25.500 0H25.500",
          b,
          0.9,
        ) +
        `<circle r="15" fill="none" stroke="${b}" stroke-width=".9"/>` +
        O(0, 0, 6, b) +
        O(-0.8, -0.8, 4, l),
    ) +
    (isGolfs ? plaster(C, 8, -4, 8) : "")
  );
};

// a school book of the first class. It leans at the door
const book = (theme, hue, isGolfs) => {
  const C = COLOURS[theme],
    [a, b, l] = C.hue[hue];
  return (
    cast("M-17 1L-12 -6H35L31 2Z", C) +
    part(
      "book",
      P("M-22 0L-24 -57L16 -60L21 0Z", b) +
        P("M20 -1L15 -59L19.500 -57.500L25 -1.500Z", C.paper) +
        P(
          "M21.700 -1.200L16.700 -58.500L17.700 -58.200L22.700 -1.300ZM23.600 -1.400L18.300 -58L19 -57.700L24.400 -1.500Z",
          C.paper1,
        ) +
        P("M-18.500 -.500L-21 -57.200L16 -60L21 0Z", a) +
        P("M-14 -43L-14.700 -52L10.300 -54L11.300 -45Z", C.paper) +
        L("M-11.300 -49L6.500 -50.400M-11 -45.800L1 -46.700", b, 1.3) +
        P("M-12.800 -14A14.500 14.500 0 0 1 16 -15.300Z", C.sun) +
        L("M1 -33V-37.500M-9 -29.500L-12 -33M11.500 -30.500L14 -34.200", C.sun, 2) +
        P("M-18.900 -13.500Q-10 -17.500 -1 -13.500T19.600 -15.500L21 0L-18.500 -.500Z", l) +
        P("M-18.700 -7Q-9 -11 0 -7T20.200 -8.500L21 0L-18.500 -.500Z", b) +
        P("M9 -59.500L9.800 -68L13 -66.500L15.800 -68.500L15 -59.900Z", C.hue.coral[0]) +
        (isGolfs ? plaster(C, -8.5, -6, -16) : ""),
    )
  );
};

// a pot, full of rice and still warm: its lid does not close any more
const pot = (theme, hue, isGolfs) => {
  const C = COLOURS[theme],
    [a, b, l] = C.hue[hue];
  return (
    cast("M-22 2L-12 -8H42L46 -4L30 3Z", C) +
    L(
      "M-26 -26H-33Q-35 -26 -35 -24V-20Q-35 -18 -33 -18H-26M26 -26H33Q35 -26 35 -24V-20Q35 -18 33 -18H26",
      b,
      3.2,
    ) +
    P("M-27 -33H27V-7Q27 1 18 1H-18Q-27 1 -27 -7Z", a) +
    P("M15 -33H27V-7Q27 1 18 1H8Q15 -8 15 -33Z", b) +
    P("M-21.500 -28H-17V-9Q-17 -5 -19 -5T-21.500 -9Z", l) +
    E(0, -33, 27, 6, b) +
    P(
      "M-25 -33C-22 -41 -10 -44 -1 -43C10 -43 22 -40 25 -33Q14 -28.500 0 -28.500T-25 -33Z",
      C.rice,
    ) +
    P("M25 -33Q14 -28.500 0 -28.500T-25 -33Q-20 -35.500 -12 -33.500T6 -34T25 -33Z", C.rice1) +
    at(
      4,
      -39,
      part(
        "lid",
        P("M-28 0Q-26 -12 0 -13Q26 -12 28 0Q0 5 -28 0Z", l) +
          P("M8 -12.700Q26 -11 28 0Q20 1.500 12 2Q16 -6 8 -12.700Z", a) +
          P("M-29 -.500Q0 5 29 -.500V2Q0 7.500 -29 2Z", b) +
          P("M-5 -13H5L4 -18H-4Z", b) +
          P("M-5.500 -19.500H5.500V-16.500H-5.500Z", a),
      ),
      " rotate(13)",
    ) +
    part(
      "steam",
      P("M-24 -44C-29 -50 -20 -54 -24 -62C-16 -55 -24 -51 -19 -44Z", C.steam, ' opacity=".75"') +
        P("M-15 -50C-19 -56 -12 -60 -15 -67C-8 -60 -15 -57 -10 -50Z", C.steam, ' opacity=".75"'),
    ) +
    (isGolfs ? plaster(C, 1, -14, -24) : "")
  );
};

const cube = (C, [x, y, turn, k = 1]) =>
  at(
    x,
    y,
    P("M-6.500 -6H6.500V6.500H-6.500Z", C.ice1) +
      P("M-6.500 -6H6.500L3.500 -3H-6.500Z", C.ice) +
      P("M6.500 -6V6.500H3.500V-3Z", C.ice2),
    ` rotate(${turn}) scale(${k})`,
  );
// the landlady's bucket, filled to the top. It sweats, and a little water stands under it already
const bucket = (theme) => {
  const C = COLOURS[theme],
    [a, b, l] = C.hue.coral;
  return (
    cast("M-20 3L-8 -8H42L46 -4L28 4Z", C) +
    E(5, 2, 30, 4.5, C.ice2) +
    part(
      "bucket",
      [
        [-15, -45, -14],
        [-1, -52, 10],
        [13, -46, -8],
        [-7, -42, 20],
        [6, -41, -16],
        [19, -42, 12, 0.8],
      ]
        .map((c) => cube(C, c))
        .join("") +
        P("M-25 -40H25L19 1Q0 4 -19 1Z", a) +
        P("M12 -40H25L19 1Q13 2.300 7 2.500Q12 -12 12 -40Z", b) +
        P("M-20.500 -33H-16L-12.500 -5H-16.500Z", l) +
        P("M-27 -42H27V-37H-27Z", l) +
        L("M-25 -39C-29 -18 27 -14 25 -39", C.metal, 1.8) +
        P(
          "M3 -29q-2.200 4 0 4t0 -4ZM-6 -10q-2.200 4 0 4t0 -4ZM9.500 -12q-2.200 4 0 4t0 -4Z",
          C.ice1,
        ),
    )
  );
};

const full = (C) =>
  P("M-19.500 -3H19.500Q17 1.500 9 2H-9Q-17 1.500 -19.500 -3Z", C.dish1) +
  E(0, -3, 19.5, 4, C.dish) +
  P("M-14 -3.500C-13 -13 -7 -17 0 -17S13 -13 14 -3.500Q0 0 -14 -3.500Z", C.fried) +
  P(
    "M3 -16.700C10 -15.500 13.300 -11 14 -3.500Q8 -1.800 2 -1.500C8 -5 7 -12 3 -16.700Z",
    C.fried1,
  ) +
  P(
    "M-9 -7l4 -1.500l1 2l-4 1.500ZM-1 -5l4 .500l-.500 2l-4 -.500ZM6 -9l3.500 1.500l-1 2l-3.500 -1.500Z",
    C.green,
  ) +
  P(
    "M-11 -14C-10 -18 -3 -20.500 3 -19.500C9 -19 11 -15 8 -12.500C5 -10 2 -13 -2 -11.500S-12 -10.500 -11 -14Z",
    C.dish,
  ) +
  P("M-4.500 -15.500Q-4 -19 0 -19T4.500 -15.500Q0 -13.500 -4.500 -15.500Z", C.yolk);
// two full plates, on a small folding table, because nobody puts food on the floor
const plates = (theme) => {
  const C = COLOURS[theme];
  return (
    cast("M-38 2L-26 -7H56L60 -3L42 3Z", C) +
    L("M-32 -18L-22 1M-22 -18L-32 1M22 -18L32 1M32 -18L22 1", C.wood1, 3) +
    P("M-41 -23H41L44 -19H-44Z", C.wood2) +
    P("M-44 -19H44V-15H-44Z", C.wood) +
    at(-19.5, -24, part("plate", full(C))) +
    at(20, -24, part("plate", full(C)))
  );
};

const put = (x, y, k, html) => at(x, y, html, k === 1 ? "" : ` scale(${k})`);
const four = (thing, places) => (theme) =>
  places
    .map(([hue, x, y, k]) => put(x, y, k, thing(theme, hue, hue === places.at(-1)[0])))
    .join("");

// In the coordinates of the gecko's small wall, see wall.js: in front of the door, and never on the slippers of the Learner, which stand from 219 to 246
export const atTheDoor = {
  fan: (theme) => put(307, 252, 1, fan(theme, "purple", true)),
  "four-fans": four(fan, [
    ["coral", 191, 247, 0.82],
    ["teal", 326, 247, 0.86],
    ["yellow", 268, 249, 0.8],
    ["purple", 297, 257, 0.9],
  ]),
  book: (theme) => put(294, 253, 1.1, book(theme, "blue", true)),
  "four-books": four(book, [
    ["coral", 187, 246, 0.94],
    ["teal", 322, 247, 1],
    ["purple", 272, 249, 0.96],
    ["blue", 298, 256, 1],
  ]),
  pot: (theme) => put(298, 253, 1.05, pot(theme, "tin", true)),
  "four-pots": four(pot, [
    ["coral", 184, 247, 0.74],
    ["teal", 302, 241, 0.9],
    ["yellow", 277, 252, 0.72],
    ["tin", 325, 256, 0.78],
  ]),
  "ice-bucket": (theme) => put(294, 253, 1, bucket(theme)),
  "two-plates": (theme) => put(294, 254, 0.98, plates(theme)),
};
