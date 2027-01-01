// Next door and at home: Golf's door, the air con, Saturday, the boxing class.

const parts = {};
const f12 = (v) => +v.toFixed(1);
const fill2 = (d, c) => `<path d="${d}" fill="${c}"/>`;
const flap = (html) => `<g transform="translate(170 62) rotate(-6)">${html}</g>`;
const Z = (v) => ` scale(${v})`;
const join2 = (N) => N.map(f12).join(" ").replace(/ -/g, "-");
const stroke2 = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f12(w)}"/>`;
const rect2 = (x, y, w, h, c, r) =>
  `<rect x="${f12(x)}" y="${f12(y)}" width="${f12(w)}" height="${f12(h)}"${r ? ` rx="${f12(r)}"` : ""} fill="${c}"/>`;
const oval2 = (x, y, rx, ry, c) =>
  `<ellipse cx="${f12(x)}" cy="${f12(y)}" rx="${f12(rx)}" ry="${f12(ry)}" fill="${c}"/>`;
const at2 = (x, y, html, more = "") =>
  `<g transform="translate(${f12(x)} ${f12(y)})${more}">${html}</g>`;
const drop = (C, x, y, s) =>
  `<g transform="translate(${f12(x)} ${f12(y)}) scale(${s})">${fill2("M0-8C2-3 5 0 5 3.500A5 5 0 0 1-5 3.500C-5 0-2-3 0-8Z", C.drop)}${fill2("M5 3.500A5 5 0 0 1-3.500 7Q3 6 5 3.500Z", C.dropShade)}</g>`;
// a smooth line through points. Each next piece goes on straight, so "S" is enough
const curve2 = (P, closed) => {
  const n = P.length,
    p = (i) => (closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]);
  let d = "";
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = p(i - 1),
      b = p(i),
      c = p(i + 1),
      e = p(i + 2);
    d +=
      (i ? "S" : `C${join2([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} `) +
      join2([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, ...c]);
  }
  return d;
};
// a flat surface that cuts off what lies on it
const plane2 = (x, y, w, h, base, html) =>
  `<svg x="${f12(x)}" y="${f12(y)}" width="${f12(w)}" height="${f12(h)}" viewBox="${f12(x)} ${f12(y)} ${f12(w)} ${f12(h)}">${rect2(x, y, w, h, base)}${html}</svg>`;
const plaster2 = (C) =>
  fill2("M3-91C8-88 14-78 16-67C11-71 4-82 3-91Z", C.u) +
  at2(
    9,
    -79,
    rect2(-15, -5.5, 30, 11, C.tape, 5.5) + rect2(-5.5, -5.5, 11, 11, C.tapeIn),
    " rotate(-18)",
  );
// a hand wrap: one long narrow band of cotton, slung over the neck of the knob. The long fall on the left is turned once and shows its other side, the short one on the right ends in the loop for the thumb. 0 0 is the middle of the knob
const wrap = (C, knob) =>
  `<circle r="13.500" fill="${C.cast}"/>` +
  stroke2("M15.500 50C12.500 59 14.500 66 18 66S22.500 59 21 51", C.cloth, 1.7) +
  fill2(
    "M-18.500 52C-18.500 44-17 38-17.500 28C-18 18-20 8-19-2C-18-14-9-20 0-20S18-14 19-2C20 10 21.500 22 22.500 32L24 53L13.500 51C13 40 12 30 10 20C9 12 10 5 9-1C7-9-7-9-9-1C-10 10-8.500 20-8 32C-7.500 42-8 50-8.500 62Z",
    C.cloth,
  ) +
  fill2(
    "M14-14.500Q18-9 19-2C20 10 21.500 22 22.500 32L24 53L19.500 52C19 38 17 24 15.500 12C15 2 16-6 14-14.500Z",
    C.clothShade,
  ) +
  stroke2("M13.300 47L23.700 49M-14-4C-13-12-7-15.500 0-15.500S11-13 13-8", C.clothShade, 1.2) +
  fill2(
    "M-18.500 52L-8.500 62C-7 74-9 86-8 110H-18C-19 92-16 80-17.500 68C-18 62-18.500 58-18.500 52Z",
    C.clothShade,
  ) +
  fill2("M-18.500 52L-8.500 62L-17.800 65Z", C.clothFold) +
  knob;
// a piece of ice that swims: what is under the water shines through, and the line of the water runs across it
const ice2 = (C, x, y, a, s) =>
  at2(
    x,
    y,
    fill2("M-7 1L2 3.300L8 0L7.300 3L2 6.500L-6.200 4.300Z", C.iceUnder) +
      fill2("M-7-3L-1-6L8-4L2-.8Z", C.ice) +
      fill2("M-7-3L2-.8V3.300L-7 1Z", C.iceSide) +
      fill2("M2-.8L8-4V0L2 3.300Z", C.iceShade) +
      fill2("M-5-1.500L-3-1L-4.500 1L-6 .6Z", C.ice) +
      stroke2("M-7 1L2 3.300L8 0", C.ice, 0.7),
    ` rotate(${a}) scale(${s})`,
  );
// your small table fan, turned to the ice at its left. 0 0 is the middle of its foot
const fan = (C) =>
  rect2(-2, -43, 21, 15, C.fanShade, 6) +
  fill2("M1-30H8L7-5H-3Z", C.fanShade) +
  fill2("M-16 0Q-17-7-9-8H10Q18-7 17 0Q0 4-16 0Z", C.fan) +
  fill2("M-16.300-2.500Q0 1.500 17.200-2.500L17 0Q0 4-16 0Z", C.fanShade) +
  stroke2("M-8-5.500H-5M-2-5.500H1M4-5.500H7", C.fanLight, 2) +
  at2(
    -3,
    -35,
    `<circle cx="7" r="20" fill="${C.fanShade}"/><circle r="21" fill="${C.fan}"/><circle r="18.500" fill="${C.fanIn}"/><g data-part="blades">${[0, 120, 240].map((a) => `<g transform="rotate(${a})">${fill2("M0 0C-4-5-10-9-7-14C-3-18 7-18 9-12C10-7 4-3 0 0Z", C.fan)}${fill2("M0 0C4-3 10-7 9-12C8-15 5-16.500 2-16.800C5-11 3-5 0 0Z", C.fanShade)}</g>`).join("")}</g><circle r="12" fill="none" stroke="${C.fanLight}" stroke-width=".9"/><circle cx="-2" r="5" fill="${C.fanLight}"/>`,
    " rotate(-8) scale(.64 1)",
  );
// a phone that rings, leaning at the wall: only the landlady's round picture, one key on a ring, on sand. 0 0 is the middle of its lower edge
const phone = (C) =>
  rect2(-12, -42, 24, 42, C.phone, 3.5) +
  rect2(-10.3, -40, 20.6, 38, C.screen, 2) +
  `<circle cy="-25" r="10" fill="${C.sand}"/><circle cx="2.600" cy="-31" r="2.700" fill="none" stroke="${C.keyRing}" stroke-width="1.300"/><g transform="translate(1.500-27.500) rotate(24)">${fill2("M-1.300 2H1.300V12H-1.300ZM1 6H3.800V8H1ZM1 9.800H3.800V12H1Z", C.key)}<circle r="3.700" fill="${C.key}"/><circle cy="-.8" r="1.300" fill="${C.sand}"/></g><circle cy="-8" r="3.500" fill="${C.call}"/>` +
  stroke2(
    "M-15-33L-18.500-35M-15.500-25H-19.500M-15-17L-18.500-15M15-33L18.500-35M15.500-25H19.500M15-17L18.500-15",
    C.ring,
    1.4,
  );
const quad = (...P) => `M${join2(P)}Z`;
const blob2 = (P) => `M${join2(P[0])}${curve2(P, true)}Z`;
// a crescent: along the first line, and back along the second
const moon2 = (P, Q) => `M${join2(P[0])}${curve2(P)}L${join2(Q[0])}${curve2(Q)}Z`;
// vent blocks, as over every Thai window: two rows of squares, each pierced by four petals, which run out of the frame. x, y: lower right corner. s: one block. Behind the face lies the same pattern once more, a little lower: the thickness of the block
const blocks = (C, x, y, s) => {
  let d = `M${x + 2} ${y + 2}H-9V-9H${x + 2}Z`,
    joint = `M0 ${y - s}H${x}`;
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++)
      for (const [u, v] of [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ]) {
        const X = x - (i + 0.5) * s,
          Y = y - (j + 0.5) * s,
          a = X + 1.8 * u,
          b = Y + 1.8 * v,
          c = X + 11.5 * u,
          e = Y + 11.5 * v;
        d += `M${join2([a, b])}Q${join2(u * v > 0 ? [a, e, c, e, c, b, a, b] : [c, b, c, e, a, e, a, b])}Z`;
      }
  for (let i = 1; i < 3; i++) joint += `M${x - i * s}-9V${y}`;
  return (
    fill2(`M0 0H${x + 5}V${y + 5.5}H0Z`, C.ventCast) +
    rect2(0, 0, x + 2, y + 2, C.hole) +
    plane2(0, 0, x + 2, y + 2, "none", at2(1.6, 2, fill2(d, C.ventSide))) +
    fill2(d, C.vent) +
    stroke2(joint, C.ventSide, 0.8)
  );
};
// the basin: 0 0 is the middle of its rim. In the evening one thin rest of the ice is left
const basin = (C, day) =>
  fill2("M-37 0C-35 14-31 25-26 28Q0 34 26 28C31 25 35 14 37 0Z", C.tub) +
  fill2("M37 0C35 14 31 25 26 28Q14 31 4 31C18 26 24 14 25 4Z", C.tubShade) +
  oval2(0, 0, 39, 9.5, C.tubLight) +
  oval2(0, 0.8, 34.5, 7.3, C.tubIn) +
  oval2(0, 2, 32, 5.8, C.water) +
  oval2(-9.5, 3, 7, 1.8, C.waterLight) +
  oval2(-9.5, 3, 4.5, 1, C.water) +
  (day
    ? ice2(C, 23, 0.5, 6, 0.72) + ice2(C, 6, 1, -5, 1.05) + ice2(C, -23, 1.5, 4, 0.7)
    : fill2("M10 .5Q14-2 18 0Q20 2.500 16 4Q10 4.500 10 .5Z", C.ice) +
      fill2("M12 4Q17 4 18.500 1.300Q20 2.500 16 4Z", C.iceShade));
