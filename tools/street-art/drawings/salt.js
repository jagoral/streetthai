// How much salt belongs into a soup: half a spoon. The cook's long blue table from close by, as a tile of 164 x 112, with the colours of her stall (stall.js)

const P = (d, fill, more = "") => `<path d="${d}" fill="${fill}"${more}/>`;
const E = (x, y, rx, ry, fill) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const at = (x, y, html, more = "") => `<g transform="translate(${x} ${y})${more}">${html}</g>`;
const part = (name, html) => `<g data-part="${name}">${html}</g>`;

const steelOf = (dark) =>
  dark
    ? {
        a: "#b9c6d6",
        b: "#8698b2",
        in: "#64789a",
        in1: "#7f93b2",
        edge: "#e9eff5",
        salt: "#fffdf6",
        salt1: "#d3d5e0",
        glass: "#a9cfe0",
        glass1: "#d9edf2",
      }
    : {
        a: "#dbe5ec",
        b: "#a9bccb",
        in: "#8ba3b8",
        in1: "#a9bfd0",
        edge: "#ffffff",
        salt: "#ffffff",
        salt1: "#dfe7f0",
        glass: "#bfe4ef",
        glass1: "#eef9fb",
      };

export const salt = ({ C, dark }) => {
  const S = steelOf(dark);
  const wall =
    P("M0 0H164V26H0Z", dark ? C.l2 : C.wall) +
    P("M0 7H164V8.500H0ZM0 17H164V18.500H0Z", dark ? C.l1 : C.rib);
  const table = P("M0 24H164V112H0Z", C.table) + P("M0 24H164V26.500H0Z", C.table2);
  const bowl =
    P("M14 70Q50 84 92 70L112 76Q80 92 30 84Z", C.table2, ' opacity=".55"') +
    P("M3 36C5 58 17 74 32 76H66C81 74 93 58 95 36Z", C.p1) +
    P("M70 36H95C93 58 81 74 66 76H54C68 70 74 54 70 36Z", C.rs2, ' opacity=".55"') +
    P("M9 50C12 60 18 68 25 71L29 70C22 66 17 59 14.500 51Z", C.p2) +
    E(49, 36, 47, 15, C.p2) +
    E(49, 37.5, 42, 12, C.soup) +
    P("M12 34C20 27 40 25.500 52 26C40 27.500 24 31 17 37Q12 36 12 34Z", C.yolk, ' opacity=".55"') +
    P(
      "M62 32Q68 25.500 76 30Q70 29.500 69 33Q75 33.500 77 38Q68 39 62 32ZM26 42Q31 38 37 41Q33 45.500 26 42Z",
      C.leaf2,
    ) +
    P(
      "M40 39C40 32 50 30 54 35C56 38.500 53 42 49 41C51 39 50 36.500 47 37C44 37.500 44 40 45 42Q40 42.500 40 39Z",
      C.prawn,
    ) +
    P(
      "M43 34.500L46 37.200L44.500 38L41.500 35.800ZM49 32.300L49.300 36.700L47.600 36.800L46.800 32.600Z",
      C.stripe,
    );
  const jar =
    P("M116 62L148 62L164 68V73L128 70Z", C.table2, ' opacity=".55"') +
    part(
      "salt-jar",
      P("M116 24H148V58Q148 63 143 63H121Q116 63 116 58Z", S.glass1) +
        P("M118 36L146 32V58Q146 61 143 61H121Q118 61 118 58Z", S.salt) +
        P("M136 33.400L146 32V58Q146 61 143 61H133Q137 48 136 33.400Z", S.salt1) +
        P("M142 24H148V58Q148 63 143 63H140Q143.500 58 142 24Z", S.glass, ' opacity=".7"') +
        P("M118.500 27H121V56H118.500Z", S.edge) +
        P("M114.500 20H149.500V25H114.500Z", C.st) +
        P("M114.500 23H149.500V25H114.500Z", C.st2) +
        P("M115.500 27H148.500V29H115.500ZM115.500 30.500H148.500V32H115.500Z", C.rs),
    );
  const spoon =
    P(
      "M50 92C62 104 88 106 100 96L164 82V90L112 102C96 112 60 112 50 92Z",
      C.table2,
      ' opacity=".6"',
    ) +
    at(
      72,
      84,
      part(
        "spoon",
        P("M20 -5.500Q34 -3 52 -4.500L110 -6.500V6L52 3.500Q34 2.500 20 5.500Z", S.a) +
          P("M20 2Q34 .800 52 1.300L110 1.500V6L52 3.500Q34 2.500 20 5.500Z", S.b) +
          P("M34 -3.200L110 -5V-3L34 -1.700Z", S.edge) +
          E(0, 0, 29, 16.5, S.b) +
          E(0, -1, 29, 16, S.a) +
          E(0, -0.5, 25, 12.8, S.in) +
          P("M5 -13C16 -12 25 -7 25 -.500C25 6 17 11 7 12.200Q14 0 5 -13Z", S.in1) +
          P("M15 -8Q21 -4.500 21 0Q21 2.500 19.500 4.500Q19 -2 15 -8Z", S.edge) +
          // half of it is full, and no more
          P(
            "M1 -13.200C4 -9 1.500 -4 3.500 0C5.500 4 2 8 3.500 12C-12 13.500 -25 7.500 -25 -.500C-25 -8 -14 -13 1 -13.200Z",
            S.salt1,
          ) +
          P(
            "M-1 -14.500C2 -10 -1 -5 1 -2C3 2 -1 5 .500 9C-12 10.500 -23 5.500 -23.500 -2C-23 -9.500 -13 -14.500 -1 -14.500Z",
            S.salt,
          ),
      ),
      " rotate(-9)",
    ) +
    P(
      "M30 99h2v1.800h-2ZM41 103h1.600v1.600h-1.600ZM22 93h1.600v1.600h-1.600ZM106 64h1.800v1.600h-1.800ZM112 71h1.600v1.500h-1.600ZM35 106h1.500v1.400h-1.500Z",
      S.salt,
    );
  const steam = part(
    "steam",
    P(
      "M30 25C22 17 36 12 29 2C42 11 30 17 37 25ZM50 23C44 16 55 11 50 3C61 11 50 16 56 23Z",
      C.steam,
      ' opacity=".8"',
    ),
  );
  return wall + table + jar + bowl + steam + spoon;
};