((own) => {
  // Next door and at home. "door": Golf's gloves air on the sill of his window. "air-con": your own room, and the cold air is gone.
  (() => {
    // ---- Golf's gloves. Colours: b body, l light, d shade, u crease, lace, tape, tapeIn. 0 0 is the middle of the opening
    // The right glove stands on its cuff, fingers up, and we see it from the side of its thumb: its back is on the right, so its thumb is on the left.
    // Both cuffs end in a cream edge (lace, laceShade).
    // The left glove lies on its edge with its palm and its open lacing towards us, fingers to the right, so its thumb is on top.
    // day: lit from the upper left. Otherwise the light comes from behind, from the upper right of the standing one, and only that edge catches it.
    const R = blob2([
        [-9, -15],
        [-15, -25],
        [-19, -40],
        [-23, -60],
        [-30, -78],
        [-31, -95],
        [-22, -108],
        [-4, -113],
        [14, -111],
        [29, -98],
        [33, -75],
        [29, -54],
        [22, -36],
        [16, -25],
        [9, -15],
      ]),
      RT = blob2([
        [-13, -24],
        [-26, -28],
        [-38, -39],
        [-45, -54],
        [-46, -68],
        [-39, -76],
        [-28, -73],
        [-18, -63],
        [-8, -49],
        [-5, -36],
      ]),
      RC = "M-23 0Q0 4 24 0L18.500-26H-18Z";
    const L = blob2([
        [16, -9],
        [25, -15],
        [44, -22],
        [62, -30],
        [74, -42],
        [90, -46],
        [104, -38],
        [112, -20],
        [113, 2],
        [106, 20],
        [92, 30],
        [76, 32],
        [56, 28],
        [38, 21],
        [25, 15],
        [16, 9],
      ]),
      LT = blob2([
        [21, -12],
        [27, -22],
        [40, -32],
        [56, -38],
        [71, -37],
        [78, -29],
        [73, -20],
        [62, -14],
        [48, -9],
        [34, -5],
      ]),
      LC = "M0-17L25-15.500V15.500L0 17Z";
    const standing = (C, day) =>
      fill2(R, C.b) +
      fill2(
        moon2(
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
            [22, -74],
            [18, -54],
            [9, -22],
          ],
        ) +
          moon2(
            [
              [-10, -30],
              [2, -38],
              [2, -53],
              [-11, -72],
              [-31, -87],
            ],
            [
              [-30, -78],
              [-10, -30],
            ],
          ),
        C.d,
      ) +
      fill2(
        day
          ? moon2(
              [
                [-27, -90],
                [-23, -102],
                [-11, -108],
                [6, -108],
              ],
              [
                [-7, -99],
                [-27, -90],
              ],
            )
          : moon2(
              [
                [2, -108],
                [14, -106],
                [24, -95],
                [28, -76],
                [26, -62],
              ],
              [
                [25, -74],
                [20, -92],
                [12, -102],
                [2, -108],
              ],
            ),
        C.l,
      ) +
      fill2(
        moon2(
          [
            [-8, -33],
            [-2, -42],
            [-13, -65],
            [-33, -77],
          ],
          [
            [-30, -72],
            [-8, -46],
            [-8, -33],
          ],
        ),
        C.u,
      ) +
      plaster2(C) +
      fill2(RT, C.b) +
      fill2(
        moon2(
          [
            [-13, -24],
            [-26, -28],
            [-38, -39],
            [-45, -54],
          ],
          [
            [-34, -45],
            [-22, -36],
            [-9, -34],
          ],
        ),
        C.d,
      ) +
      fill2(RC, C.b) +
      fill2("M24 0L18.500-26Q17-12 9 1Q17 1.500 24 0Z", C.d) +
      stroke2("M-18-26Q0-22 18.500-26", C.d, 1.5) +
      fill2("M-22.600-7.500Q0-3.500 23-7.500L24.500 1Q0 5-23.500 1Z", C.lace) +
      fill2(
        "M-23.200-1.600Q0 2 9 .3Q10-3 11-6Q18-6.500 23-7.500L24.500 1Q0 5-23.500 1Z",
        C.laceShade,
      ) +
      fill2("M-14.500 1.500L-7 2.500L-8-25L-12.500-25.500Z", C.u) +
      stroke2(
        "M-18.500-9.500L-4.500-14L-17.500-18.500L-5-23L-15.500-26.500M-3.500-10L-18-14.500L-4.500-18.500L-16.500-23L-6-26",
        C.lace,
        1.7,
      );
    const lying = (C, day) =>
      fill2(L, C.b) +
      fill2(
        moon2(
          [
            [25, 15],
            [38, 21],
            [56, 28],
            [76, 32],
            [92, 30],
            [106, 20],
            [113, 2],
            [112, -20],
            [104, -38],
          ],
          [
            [104, -38],
            [103, -14],
            [101, 6],
            [91, 18],
            [72, 21],
            [46, 14],
            [26, 8],
          ],
        ) +
          moon2(
            [
              [28, 0],
              [48, 1],
              [68, -5],
              [84, -16],
              [84, -38],
            ],
            [
              [72, -24],
              [28, 0],
            ],
          ),
        C.d,
      ) +
      stroke2("M78 32Q63 12 73-8", C.u, 1.7) +
      fill2(
        moon2(
          [
            [32, -4],
            [50, -4],
            [67, -10],
            [80, -20],
            [82, -32],
            [76, -42],
          ],
          [
            [72, -34],
            [70, -20],
            [32, -4],
          ],
        ),
        C.u,
      ) +
      fill2(LT, C.b) +
      fill2(
        day
          ? moon2(
              [
                [29, -21],
                [41, -30],
                [56, -35.5],
                [70, -35],
              ],
              [
                [56, -28],
                [29, -21],
              ],
            )
          : moon2(
              [
                [31, -21],
                [43, -30],
                [57, -35],
                [69, -34],
              ],
              [
                [57, -31.5],
                [44, -26.5],
                [31, -21],
              ],
            ) +
              moon2(
                [
                  [84, -41],
                  [91, -42],
                  [102, -35],
                  [108, -21],
                ],
                [
                  [100, -31.5],
                  [91, -38],
                  [84, -41],
                ],
              ),
        C.l,
      ) +
      fill2(LC, C.b) +
      fill2("M0 17L25 15.500Q12 14 0 8Z", C.d) +
      stroke2("M25-15.500Q22 0 25 15.500", C.d, 1.5) +
      fill2("M0-17.600L7.500-17A8 17 0 0 1 7.500 17L0 17.600Z", C.lace) +
      fill2("M0 17.600L7.500 17A8 17 0 0 0 14.800 6L0 5Z", C.laceShade) +
      oval2(0, 0, 8.4, 17.6, C.lace) +
      oval2(-0.4, 0, 6.6, 15.4, C.u) +
      fill2("M4-3Q30-3 60 4Q30 11 4 9Z", C.u) +
      stroke2("M19-4L27 10L35-3L43 9L51-1M19 10L27-4L35 10L43-2L51 8", C.lace, 1.8);
    // both on one shelf: the standing one further back and leaning to the right, at x 84. Width 168
    const pair = (C, day) =>
      `<g transform="translate(42-5) skewX(-9)">${standing(C, day)}</g><g transform="translate(78-20) rotate(-8) scale(.78 1)">${lying(C, day)}</g>` +
      stroke2(
        "M25-14.500C14-15 10-6 11 4S17 20 13 31M28-13C19-12 20-1 24 7S23 18 25 23M92.500-27C83.500-22 85.500-8 82.500 3S88.500 19 84.500 31M94.500-12C98.500-4 102.500 2 101.500 9S96.500 18 97.500 23",
        C.lace,
        1.9,
      );

    const COLOURS = {
      light: {
        wall: "#a4cf87",
        vent: "#b5d998",
        ventSide: "#91be79",
        hole: "#74a678",
        ventCast: "#98c57e",
        under: "#84b36d",
        frame: "#eef7f1",
        frameShade: "#c6ddd1",
        glass: "#a3d2cb",
        glare: "#b9dfd8",
        grille: "#f6fbf5",
        bar: "#86bcb6",
        curtain: "#e6f3e6",
        fold: "#c8e0d2",
        sill: "#e6f0cd",
        sillFront: "#bfd8b4",
        castSill: "#b2cca4",
        door: "#2d607e",
        panel: "#3d7896",
        panelEdge: "#26536c",
        panelLight: "#5a92a8",
        cast: "#21495f",
        b: "#e0523f",
        l: "#f67c62",
        d: "#bd3d3b",
        u: "#85263a",
        lace: "#fbf1d6",
        laceShade: "#d8c195",
        cloth: "#f8edd2",
        clothShade: "#dfceaa",
        clothFold: "#c2ae86",
        k1: "#fff3c4",
        k2: "#ffd76a",
        k3: "#dca343",
        tape: "#f6cda6",
        tapeIn: "#e0a984",
      },
      dark: {
        wall: "#2a5a48",
        vent: "#32644f",
        ventSide: "#285544",
        hole: "#1d4438",
        ventCast: "#25513f",
        under: "#1e4639",
        frame: "#47796c",
        frameShade: "#2a564f",
        glass: "#f6de9a",
        glare: "#fbe9b0",
        halo: "#f9e4a5",
        lamp: "#fffae0",
        shade: "#d9ae68",
        grille: "#3c6656",
        curtain: "#fbeabb",
        fold: "#e6c98a",
        sill: "#e0c88c",
        sillFront: "#4a7560",
        castSill: "#8f794d",
        castFront: "#2c5347",
        door: "#14344f",
        panel: "#1e4766",
        panelEdge: "#102c44",
        panelLight: "#2f5d78",
        cast: "#0e273d",
        b: "#d2493a",
        l: "#f59670",
        d: "#a5313a",
        u: "#6a2035",
        lace: "#f3e6c4",
        laceShade: "#bda67b",
        cloth: "#e8dab6",
        clothShade: "#c2b18b",
        clothFold: "#998a68",
        k1: "#fbe9b0",
        k2: "#e9c874",
        k3: "#bd8f40",
        tape: "#e3b792",
        tapeIn: "#c18d6d",
      },
    };

    // ---- door. x: where the gloves begin. post: the post between window and door. sill: the height the gloves stand on. The post in the middle of the window is where the standing glove leans
    const door =
      ({ w, h, k, x, post, sill, knob: [kx, ky], vent }) =>
      (C, day) => {
        const pw = 12 * k,
          dx = post + pw,
          px = dx + 38 * k,
          S = ` scale(${k})`,
          top = sill - 13 * k,
          front = sill + 6 * k,
          mid = x + 84 * k,
          mw = 7 * k,
          pane = post - mid - mw,
          left = mid - pane,
          rail = 5 * k;
        // the iron bars: upright, screwed to the frame, with one row of squares and a diamond in each
        const iron = (a2) => {
          const c = pane / 3,
            e = c / 2 - k,
            y = 8 * k,
            d =
              `M${f12(a2)} ${f12(y)}h${f12(pane)}m0 ${f12(c)}h${f12(-pane)}` +
              [1, 2].map((i) => `M${f12(a2 + i * c)}-8V${h}`).join("") +
              [0, 1, 2]
                .map(
                  (i) =>
                    `M${f12(a2 + (i + 0.5) * c)} ${f12(y + k)}l${join2([e, e, -e, e, -e, -e])}Z`,
                )
                .join("");
          return (
            (C.bar ? at2(1.8 * k, 1.8 * k, stroke2(d, C.bar, 2.8 * k)) : "") +
            stroke2(d, C.grille, 2.8 * k)
          );
        };
        const glass = (a3, html) => plane2(a3, 0, pane, top - rail, C.glass, html + iron(a3));
        const drape =
          fill2(
            `M${f12(left)}-9H${f12(left + 30 * k)}Q${f12(left + 20 * k)} ${f12(60 * k)} ${f12(left + 25 * k)} ${h}H${f12(left)}Z`,
            C.curtain,
          ) +
          fill2(
            `M${f12(left + 9 * k)}-9h${f12(4 * k)}Q${f12(left + 7 * k)} ${f12(60 * k)} ${f12(left + 11 * k)} ${h}h${f12(-4 * k)}Q${f12(left + 5 * k)} ${f12(60 * k)} ${f12(left + 9 * k)}-9ZM${f12(left + 20 * k)}-9h${f12(3 * k)}Q${f12(left + 14 * k)} ${f12(60 * k)} ${f12(left + 18 * k)} ${h}h${f12(-3 * k)}Q${f12(left + 13 * k)} ${f12(60 * k)} ${f12(left + 20 * k)}-9Z`,
            C.fold,
          );
        const glare = (a4) =>
          fill2(
            `M${f12(a4 + 62 * k)}-9h${f12(18 * k)}L${f12(a4 + 22 * k)} ${h}h${f12(-18 * k)}Z`,
            C.glare,
          );
        const lamp = at2(
          mid + mw + pane / 2,
          49 * k,
          `<circle r="52" fill="${C.halo}"/><circle r="42" fill="${C.glare}"/><circle r="8.500" fill="${C.lamp}"/>${fill2("M-16 0C-15-11-7-14-1-14V-90H1V-14C7-14 15-11 16 0Z", C.shade)}`,
          ` scale(${f12(k * 0.68 * 10) / 10})`,
        );
        const panel = (y, b2) =>
          rect2(px, y, w, b2 - y, C.panelEdge, 4 * k) +
          rect2(px + 2 * k, y + 2 * k, w, b2 - y - 2 * k, C.panelLight, 3 * k) +
          rect2(px + 2 * k, y + 2 * k, w, b2 - y - 4 * k, C.panel, 3 * k);
        const ball = `<circle r="11" fill="${C.k3}"/><circle cx="-1.200" cy="-1.200" r="9.200" fill="${C.k2}"/>${rect2(-1.8, -4, 1.6, 6, C.k3)}${fill2("M-8-1Q-7-8 0-8.500Q-4-6-8-1Z", C.k1)}`;
        const a = left - 15 * k,
          b = post + 4 * k - a;
        return `<svg viewBox="0 0 ${w} ${h}">${rect2(0, 0, w, h, C.wall)}${vent ? blocks(C, ...vent) : ""}${rect2(left - 9 * k, 0, post + pw - left + 9 * k, top, C.frame)}${glass(left, drape + (day ? glare(left + 20 * k) : ""))}${glass(mid + mw, day ? glare(mid + mw) : lamp)}${rect2(mid + mw - 2 * k, 0, 2 * k, top - rail, C.frameShade)}${rect2(post, top, pw, h, C.frame)}${rect2(dx - 2.5 * k, 0, 2.5 * k, h, C.frameShade)}
${rect2(dx, 0, w, h, C.door)}${panel(-20, ky - 24 * k)}${panel(ky + 24 * k, h + 20)}${rect2(dx, 0, 4 * k, h, C.cast)}${at2(kx, ky, wrap(C, ball), S)}
${rect2(a, front + 8 * k, b, 5 * k, C.under)}${rect2(a, top, b, front - top + 1, C.sill)}${rect2(a, front, b, 8 * k, C.sillFront)}
${at2(x, sill, `${day ? fill2("M19-4.500Q40 2 84 3Q126 9 165 2Q163-5 150-7H60Z", C.castSill) : fill2("M24-8C20-2 12 2 8 6H164C163 1 161-4 157-8Z", C.castSill) + fill2("M8 6C5 10 8 14 14 14H158C163 14 165 10 164 6Z", C.castFront)}<g data-part="gloves">${pair(C, day)}</g>`, S)}</svg>`;
      };

    // ---- air-con. Your own room, in the colours of the gecko's wall, seen at the height of the unit. What stands there stands on a low wooden cabinet
    const ROOM = {
      light: {
        wall: "#9fd2da",
        sun: "#f4edbd",
        top: "#eacf9c",
        sunTop: "#faeec6",
        lip: "#d9b67e",
        front: "#c99f66",
        line: "#a67c49",
        cast: "#82bbc6",
        castTop: "#cfab74",
        lamp: "#2d4f74",
        lit: "#4a7099",
        white: "#ffffff",
        body: "#ccdde8",
        bodyTop: "#e2edf3",
        side: "#b6cbda",
        under: "#96b0c3",
        slot: "#3f6077",
        fin: "#6d8b9e",
        flap: "#eaf2f6",
        flapEdge: "#90abbd",
        drop: "#f4fcfd",
        dropShade: "#4d9ab8",
        tub: "#ea7259",
        tubLight: "#f6937a",
        tubShade: "#cf5a4b",
        tubIn: "#bf4f43",
        water: "#74bcd1",
        waterLight: "#bfe5ee",
        ice: "#eefafd",
        iceSide: "#c9e9f3",
        iceShade: "#a9d9e8",
        iceUnder: "#8fcddf",
        fan: "#8d84c4",
        fanShade: "#6a62a6",
        fanLight: "#b9b1e2",
        fanIn: "#dedbf2",
        phone: "#1e3c55",
        screen: "#3a6f92",
        sand: "#f3dfb0",
        key: "#3f5468",
        keyRing: "#b98532",
        call: "#a3cf52",
        ring: "#2d4f74",
      },
      dark: {
        wall: "#173e55",
        l1: "#22586a",
        l2: "#5b8b7b",
        top: "#8a5d3b",
        top1: "#ab7b4d",
        top2: "#dca970",
        lip: "#a5713f",
        front: "#6d462c",
        line: "#4a2f20",
        cast: "#12324a",
        castTop: "#67432a",
        lamp: "#0f2639",
        lit: "#214763",
        glow: "#fff0b8",
        white: "#f8f6ea",
        body: "#d3dddf",
        bodyTop: "#ecefe8",
        side: "#b7c4ca",
        under: "#8b9faa",
        slot: "#1b3347",
        fin: "#48647a",
        flap: "#eceee6",
        flapEdge: "#8799a3",
        drop: "#dff3f5",
        dropShade: "#6aaac0",
        tub: "#e8735a",
        tubLight: "#f9a07f",
        tubShade: "#c65446",
        tubIn: "#a94541",
        water: "#7ab8c4",
        waterLight: "#c3e2e0",
        ice: "#eef7f6",
        iceSide: "#cfe2e2",
        iceShade: "#b0d2d8",
        iceUnder: "#94c8d0",
        fan: "#8881c0",
        fanShade: "#5a5492",
        fanLight: "#b9b1dc",
        fanIn: "#454c7c",
        phone: "#081b2b",
        screen: "#3d7896",
        sand: "#f3dfb0",
        key: "#3f5468",
        keyRing: "#b98532",
        call: "#a9cc58",
        ring: "#fff0b8",
      },
    };
    // the split unit: 0 0 is its upper left corner, and at the right it runs out of the frame. Its flap has come off at the left and hangs from the last bracket at the right
    const SHELL = "M7 0H240V56H12Q0 56 0 44V7Q0 0 7 0Z",
      FLAP = "M7-4H-152Q-157-4-157 1Q-157 6-152 6H7Z";
    const unit = (C) =>
      fill2(SHELL, C.body) +
      fill2("M7 0H240V8H0V7Q0 0 7 0Z", C.bodyTop) +
      fill2("M0 38H240V56H12Q0 56 0 44Z", C.side) +
      fill2("M12 56Q3 55.500 1 48H240V56Z", C.under) +
      fill2("M14 41H240V53H20Q14 53 14 47Z", C.slot) +
      stroke2(
        "M34 41V53M54 41V53M74 41V53M94 41V53M114 41V53M134 41V53M154 41V53M174 41V53M194 41V53",
        C.fin,
        1.6,
      ) +
      rect2(0, 36.5, 240, 1.5, C.under) +
      rect2(148, 27, 12, 3, C.under, 1.5) +
      flap(
        `<g data-part="flap">${fill2(FLAP, C.flap)}${fill2("M7 3H-156.500Q-155.500 6-152 6H7Z", C.flapEdge)}</g>`,
      ) +
      rect2(165, 50, 10, 15, C.under, 1.5) +
      rect2(165, 50, 7.5, 15, C.side, 1.5);
    // table: the line where the wall meets the cabinet. edge: its front edge. b basin, f fan: x, y, size. sun: two panes side by side, each w wide with a gap g, a cross bar at m, leaning by s. cone: half its width at the table, inner and outer
    const room =
      ({
        w,
        h,
        k,
        table,
        edge,
        ux,
        uy,
        b: [bx, by, bk],
        f: [fx, fy, fk],
        ph,
        pk,
        lamp: [lx, ly, lk],
        drip,
        sun: U,
        cone: [c2, c1],
      }) =>
      (C, day) => {
        const wide = edge - table,
          low = edge + 4 * k;
        // on the wall the sun leans to the right, on the cabinet it comes back to us: one bend
        const wall = [0, 1]
          .map((i) => {
            const a = U.x + i * (U.w + U.g),
              c = a + U.w,
              X = (v, y3) => v + U.s * y3,
              q = 0.05;
            return (
              quad(
                X(a, U.y),
                U.y,
                X(c, U.y),
                U.y + q * U.w,
                X(c, U.m),
                U.m + q * U.w,
                X(a, U.m),
                U.m,
              ) +
              quad(
                X(a, U.m + U.g),
                U.m + U.g,
                X(c, U.m + U.g),
                U.m + U.g + q * U.w,
                X(c, table),
                table,
                X(a, table),
                table,
              )
            );
          })
          .join("");
        const deck = [0, 1]
          .map((i) => {
            const a = U.x + i * (U.w + U.g) + U.s * table,
              c = a + U.w,
              t = -0.7 * wide;
            return quad(a, table, c, table, c + t, edge, a + t, edge);
          })
          .join("");
        const r = 27 * lk,
          y = ly + 23 * lk,
          beam = (r2, half) => quad(lx - r2, y, lx + r2, y, lx + half, table, lx - half, table),
          pool = (half) =>
            quad(
              lx - half,
              table,
              lx + half,
              table,
              lx + half * 1.15,
              edge,
              lx - half * 1.15,
              edge,
            );
        const shade = "M-27 23C-27 8-15 0 0 0S27 8 27 23Z",
          d1 = w * 0.34,
          d2 = w * 0.84,
          dy = low + 3 * k;
        return `<svg viewBox="0 0 ${w} ${h}">${rect2(0, 0, w, table, C.wall)}${day ? fill2(wall, C.sun) + at2(lx + 6 * lk, ly + 6 * lk, rect2(-1.5, -60, 3, 64, C.cast) + fill2(shade, C.cast), Z(lk)) : fill2(beam(r, c1), C.l1) + fill2(beam(r * 0.67, c2), C.l2)}${plane2(0, 0, w, table, "none", at2(ux + 8 * k, uy + 9 * k, fill2(SHELL, C.cast) + at2(-3, -3.5, flap(fill2(FLAP, C.cast))), Z(k)) + at2(ph[0] + 4 * pk, ph[1], rect2(-12, -41, 24, 42, C.cast, 3.5), Z(pk) + " rotate(4)"))}
${rect2(0, table, w, wide, C.top)}${day ? fill2(deck, C.sunTop) : fill2(pool(c1), C.top1) + fill2(pool(c2), C.top2)}${rect2(0, edge, w, 4 * k, C.lip)}${rect2(0, low, w, h, C.front)}${stroke2(`M0 ${f12(low + 0.6)}H${w}M${f12(d1)} ${h}V${f12(dy)}H${f12(d2)}V${h}`, C.line, 1.2)}${rect2((d1 + d2) / 2 - 10 * k, dy + (h - dy) * 0.36, 20 * k, 2.4 * k, C.top, k)}
${at2(lx, ly, (day ? "" : oval2(0, 23, 13, 10, C.glow)) + rect2(-1.5, -60, 3, 64, C.lamp) + fill2(shade, C.lamp) + fill2("M-27 23C-27 8-15 0 0 0C-11 4-18 12-18 23Z", C.lit), Z(lk))}${at2(ux, uy, unit(C), Z(k))}
${at2(ph[0], ph[1], oval2(5, 1, 15, 2.6, C.castTop) + fill2("M10-20L19.500 1H15L10-9Z", C.phone) + `<g transform="rotate(4)" data-part="phone">${phone(C)}</g>`, Z(pk))}${at2(fx, fy, oval2(7, 0, 22, 4, C.castTop) + fan(C), Z(fk))}${at2(bx, by, oval2(9, 27.5, 33, 4, C.castTop) + basin(C, day), Z(bk))}${drop(C, ux + 14.5 * k, drip, f12(k * 0.75))}</svg>`;
      };

    const SCENE = {
      door: {
        tile: door({ w: 164, h: 112, k: 0.595, x: 5.5, post: 104, sill: 92, knob: [126, 60] }),
        wide: door({
          w: 342,
          h: 168,
          k: 0.98,
          x: 84,
          post: 248,
          sill: 138,
          knob: [284, 92],
          vent: [62, 54, 28],
        }),
      },
      "air-con": {
        tile: room({
          w: 164,
          h: 112,
          k: 0.66,
          table: 78,
          edge: 101,
          ux: 38,
          uy: 5,
          b: [54, 76, 0.78],
          f: [105, 96, 0.66],
          ph: [141, 92],
          pk: 0.9,
          lamp: [20, 8, 0.56],
          drip: 66,
          sun: { x: -14, y: 5, w: 20, g: 3, m: 40, s: 0.3 },
          cone: [34, 54],
        }),
        wide: room({
          w: 342,
          h: 168,
          k: 1.04,
          table: 118,
          edge: 153,
          ux: 128,
          uy: 7,
          b: [152, 117, 1.1],
          f: [227, 144, 0.95],
          ph: [294, 133],
          pk: 1.1,
          lamp: [88, 9, 0.9],
          drip: 102,
          sun: { x: 6, y: 12, w: 38, g: 6, m: 62, s: 0.32 },
          cone: [56, 90],
        }),
      },
    };
    (own.ART ??= {}).home = {
      names: ["door", "air-con"],
      draw: ({ name, format, theme }) =>
        SCENE[name][format]((name === "door" ? COLOURS : ROOM)[theme], theme === "light"),
    };
  })();
  for (const n of ["door", "air-con"]) parts[n] = own.ART.home.draw;
})({});
const fill3 = (d, c) => `<path d="${d}" fill="${c}"/>`;
const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const box = (x, y, a, b) => [
  [x, y],
  [x + a, y],
  [x + a, y + b],
  [x, y + b],
];
// the part of a surface that lies in the sun
const cut = (P, S) =>
  S.reduce((Q, a, i) => {
    const b = S[(i + 1) % S.length],
      side = (q) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]),
      out = [];
    Q.forEach((q, j) => {
      const r = Q[(j + 1) % Q.length],
        s = side(q),
        t = side(r);
      if (s >= 0) out.push(q);
      if (s * t < 0) {
        const k = s / (s - t);
        out.push([q[0] + (r[0] - q[0]) * k, q[1] + (r[1] - q[1]) * k]);
      }
    });
    return out;
  }, P);
const side2 = (y) => 20 - (y + 7) * 0.1;
// his low stool. 0,0 is the middle of the front edge of its seat, its feet stand on y = 46
const stool = (C) =>
  fill3("M-31 6H31L37 32H26L20 16H-20L-26 32H-37Z", C.stoolFar) +
  fill3("M-46 2H46L53 46H40L34 22Q32 12 22 12H-22Q-32 12 -34 22L-40 46H-53Z", C.stoolFront) +
  fill3("M-41 5Q-49 5 -46 -3L-41 -11Q-39 -14 -34 -14H34Q39 -14 41 -11L46 -3Q49 5 41 5Z", C.stool);
((own) => {
  // Saturday: three are here. Near to us, on a table, stand three glasses of iced tea. Two are drunk up: a last sip, sunken ice, and a line of tea where it once stood. One is full to the rim. Its ice has melted and it stands in its own water.
  // Further back your door, and before it three pairs of shoes, in the order of the glasses. Each straw has the colour of a pair, so the shoes tell who has talked the whole time.
  // Sun and lamp both come from the upper left, as on the gecko's lamp, so every shadow falls to the right.
  (() => {
    let digits = 1;
    const n = (v) => +v.toFixed(digits),
      p = ([x, y]) => `${n(x)} ${n(y)}`;
    // a smooth line through points, closed or open
    const through = (P, closed) => {
      const m = P.length,
        at4 = (i) => (closed ? P[(i + m) % m] : P[Math.max(0, Math.min(m - 1, i))]),
        to = (i, s) => {
          const a = at4(i - 1),
            b = at4(i),
            c = at4(i + 1);
          return [b[0] + ((c[0] - a[0]) / 6) * s, b[1] + ((c[1] - a[1]) / 6) * s];
        };
      let d = `${p(P[0])}C${p(to(0, 1))} ${p(to(1, -1))} ${p(at4(1))}`;
      for (let i = 2; i < (closed ? m + 1 : m); i++) d += `S${p(to(i, -1))} ${p(at4(i))}`;
      return d;
    };
    // numbers of large shapes need no decimals
    const whole = (make) => {
      digits = 0;
      const s = make();
      digits = 1;
      return s;
    };
    const blob = (P) => `M${through(P, true)}Z`,
      band = (A, B) => `M${through(A)}L${through([...B].toReversed())}Z`,
      moon = (A, B) => `M${through(A)}L${through(B)}Z`;
    const poly = (P) => (P.length ? `M${P.map(p).join("L")}Z` : "");
    const at = (x, y, html, more = "") =>
      `<g transform="translate(${n(x)} ${n(y)})${more}">${html}</g>`;
    const oval = (x, y, a, b, c) =>
      `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(a)}" ry="${n(b)}" fill="${c}"/>`;

    // place, door, lamp and slippers are those of the gecko's picture
    const COLOURS = {
      light: {
        wall: "#9fd2da",
        skirt: "#dff1ee",
        frame: "#eaf5f2",
        door: "#2d607e",
        panel: "#3d7896",
        knob: "#ffd76a",
        lamp: "#2d4f74",
        lit: "#4a7099",
        glow: "#dde9ea",
        wallSun: "#bfe2d8",
        floorSun: "#7dbabf",
        skirtSun: "#f7fbea",
        frameSun: "#fdfdf0",
        doorSun: "#3a7492",
        panelSun: "#4f8eab",
        cast: "#4f909f",
        clear: "#d3ebe9",
        under: "#4f909f",
        edgeLit: "#f2faf7",
        back: "#82b7c6",
        cubeSide: "#b9e2ee",
        cubeShade: "#84bfd3",
        rest: "#d3eef5",
        trace: "#f4cda6",
        drop: "#fff3e2",
        inside: "#c98f2c",
        top: "#fbe6b8",
        topCast: "#e5c48d",
        edge: "#dca763",
        leg: "#bd8049",
        glass: "#add7dd",
        glassLight: "#dff2f1",
        shine: "#ffffff",
        glassDark: "#82b7c6",
        tea: "#f29b56",
        teaDeep: "#e38442",
        cream: "#f9bd88",
        through: "#f6b26e",
        ice: "#ffffff",
        wet: "#dcead8",
        you: ["#8d84c4", "#b9b1e2", "#6e65a6"],
        his: ["#8cc63f", "#c6e887", "#689d2f"],
        bank: ["#ffd24f", "#fffaf0", "#c9d6d6"],
        straw: ["#ffd24f", "#ffe9a0", "#d9a62e"],
        stool: "#a8d65c",
        stoolFront: "#86bd40",
        stoolFar: "#5f9430",
        b: "#e0523f",
        l: "#f67c62",
        d: "#bd3d3b",
        u: "#85263a",
        lace: "#fbf1d6",
      },
      dark: {
        wall: "#173e55",
        skirt: "#28566b",
        frame: "#2e6076",
        door: "#122f49",
        panel: "#1e4766",
        knob: "#e9c874",
        lamp: "#0f2639",
        lit: "#214763",
        glow: "#fff0b8",
        l1: "#22586a",
        l2: "#427c7b",
        cast: "#0d2637",
        clear: "#5b969f",
        under: "#163d51",
        edgeLit: "#dcf1e8",
        back: "#9ccaca",
        cubeSide: "#c0dfe6",
        cubeShade: "#83bac9",
        rest: "#cbe7ec",
        trace: "#d6b08c",
        drop: "#fff0d8",
        inside: "#96702c",
        skirtSun: "#3a7077",
        frameSun: "#427f88",
        doorSun: "#1a4460",
        panelSun: "#28597a",
        floorSun: "#1f4f64",
        top: "#dca970",
        topCast: "#ab7b4d",
        edge: "#94633a",
        leg: "#875a35",
        glass: "#5f95a5",
        glassLight: "#a9d2d3",
        shine: "#f3fbf3",
        glassDark: "#3d7085",
        tea: "#ee9149",
        teaDeep: "#d27434",
        cream: "#f6b47c",
        through: "#d98c4c",
        ice: "#f2faf8",
        wet: "#bfc9ae",
        you: ["#7f78b8", "#b0a9da", "#5f578f"],
        his: ["#84bb3d", "#bce07f", "#5d8c2b"],
        bank: ["#f4d768", "#fdf4de", "#9fb0b4"],
        straw: ["#f4d768", "#fae9a8", "#bd9a45"],
        stool: "#90bd4d",
        stoolFront: "#6a9736",
        stoolFar: "#42662a",
        b: "#d94e3d",
        l: "#ef7259",
        d: "#ab3439",
        u: "#702236",
        lace: "#f3e6c4",
      },
    };

    // A plain glass, low and wide, ribbed in its lower half, as in every eatery in Thailand. 0,0 is the middle of its foot, its rim is 66 higher
    const RIBS =
      "M-19.600 -8L-22 -28Q-18.500 -35 -15 -28L-13.700 -6.500M-15 -28Q-11 -35 -7.500 -28L-6.600 -5M-7.500 -28Q-3.700 -35 0 -28V-4.500M0 -28Q3.700 -35 7.500 -28L6.600 -5M7.500 -28Q11 -35 15 -28L13.700 -6.500M15 -28Q18.500 -35 22 -28L19.600 -8";
    // a cube of ice, half melted: light on top, darker at its right
    const cube = (C, [x, y, turn, z]) =>
      at(
        x,
        y,
        fill3(
          "M-6.500 -3.600Q-7.500 -3 -7.400 -2L-6.500 4.500Q-6.300 5.500 -5.300 5.800L.5 7.400Q1.500 7.600 2.300 7L6.400 4Q7.200 3.400 7.200 2.400L7.400 -3Q7.300 -4 6.300 -4.300L-.3 -6.400Q-1 -6.600 -1.800 -6.200Z",
          C.cubeSide,
        ) +
          fill3(
            "M1 -.8L7.300 -3.700L7.200 2.400Q7.200 3.400 6.400 4L2.300 7Q1.500 7.600 .9 7.400Z",
            C.cubeShade,
          ) +
          fill3(
            "M-7.100 -3.200Q-7 -3.400 -6.500 -3.600L-1.800 -6.200Q-1 -6.600 -.3 -6.400L6.300 -4.300Q7.100 -4 7.300 -3.700L1 -.8Z",
            C.ice,
          ),
        ` rotate(${turn}) scale(${z})`,
      );
    // trace: what the tea left on the glass where it once stood, a broken line and one run
    const REST = [
      {
        straw: "M-13 -9L27 -80",
        ice: [
          [9, -18, 12, 1.15],
          [-7, -17, -9, 1.1],
        ],
        sip: -14,
        line: -54,
        trace: "M-24 0Q-18.500 2.300 -12 3.400M-7 4.100Q-1 4.700 5 4.300M14 3Q18 2.200 21 1",
      },
      {
        straw: "M-4 -9L19 -84",
        ice: [
          [-9, -15, -14, 1.15],
          [7, -14, 8, 1.1],
        ],
        sip: -11,
        line: -49,
        trace: "M-23 .3Q-15 3.400 -4 4.500M15 2.900Q19.500 1.800 22.500 .4",
      },
    ];
    const glass = (C, straw, rest) => {
      const pipe = (d) => line(d, straw[0], 4.5);
      let inner;
      if (rest) {
        const { straw: d, ice, sip, line: y, trace } = rest,
          b = side2(sip);
        inner =
          fill3("M-25.500 -64L-19.500 -7Q0 0 19.500 -7L25.500 -64Z", C.clear) +
          oval(0, sip, b, 3.8, C.cream) +
          pipe(d) +
          ice.map((i) => cube(C, i)).join("") +
          fill3(`M${n(-b)} ${sip}Q0 ${sip + 8} ${n(b)} ${sip}L19.500 -7Q0 0 -19.500 -7Z`, C.tea) +
          at(0, y, line(trace, C.trace, 1.2)) +
          line(RIBS, C.glass, 1.1);
      } else
        inner =
          fill3("M-26.300 -64L-19.500 -7Q0 0 19.500 -7L26.300 -64Z", C.tea) +
          fill3("M26 -62L19.500 -7Q16 -5 12 -4.500L17 -60Z", C.teaDeep) +
          line(RIBS, C.teaDeep, 1.2) +
          oval(0, -65, 26, 6, C.cream) +
          fill3(
            "M-18 -64.500Q-17 -68 -11 -68.500Q-5 -68 -4 -65Q-11 -62.500 -18 -64.500ZM-3 -60.500Q-1 -63.500 4 -63Q9 -62.500 9.500 -60.800Q3 -59 -3 -60.500ZM13 -66.500Q15 -69 19 -67.500Q20 -66 18.500 -65.200Q15 -65 13 -66.500Z",
            C.rest,
          ) +
          line(
            "M-16.500 -66Q-15 -67.700 -10 -67.700M-1.500 -61.700Q1 -62.700 4 -62.300",
            C.ice,
            1,
          ) +
          pipe("M6 -64L10 -86") +
          fill3(
            `${[
              [-10, -49],
              [12, -52],
              [3, -40],
              [-12, -27],
              [9, -24],
            ]
              .map(([x, y]) => `M${x} ${y}q-2 3.700 0 4t0 -4`)
              .join("")}`,
            C.drop,
          );
      return (
        fill3("M-27 -66L-21 -4Q-20 2 0 3Q20 2 21 -4L27 -66Z", C.glass) +
        oval(0, -66, 27, 6.4, rest ? C.clear : C.glassDark) +
        inner +
        fill3("M27 -66L21 -4Q20 1 15 2L17.500 -5L24 -62Z", C.glassDark) +
        fill3("M-27 -66L-21 -4Q-20 1 -15 2L-17.500 -5L-24 -62Z", rest ? C.edgeLit : C.glassLight) +
        fill3("M-20.500 -55L-17 -55L-15.500 -37L-18.700 -37Z", C.shine) +
        line("M-27 -66A27 6.400 0 0 0 27 -66", C.shine, 1.8) +
        line("M-27 -66A27 6.400 0 0 1 27 -66", rest ? C.back : C.glassLight, 1.5)
      );
    };
    // its shadow on the table falls to the right, away from us. Where tea is, the light comes through orange
    const FALL = blob([
        [10, 3.5],
        [30, 3],
        [47, 0],
        [56, -5],
        [51, -9.5],
        [36, -10.5],
        [15, -8],
        [-5, -3],
      ]),
      DEEP = blob([
        [14, 0.5],
        [30, 0],
        [43, -2.5],
        [47, -5.5],
        [39, -7.5],
        [24, -7],
      ]),
      SIP = blob([
        [14, 1],
        [25, 0],
        [32, -3],
        [28, -6],
        [16, -5],
      ]);

    // shoes lie flat on the floor, so their outline is turned and shortened to .55, and each layer lies a little higher
    const SOLE = whole(() =>
      blob([
        [0, -38],
        [10, -34],
        [15, -20],
        [13, 0],
        [12, 20],
        [9, 34],
        [0, 38],
        [-9, 34],
        [-12, 20],
        [-13, 0],
        [-15, -20],
        [-10, -34],
      ]),
    );
    const STRAP = whole(() =>
      band(
        [
          [-15, 8],
          [-9, -9],
          [0, -24],
          [9, -9],
          [15, 8],
        ],
        [
          [-12, 17],
          [-5, -1],
          [0, -13],
          [5, -1],
          [12, 17],
        ],
      ),
    );
    const pair = (x, y, z, turn, [a, b, c], laced, C) =>
      at(
        x,
        y,
        [-16.5, 16.5]
          .map((d, i) => {
            const lay = (dx, h, html) =>
              at(d + dx, h, html, ` scale(1 .55) rotate(${turn + i * 9})`);
            return (
              lay(6, 3, fill3(SOLE, C.cast)) +
              lay(0, 0, fill3(SOLE, c)) +
              lay(0, -4, fill3(SOLE, laced ? b : a)) +
              (laced
                ? lay(
                    0,
                    -9,
                    `<path d="${SOLE}" fill="${a}" transform="scale(.93)"/>` +
                      fill3("M-8 -6Q0 -12 8 -6Q9 12 7 30Q0 36 -7 30Q-9 12 -8 -6Z", C.inside) +
                      line("M-9 -14H9M-9 -5H9", b, 4),
                  )
                : lay(0, -7, fill3(STRAP, b)))
            );
          })
          .join(""),
        ` scale(${n(z * 500) / 1000})`,
      );

    // Golf's gloves, the same as in the picture of his door, turned to the light of this place: one stands on its cuff, one lies, a left and a right
    const [R, RT, L, LT] = whole(() => [
        blob([
          [-9, -15],
          [-15, -25],
          [-19, -40],
          [-23, -60],
          [-30, -78],
          [-31, -95],
          [-22, -108],
          [-4, -113],
          [14, -111],
          [29, -98],
          [33, -75],
          [29, -54],
          [22, -36],
          [16, -25],
          [9, -15],
        ]),
        blob([
          [-13, -24],
          [-26, -28],
          [-38, -39],
          [-45, -54],
          [-46, -68],
          [-39, -76],
          [-28, -73],
          [-18, -63],
          [-8, -49],
          [-5, -36],
        ]),
        blob([
          [16, -9],
          [25, -15],
          [44, -22],
          [62, -30],
          [74, -42],
          [90, -46],
          [104, -38],
          [112, -20],
          [113, 2],
          [106, 20],
          [92, 30],
          [76, 32],
          [56, 28],
          [38, 21],
          [25, 15],
          [16, 9],
        ]),
        blob([
          [21, -12],
          [27, -22],
          [40, -32],
          [56, -38],
          [71, -37],
          [78, -29],
          [73, -20],
          [62, -14],
          [48, -9],
          [34, -5],
        ]),
      ]),
      RC = "M-17 0Q0 5 17 0L15.500-25H-15.500Z",
      LC = "M0-17L25-15.500V15.500L0 17Z";
    const gloves = (C) =>
      `<g transform="translate(83-20) rotate(-8) scale(.8 1)">${fill3(L, C.b)}${fill3(
        moon(
          [
            [25, 15],
            [38, 21],
            [56, 28],
            [76, 32],
            [92, 30],
            [106, 20],
            [113, 2],
            [112, -20],
            [104, -38],
          ],
          [
            [104, -38],
            [103, -14],
            [101, 6],
            [91, 18],
            [72, 21],
            [46, 14],
            [26, 8],
          ],
        ),
        C.d,
      )}${line("M78 32Q63 12 72-12", C.u, 2)}${fill3(LT, C.b)}${fill3(
        moon(
          [
            [29, -21],
            [41, -30],
            [56, -35.5],
            [70, -35],
          ],
          [
            [56, -28],
            [29, -21],
          ],
        ),
        C.l,
      )}${fill3(LC, C.b)}<ellipse rx="9" ry="18" fill="${C.lace}"/><ellipse cx="-.5" rx="5.500" ry="13.500" fill="${C.u}"/>${line("M19-4L27 10L35-3L43 9L51-1M19 10L27-4L35 10L43-2L51 8", C.lace, 2.5)}</g><g transform="translate(46 3) rotate(2)">${fill3(R, C.b)}${fill3(
        moon(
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
            [22, -74],
            [18, -54],
            [9, -22],
          ],
        ),
        C.d,
      )}${fill3(
        moon(
          [
            [-27, -90],
            [-23, -102],
            [-11, -108],
            [6, -108],
          ],
          [
            [-7, -99],
            [-27, -90],
          ],
        ),
        C.l,
      )}${fill3(
        moon(
          [
            [-8, -33],
            [-2, -42],
            [-13, -65],
            [-33, -77],
          ],
          [
            [-30, -72],
            [-8, -46],
            [-8, -33],
          ],
        ),
        C.u,
      )}${fill3(RT, C.b)}${fill3(RC, C.b)}${fill3("M17 0L15.500-25Q14-12 6 3Q12 2 17 0Z", C.d)}${fill3("M-16.500-8Q0-3 16.500-8L17.500 0Q0 5-17.500 0Z", C.lace)}</g>${line("M30-3C18-4 9 0 10 8S17 21 13 33M98-27C89-22 91-8 88 3S94 19 90 31", C.lace, 2.5)}`;

    const STAND = whole(() =>
      blob([
        [-46, 42],
        [-20, 35],
        [24, 32],
        [60, 34],
        [78, 40],
        [64, 47],
        [14, 50],
        [-34, 49],
      ]),
    );

    const F = {
      tile: {
        w: 164,
        h: 112,
        y0: 44,
        door: 108,
        knob: [113.5, 9],
        u: 0.62,
        sun: [
          [0, 0],
          [92, 0],
          [164, 38],
          [164, 112],
          [0, 112],
        ],
        table: [115, 63, 132, 97, 5.5],
        under: [
          [113, 64],
          [131, 65],
          [159, 116],
        ],
        leg: [121, 7],
        glasses: [
          [17.6, 73, 0.54],
          [52.5, 87, 0.66],
          [87.4, 73, 0.54],
        ],
        lamp: [27, 0.4],
        reach: [30, 84],
        row: [
          [113, 52.5, 0.48, -8],
          [132, 53.5, 0.48, 3],
          [151, 52.8, 0.48, 9],
        ],
      },
      wide: {
        w: 342,
        h: 168,
        y0: 78,
        door: 258,
        knob: [266, 15],
        u: 1,
        sun: [
          [0, 0],
          [196, 0],
          [342, 74],
          [342, 168],
          [0, 168],
        ],
        table: [224, 99, 252, 143, 8],
        under: [
          [220, 101],
          [254, 102],
          [316, 174],
        ],
        leg: [233, 12],
        glasses: [
          [33, 113, 0.98],
          [97.5, 132, 1.17],
          [161, 113, 0.98],
        ],
        lamp: [37, 0.58],
        reach: [52, 190],
        stool: [221, 64, 0.45, 0.25],
        row: [
          [271, 92, 0.64, -8],
          [297, 93.5, 0.64, 3],
          [323, 92.5, 0.64, 9],
        ],
      },
    };
    const scene = (f, C, day) => {
      const {
        w,
        h,
        y0,
        door,
        knob,
        u,
        sun,
        table: [x1, y1, x2, y2, thick],
        under,
        leg,
        glasses,
        lamp: [lx, lz],
        reach,
        stool: seat,
        row,
      } = F[f];
      const ly = 34 * lz,
        lr = 27 * lz;
      // by day the sun, in the evening the cone of the lamp. Both run on over the frame and the door
      const lit = day
        ? sun
        : [
            [lx - lr, ly],
            [lx + lr, ly],
            [w, reach[0]],
            [w, h],
            [-90, h],
          ];
      const face = (P, shade, bright) => fill3(poly(P), shade) + fill3(poly(cut(P, lit)), bright);
      const px = door + 15 * u;
      const place =
        face(box(0, 0, w, y0), C.wall, day ? C.wallSun : C.l1) +
        (day
          ? ""
          : fill3(
              poly(
                cut(box(0, 0, w, y0), [
                  [lx - lr * 0.7, ly],
                  [lx + lr * 0.7, ly],
                  [reach[1], y0],
                  [-20, y0],
                ]),
              ),
              C.l2,
            )) +
        face(box(0, y0 - 5 * u, w, 5 * u), C.skirt, C.skirtSun) +
        fill3(poly(box(0, y0, w, h - y0)), C.floorSun) +
        face(box(door - 8 * u, 0, w, y0), C.frame, C.frameSun) +
        face(box(door, 0, w, y0), C.door, C.doorSun) +
        face(box(px, -9, w, knob[1] + 4 * u), C.panel, C.panelSun) +
        face(box(px, knob[1] + 9 * u, w, y0 - knob[1] - 20 * u), C.panel, C.panelSun) +
        oval(...knob, 4 * u, 4 * u, C.knob) +
        at(
          lx,
          0,
          `<path d="M-1.800 0H1.800V16H-1.800Z" fill="${C.lamp}"/><path d="M-14 36H14C14 44 8 48.500 0 48.500S-14 44 -14 36Z" fill="${C.glow}"/><path d="M-29 37C-29 21 -16 12 0 12S29 21 29 37Z" fill="${C.lamp}"/><path d="M-29 37C-29 21 -16 12 0 12C-12 16 -19 25 -19 37Z" fill="${C.lit}"/>`,
          ` scale(${lz})`,
        );
      let sitting = "";
      if (seat) {
        const [x, y, z, g] = seat;
        sitting =
          at(x, y, fill3(STAND, C.under) + stool(C), ` scale(${z})`) +
          at(
            x + 42 * z,
            y - 3 * z,
            whole(() => gloves(C)),
            ` scale(${-g} ${g})`,
          );
      }
      const shoes = [C.you, C.bank, C.his].map((c, i) => pair(...row[i], c, i === 1, C)).join("");
      const near =
        fill3(poly([...under, [-4, h + 4], [-4, y1]]), C.under) +
        fill3(poly(box(leg[0], y2, leg[1], h)), C.leg) +
        fill3(poly(box(-4, y2, x2 + 4, thick)), C.edge) +
        fill3(
          poly([
            [-4, y1],
            [x1, y1],
            [x2, y2],
            [-4, y2],
          ]),
          C.top,
        );
      const shadows = glasses
        .map(([x, y, z], i) =>
          at(
            x,
            y,
            fill3(FALL, C.topCast) +
              fill3(i === 1 ? DEEP : SIP, C.through) +
              (i === 1
                ? oval(1, 0, 29, 7.6, C.wet) + line("M-24 3Q-12 8.500 6 7.500", C.shine, 1)
                : ""),
            ` scale(${z})`,
          ),
        )
        .join("");
      const drinks = [0, 2, 1]
        .map((i) =>
          at(
            glasses[i][0],
            glasses[i][1],
            glass(C, [C.you, C.straw, C.his][i], [REST[0], 0, REST[1]][i]),
            ` scale(${glasses[i][2]})`,
          ),
        )
        .join("");
      return place + sitting + shoes + `<g data-part="table">${near}${shadows}${drinks}</g>`;
    };
    (own.ART ??= {}).home = {
      names: ["saturday"],
      draw: ({ format, theme }) =>
        `<svg viewBox="0 0 ${F[format].w} ${F[format].h}">${scene(format, COLOURS[theme], theme === "light")}</svg>`,
    };
  })();
  for (const n of ["saturday"]) parts[n] = own.ART.home.draw;
})({});
const f13 = (v) => +v.toFixed(1);
const fill4 = (d, c) => `<path d="${d}" fill="${c}"/>`;
const join3 = (N) => N.map(f13).join(" ").replace(/ -/g, "-");
const stroke3 = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f13(w)}"/>`;
const rect3 = (x, y, w, h, c, r) =>
  `<rect x="${f13(x)}" y="${f13(y)}" width="${f13(w)}" height="${f13(h)}"${r ? ` rx="${f13(r)}"` : ""} fill="${c}"/>`;
const oval3 = (x, y, rx, ry, c) =>
  `<ellipse cx="${f13(x)}" cy="${f13(y)}" rx="${f13(rx)}" ry="${f13(ry)}" fill="${c}"/>`;
const at3 = (x, y, html, more = "") =>
  `<g transform="translate(${f13(x)} ${f13(y)})${more}">${html}</g>`;
// a smooth line through points. Each next piece goes on straight, so "S" is enough
const curve3 = (P, closed) => {
  const n = P.length,
    p = (i) => (closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]);
  let d = "";
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = p(i - 1),
      b = p(i),
      c = p(i + 1),
      e = p(i + 2);
    d +=
      (i ? "S" : `C${join3([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} `) +
      join3([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, ...c]);
  }
  return d;
};
// a flat surface that cuts off what lies on it
const plane3 = (x, y, w, h, base, html) =>
  `<svg x="${f13(x)}" y="${f13(y)}" width="${f13(w)}" height="${f13(h)}" viewBox="${f13(x)} ${f13(y)} ${f13(w)} ${f13(h)}">${rect3(x, y, w, h, base)}${html}</svg>`;
const poly2 = (P) => `M${P.map(join3).join("L")}Z`;
const plaster3 = (C) =>
  fill4("M3-91C8-88 14-78 16-67C11-71 4-82 3-91Z", C.u) +
  at3(
    9,
    -79,
    rect3(-15, -5.5, 30, 11, C.tape, 5.5) + rect3(-5.5, -5.5, 11, 11, C.tapeIn),
    " rotate(-18)",
  );
// the heavy bag, long and slim. 0 0 is where its chain is fixed to the beam. Its lower end is closed and rounded
const bag = (C) =>
  rect3(-5, -6.5, 10, 8, C.lit, 1.5) +
  stroke3("M0 0V7", C.strap, 1.6) +
  stroke3("M0 11L-7.500 27M0 11L7.500 27M0 11L-2.500 25M0 11L2.500 25", C.strap, 1.5) +
  `<circle cy="9" r="2.200" fill="none" stroke="${C.strap}" stroke-width="1.300"/>` +
  fill4("M-9 27Q0 23 9 27V97Q9 105 0 105T-9 97Z", C.bag) +
  fill4("M-9 95Q0 98 9 95V97Q9 105 0 105T-9 97Z", C.end) +
  fill4("M-9 27Q-7 26-5 25.500V103Q-9 101-9 97Z", C.bagL) +
  fill4("M3.500 25.300Q7 26 9 27V97Q9 103 3.500 104.500Z", C.bagD) +
  fill4("M3.500 96.300Q7 96 9 95V97Q9 103 3.500 104.500Z", C.endD) +
  stroke3("M-9 95Q0 98 9 95", C.bagD, 1) +
  fill4("M-9.400 26.500Q0 22 9.400 26.500V33Q0 29-9.400 33Z", C.strap) +
  fill4("M-9.300 65Q0 67 9.300 65V77Q0 79-9.300 77Z", C.patch) +
  fill4("M3.500 66Q7 66 9.300 65V77Q7 78 3.500 78Z", C.patchD);
// a clear bag of ice, tied with a rubber band. It rests in the dip between thumb and fist and sags a little on both sides. Its knot is on top
const block = (C, x, y, turn) =>
  at3(
    x,
    y,
    fill4("M-7-3L0-6.500L7.500-4L7 4L1 7.500L-6.500 5Z", C.iceS) +
      fill4("M1-.5L7.500-4L7 4L1 7.500Z", C.iceD) +
      fill4("M-7-3L0-6.500L7.500-4L1-.5Z", C.iceL),
    ` rotate(${turn})`,
  );
const blob3 = (P) => `M${join3(P[0])}${curve3(P, true)}Z`;
// a crescent: along the first line, and back along the second
const moon3 = (P, Q) => `M${join3(P[0])}${curve3(P)}L${join3(Q[0])}${curve3(Q)}Z`;
// one large banana leaf along its bent rib, torn by the wind. tears: how far along
const leaf = (C, a, m, b, W, tears) => {
  const q = (t) => [0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * m[i] + t * t * b[i]),
    n = (t) => {
      const x = 2 * (1 - t) * (m[0] - a[0]) + 2 * t * (b[0] - m[0]),
        y = 2 * (1 - t) * (m[1] - a[1]) + 2 * t * (b[1] - m[1]),
        l = Math.hypot(x, y);
      return [-y / l, x / l];
    },
    wide = (t) => W * Math.sin(Math.PI * t ** 0.8) ** 0.45;
  const at = (t, u) => {
    const p = q(t),
      v = n(t);
    return [p[0] + v[0] * wide(t) * u, p[1] + v[1] * wide(t) * u];
  };
  const half = (u, cuts) => {
    let d = `M${join3(a)}`,
      from = 0;
    for (const c of [...cuts, 1]) {
      const P = [0, 0.25, 0.5, 0.75, 1].map((i) => at(from + (c - from) * i, u));
      d += `L${join3(P[0])}${curve3(P)}`;
      if (c < 1) d += `L${join3(at(c - 0.05, u * 0.35))}`;
      from = c + 0.012;
    }
    return d;
  };
  const rib = [0, 0.25, 0.5, 0.75, 1].map(q),
    back = (u, c) =>
      fill4(
        `${half(u, c)}${curve3(rib.slice().toReversed()).replace("C", `L${join3(b)}C`)}Z`,
        u < 0 ? C.leaf : C.leafD,
      );
  return back(-1, tears[0]) + back(1, tears[1]) + stroke3(`M${join3(a)}${curve3(rib)}`, C.rib, 2);
};
const ice3 = (C) =>
  fill4("M58-27L74-33Q88-38 97-29T107-20L110-25L104-38L98-46H62Z", C.shadeD) +
  at3(
    85,
    -75,
    fill4("M-5 4L-12-9L-5-7L-1-14L4-8L11-11L5 4Z", C.ice) +
      fill4("M1 4L-1-14L4-8L11-11L5 4Z", C.iceD),
    " rotate(5)",
  ) +
  fill4(
    blob3([
      [60, -32],
      [54, -43],
      [57, -57],
      [67, -67],
      [80, -73],
      [92, -73],
      [105, -66],
      [115, -55],
      [118, -41],
      [113, -29],
      [104, -31],
      [93, -39],
      [82, -39],
      [71, -30],
    ]),
    C.ice,
  ) +
  fill4(
    moon3(
      [
        [92, -73],
        [105, -66],
        [115, -55],
        [118, -41],
        [113, -29],
        [104, -31],
        [93, -39],
        [82, -39],
        [71, -30],
        [60, -32],
      ],
      [
        [60, -32],
        [70, -37],
        [82, -45],
        [95, -44],
        [106, -39],
        [110, -48],
        [104, -60],
        [92, -73],
      ],
    ),
    C.iceD,
  ) +
  block(C, 69, -51, -12) +
  block(C, 86, -58, 9) +
  block(C, 101, -49, -6) +
  at3(85, -75, rect3(-7, 1, 14, 5, C.tie, 2), " rotate(5)");
((own) => {
  // After Golf's first class in an open gym, seen from the mat where he lies: his gloves have given up too, one has slumped over the other, and a bag of ice cools them.
  // By day the sun comes in low from the open side, behind on the left. In the evening it is the lamp on the beam, in the two tones of the gecko's lamp.
  (() => {
    // his gloves, the same as on the sill of his window: the right one seen from its thumb, the left one with its palm and its open lacing
    const R = blob3([
        [-9, -15],
        [-15, -25],
        [-19, -40],
        [-23, -60],
        [-30, -78],
        [-31, -95],
        [-22, -108],
        [-4, -113],
        [14, -111],
        [29, -98],
        [33, -75],
        [29, -54],
        [22, -36],
        [16, -25],
        [9, -15],
      ]),
      RT = blob3([
        [-13, -24],
        [-26, -28],
        [-38, -39],
        [-45, -54],
        [-46, -68],
        [-39, -76],
        [-28, -73],
        [-18, -63],
        [-8, -49],
        [-5, -36],
      ]),
      RC = "M-24 0Q0 6 24 0L18.500-26H-18Z";
    const L = blob3([
        [16, -9],
        [25, -15],
        [44, -22],
        [62, -30],
        [74, -42],
        [90, -46],
        [104, -38],
        [112, -20],
        [113, 2],
        [106, 20],
        [92, 30],
        [76, 32],
        [56, 28],
        [38, 21],
        [25, 15],
        [16, 9],
      ]),
      LT = blob3([
        [21, -12],
        [27, -22],
        [40, -32],
        [56, -38],
        [71, -37],
        [78, -29],
        [73, -20],
        [62, -14],
        [48, -9],
        [34, -5],
      ]),
      LC = "M0-17L25-15.500V15.500L0 17Z";
    // it lies with its cuff on the mat and is soft in the wrist, 0 0. So its light is turned too: it comes from the left
    const slumped = (C) =>
      `<g transform="rotate(${POSE.lean}) translate(0 20)">${
        fill4(R, C.b) +
        fill4(
          moon3(
            [
              [15, -20],
              [29, -54],
              [33, -75],
              [29, -98],
              [14, -111],
              [-4, -113],
            ],
            [
              [-4, -113],
              [12, -104],
              [21, -91],
              [21, -74],
              [17, -54],
              [9, -22],
            ],
          ) +
            moon3(
              [
                [-10, -30],
                [2, -38],
                [2, -53],
                [-11, -72],
                [-31, -87],
              ],
              [
                [-30, -78],
                [-10, -30],
              ],
            ),
          C.d,
        ) +
        fill4(
          moon3(
            [
              [-28, -82],
              [-30, -95],
              [-22, -107],
              [-10, -111],
            ],
            [
              [-13, -104],
              [-20, -98],
              [-22, -86],
            ],
          ),
          C.l,
        ) +
        fill4(
          moon3(
            [
              [-8, -33],
              [-2, -42],
              [-13, -65],
              [-33, -77],
            ],
            [
              [-30, -72],
              [-8, -46],
              [-8, -33],
            ],
          ),
          C.u,
        ) +
        plaster3(C) +
        fill4(RT, C.b) +
        fill4(
          moon3(
            [
              [-33, -75],
              [-18, -63],
              [-8, -49],
              [-5, -36],
              [-13, -24],
            ],
            [
              [-14, -36],
              [-17, -49],
              [-25, -62],
              [-33, -75],
            ],
          ),
          C.d,
        ) +
        fill4(
          moon3(
            [
              [-35, -40],
              [-43, -54],
              [-44, -67],
              [-38, -74],
            ],
            [
              [-35, -66],
              [-36, -54],
              [-35, -40],
            ],
          ),
          C.l,
        )
      }</g>${fill4("M38-11L4 6L-4 18L6 19.500Q26 17 46-2Z", C.d)}<g transform="rotate(${POSE.cuff}) translate(0 20)">${
        fill4(RC, C.b) +
        fill4("M24 0L18.500-26Q17-12 9 1Q17 1.500 24 0Z", C.d) +
        stroke3("M-18-26Q0-22 18.500-26", C.d, 1.5) +
        fill4("M-24-4.500Q0 1.500 24-4.500L24.800 0Q0 6.500-24.800 0Z", C.lace) +
        fill4("M9-1.900Q16.500-2.600 24-4.500L24.800 0Q17 2.100 9 2.800Z", C.laceShade) +
        fill4("M-14.500 1.500L-7 2.500L-8-25L-12.500-25.500Z", C.u) +
        stroke3(
          "M-18.500-9.500L-4.500-14L-17.500-18.500L-5-23L-15.500-26.500M-3.500-10L-18-14.500L-4.500-18.500L-16.500-23L-6-26",
          C.lace,
          1.7,
        )
      }</g>`;
    const lying = (C, day) =>
      fill4(L, C.b) +
      fill4(
        moon3(
          [
            [25, 15],
            [38, 21],
            [56, 28],
            [76, 32],
            [92, 30],
            [106, 20],
            [113, 2],
            [112, -20],
            [104, -38],
          ],
          [
            [104, -38],
            [103, -14],
            [101, 6],
            [91, 18],
            [72, 21],
            [46, 14],
            [26, 8],
          ],
        ) +
          moon3(
            [
              [28, 0],
              [48, 1],
              [68, -5],
              [84, -16],
              [84, -38],
            ],
            [
              [72, -24],
              [28, 0],
            ],
          ),
        C.d,
      ) +
      stroke3("M78 32Q63 12 73-8", C.u, 1.7) +
      fill4(
        moon3(
          [
            [32, -4],
            [50, -4],
            [67, -10],
            [80, -20],
            [82, -32],
            [76, -42],
          ],
          [
            [72, -34],
            [70, -20],
            [32, -4],
          ],
        ),
        C.u,
      ) +
      fill4(LT, C.b) +
      fill4(
        day
          ? moon3(
              [
                [29, -21],
                [41, -30],
                [56, -35.5],
                [70, -35],
              ],
              [
                [56, -28],
                [29, -21],
              ],
            )
          : moon3(
              [
                [31, -21],
                [43, -30],
                [57, -35],
                [69, -34],
              ],
              [
                [57, -31.5],
                [44, -26.5],
                [31, -21],
              ],
            ) +
              moon3(
                [
                  [84, -41],
                  [91, -42],
                  [102, -35],
                  [108, -21],
                ],
                [
                  [100, -31.5],
                  [91, -38],
                  [84, -41],
                ],
              ),
        C.l,
      ) +
      fill4(LC, C.b) +
      fill4("M0 17L25 15.500Q12 14 0 8Z", C.d) +
      stroke3("M25-15.500Q22 0 25 15.500", C.d, 1.5) +
      fill4("M0-17.600L7.500-17A8 17 0 0 1 7.500 17L0 17.600Z", C.lace) +
      fill4("M0 17.600L7.500 17A8 17 0 0 0 14.800 6L0 5Z", C.laceShade) +
      oval3(0, 0, 8.4, 17.6, C.lace) +
      oval3(-0.4, 0, 6.6, 15.4, C.u) +
      fill4("M4-3Q30-3 60 4Q30 11 4 9Z", C.u) +
      stroke3("M19-4L27 10L35-3L43 9L51-1M19 10L27-4L35 10L43-2L51 8", C.lace, 1.8);

    const COLOURS = {
      light: {
        sky: "#edf5d6",
        leaf: "#a5d17d",
        leafD: "#86bd66",
        rib: "#d3e9ad",
        wall: "#a9d4c8",
        cap: "#dff1ee",
        tin: "#82b2a8",
        tinD: "#79aaa1",
        beam: "#2d607e",
        beamL: "#4a86a0",
        mat: "#4f95a3",
        sun: "#b4ddcb",
        cast: "#40849a",
        bag: "#5f9ea6",
        bagL: "#8cc0bd",
        bagD: "#47808e",
        end: "#70adb2",
        endD: "#57909c",
        patch: "#f4ecd0",
        patchD: "#cfc6a4",
        strap: "#2d4f74",
        lamp: "#2d4f74",
        lit: "#4a7099",
        glow: "#8fb2c4",
        bulb: "#eaf5f2",
        b: "#e0523f",
        l: "#f67c62",
        d: "#bd3d3b",
        shadeB: "#c9443c",
        shadeL: "#e0614d",
        shadeD: "#a5333a",
        u: "#85263a",
        lace: "#fbf1d6",
        laceShade: "#d8c195",
        tape: "#f6cda6",
        tapeIn: "#e0a984",
        ice: "#b9e0ec",
        iceS: "#dff2f7",
        iceL: "#ffffff",
        iceD: "#8ac0d4",
        tie: "#ffd76a",
      },
      dark: {
        sky: "#173e55",
        l1: "#22586a",
        l2: "#4b8480",
        leaf: "#2a6d54",
        leafD: "#1f5a49",
        rib: "#3c8062",
        wall: "#1f5060",
        wall1: "#2f6a75",
        wall2: "#5b9489",
        cap: "#33697a",
        cap1: "#427f8a",
        cap2: "#73a99b",
        tin: "#1b4650",
        tinD: "#19424c",
        beam: "#0f2c40",
        beamL: "#1f4a61",
        mat: "#164053",
        mat1: "#245a68",
        mat2: "#4b8c80",
        cast: "#0c2a3a",
        bag: "#35707e",
        bagL: "#5b97a0",
        bagD: "#265363",
        end: "#3f7d8a",
        endD: "#2e5f6f",
        patch: "#d9cfae",
        patchD: "#8f8a72",
        strap: "#0c2236",
        lamp: "#0f2639",
        lit: "#214763",
        glow: "#ffe08f",
        bulb: "#fffbe6",
        b: "#e0523f",
        l: "#f67c62",
        d: "#b03639",
        shadeB: "#c0403b",
        shadeL: "#d95b49",
        shadeD: "#962d37",
        u: "#702236",
        lace: "#f3e6c4",
        laceShade: "#bda67b",
        tape: "#e3b792",
        tapeIn: "#c18d6d",
        ice: "#9fccda",
        iceS: "#cfe6ea",
        iceL: "#eef8f8",
        iceD: "#70a9bd",
        tie: "#e9c874",
      },
    };

    // floor: where the mat begins, behind it a low wall, and above that it is open
    const TILT = (16 * Math.PI) / 180;
    const scene =
      ({
        w,
        h,
        k,
        floor,
        near,
        far,
        hang,
        pair: [gx, gy, gk],
        lamp: [lx, ly, lk = 1],
        pool,
        leaves,
        over,
        field,
      }) =>
      (C, day) => {
        const top = floor - 15 * k,
          m = k * lk,
          S = ` scale(${gk})`;
        // the two tones of the lamp, as on the gecko's wall: one straight cone from the edge of the lamp down to its field on the mat. Sky, wall and mat each show their part of it
        const cone = (r, [x1, x2, ry]) =>
          `M${join3([lx - r * m * Math.cos(TILT), ly + r * m * Math.sin(TILT)])}L${join3([x1, pool[0]])}A${join3([(x2 - x1) / 2, ry])} 0 0 0 ${join3([x2, pool[0]])}L${join3([lx + r * m * Math.cos(TILT), ly - r * m * Math.sin(TILT)])}Z`;
        const light = (c1, c2) =>
          day ? "" : fill4(cone(16, pool[1]), c1) + fill4(cone(11, pool[2]), c2);
        let s =
          rect3(0, 0, w, h, C.sky) + light(C.l1, C.l2) + leaves.map((v) => leaf(C, ...v)).join("");
        s +=
          plane3(0, top, w, 15 * k, C.wall, light(C.wall1, C.wall2)) +
          plane3(0, top - 2 * k, w, 3 * k, C.cap, light(C.cap1, C.cap2));
        s +=
          plane3(
            0,
            floor,
            w,
            h - floor,
            C.mat,
            day ? fill4(poly2(field), C.sun) : light(C.mat1, C.mat2),
          ) + (over ? leaf(C, ...over) : "");
        // the tin roof from below, on two steel beams
        const tin =
          "M-10 0" +
          `h${f13(6 * k)}l${f13(-9 * k)} ${far}h${f13(-6 * k)}zm${f13(12 * k)} 0`.repeat(
            Math.ceil((w + 20) / 12 / k),
          );
        s +=
          rect3(0, 0, w, far, C.tin) +
          fill4(tin, C.tinD) +
          rect3(0, near, w, 9 * k, C.beam) +
          rect3(0, near + 9 * k, w, 2.5 * k, C.beamL) +
          rect3(0, far, w, 5 * k, C.beam);
        s +=
          oval3(hang + 9 * k, floor + 12 * k, 15 * k, 3 * k, C.cast) +
          at3(
            hang,
            far + 5 * k,
            `<g data-part="bag">${bag(C)}</g>`,
            ` scale(${f13(k * 100 * 0.83) / 100}) rotate(-3)`,
          );
        // the lamp is turned a little to the gloves, and we look into its shade
        const px = lx - 13 * m * Math.sin(TILT),
          py = ly - 13 * m * Math.cos(TILT);
        s +=
          rect3(px - m, near + 9 * k, 2 * m, py - near - 9 * k + m, C.lamp) +
          oval3(px, py - m, 3.2 * m, 3.2 * m, C.lit) +
          at3(
            lx,
            ly,
            fill4("M-17 0C-17-17 17-17 17 0Z", C.lamp) +
              fill4("M-17 0C-17-9-9-13 0-13Q-9-9-10 0Z", C.lit) +
              oval3(0, 0, 17, 4.5, C.lit) +
              oval3(0, 0.5, 14.5, 3.4, C.glow) +
              oval3(0, 0.8, 6, 2.5, C.bulb),
            ` scale(${f13(m * 100) / 100}) rotate(-16)`,
          );
        // his gloves and their shadow on the mat. The right one has slumped over the cuff of the left one, which lies in its shade, so the two stay apart in a small picture
        s += at3(
          gx,
          gy,
          fill4(
            blob3([
              [-9, 35],
              [6, 40],
              [60, 39],
              [120, 40],
              [162, 39],
              [192, 32],
              [203, 22],
              [190, 11],
              [150, 4],
              [60, 4],
              [8, 27],
            ]),
            C.cast,
          ) +
            `<g data-part="gloves"><g transform="translate(${POSE.left}) rotate(-3)">${lying({ ...C, b: C.shadeB, l: C.shadeL, d: C.shadeD }, 1)}${fill4("M24-20L18-8L-6 8L-3 13.500Q20 6 29-5Q35-14 35-28Z", C.shadeD)}<g data-part="ice">${ice3(C)}</g></g><g transform="translate(${POSE.right})">${slumped(C)}</g></g>`,
          S,
        );
        return `<svg viewBox="0 0 ${w} ${h}">${s}</svg>`;
      };
    // where the two gloves and the ice lie
    const POSE = { left: "71 4", right: "19 17", lean: 48, cuff: 94 };
    const SCENE = {
      tile: scene({
        w: 164,
        h: 112,
        k: 0.68,
        floor: 80,
        near: 3,
        far: 20,
        hang: 142,
        pair: [13, 82, 0.61],
        lamp: [20, 31, 0.7],
        pool: [97, [0, 140, 16], [11, 126, 8]],
        field: [
          [20, 80],
          [130, 80],
          [230, 112],
          [70, 112],
        ],
        leaves: [[[-12, 92], [0, 46], [34, 44], 11, [[0.5], [0.35, 0.7]]]],
      }),
      wide: scene({
        w: 342,
        h: 168,
        k: 1,
        floor: 120,
        near: 5,
        far: 30,
        hang: 310,
        pair: [99, 122, 0.93],
        lamp: [88, 46],
        pool: [143, [44, 300, 25], [70, 276, 14.5]],
        field: [
          [60, 120],
          [270, 120],
          [440, 168],
          [150, 168],
        ],
        leaves: [
          [
            [-4, 134],
            [0, 62],
            [60, 60],
            17,
            [
              [0.4, 0.72],
              [0.3, 0.55, 0.8],
            ],
          ],
          [[-20, 128], [-22, 54], [22, 44], 15, [[0.5], [0.6]]],
        ],
        over: [[-10, 104], [44, 76], [70, 120], 11, [[0.45], [0.35, 0.7]]],
      }),
    };
    (own.ART ??= {}).home = {
      names: ["boxing"],
      draw: ({ format, theme }) => SCENE[format](COLOURS[theme], theme === "light"),
    };
  })();
  for (const n of ["boxing"]) parts[n] = own.ART.home.draw;
})({});
export default {
  names: ["door", "air-con", "saturday", "boxing"],
  draw: (o) => parts[o.name](o),
};
