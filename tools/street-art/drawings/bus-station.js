// The bus station at the end of a working day, as a tile of 164 x 112. One stands on the platform and looks across the road.
// The sky, the road and the kerb are those of the red light in ride.js, because it is the same city at the same hour.
// Without the bus it is the picture, and the bus is a file of its own that lies over it. So whatever stands in front of the bus is drawn there once more: inFront().

const COLOURS = {
  light: {
    sky: "#ffe6b4",
    sky1: "#ffd29c",
    sky2: "#ffc08f",
    sun: "#fff8dc",
    far: "#e3a893",
    near: "#c98f86",
    road: "#b8a3b6",
    road1: "#a791a8",
    line: "#f7ead9",
    kerb: "#fff3d2",
    kerbY: "#ffd65c",
    walk: "#eccfa9",
    tile: "#dab993",
    lit: "#f9e2bd",
    shade: "#7a5f83",
    roof: "#3f9a92",
    roof1: "#5cb3a8",
    roof2: "#2a6f72",
    post: "#f5ead6",
    post1: "#cdbcae",
    post2: "#2a6f72",
    lamp: "#2b3a5c",
    lamp1: "#4d6188",
    bulb: "#d9e4e6",
    clock: "#fffdf4",
    ink: "#2b3a5c",
    st: "#4a9ad8",
    st2: "#2f74b5",
    st3: "#86c4ef",
    leg: "#5d7390",
    cool: "#f0705a",
    cool1: "#c9492f",
    cool2: "#fff3da",
    cool3: "#e5cfa8",
    rim: "#fbd3c8",
    ice: "#ffffff",
    ice1: "#d8eef5",
    ice2: "#b4d9e6",
    clear: "#e6f6fa",
    water: "#b5deec",
    cap: "#4a9ad8",
    label: "#ffffff",
    red: "#d9483e",
    hi: "#f0705a",
    lo: "#b5373a",
    cream: "#fff3da",
    creamlo: "#e5cfa8",
    band: "#4aa57c",
    win: "#35466e",
    pane: "#d8ebe8",
    tyre: "#2b3c5c",
    hub: "#cfd6d6",
    tea: "#f58d3c",
    bag: "#fdeede",
    seat: "#5aa5b0",
    amber: "#ffb13d",
    rail: "#e8eef0",
    step: "#8d769c",
  },
  dark: {
    sky: "#1f3d5e",
    sky1: "#2f4f6e",
    sky2: "#d98b6a",
    sun: "",
    glow: "#ffe9b4",
    far: "#1b3553",
    near: "#142b45",
    road: "#24465a",
    road1: "#1b394d",
    line: "#7f9ba2",
    kerb: "#a9b3a4",
    kerbY: "#d5ad55",
    walk: "#4f7a82",
    tile: "#3f6672",
    lit: "#86a08c",
    shade: "#0c2233",
    roof: "#1c5f66",
    roof1: "#2a7a7c",
    roof2: "#123f48",
    post: "#c9c0ae",
    post1: "#8b8a90",
    post2: "#1c5f66",
    lamp: "#0e1a31",
    lamp1: "#33507a",
    bulb: "#fff6d8",
    clock: "#fff6e0",
    ink: "#14213c",
    st: "#3f86c6",
    st2: "#2a6098",
    st3: "#9ad0f4",
    leg: "#86a0b4",
    cool: "#e0634e",
    cool1: "#a83f35",
    cool2: "#f2dfc0",
    cool3: "#c9a98a",
    rim: "#f2bfae",
    ice: "#eef8fb",
    ice1: "#bfe0ea",
    ice2: "#8fbccb",
    clear: "#d5ecf2",
    water: "#9ccfe0",
    cap: "#58aee4",
    label: "#f4fafb",
    red: "#c8433a",
    hi: "#e2664f",
    lo: "#8f2c36",
    cream: "#f2dcb4",
    creamlo: "#b8946e",
    band: "#3a8a6b",
    win: "#ffd873",
    pane: "#ffebb0",
    tyre: "#18223c",
    hub: "#9ea4b0",
    tea: "#dd6426",
    bag: "#fff3e0",
    seat: "#a8574a",
    amber: "#ffe9a0",
    rail: "#8c6c56",
    step: "#8c6c56",
  },
};

const P = (d, fill, more = "") => `<path d="${d}" fill="${fill}"${more}/>`;
const B = (x, y, w, h, fill) => P(`M${x} ${y}h${w}v${h}h${-w}Z`, fill);
const L = (d, stroke, w) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`;
const O = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const at = (x, y, html, more = "") => `<g transform="translate(${x} ${y})${more}">${html}</g>`;
const part = (name, x, y, html) => at(x, y, `<g data-part="${name}">${html}</g>`);
const shadow = (d, C) => P(d, C.shade, ' opacity=".28"');

// what one buys at the cook's stall, too: a small bottle of plain water. 0 0 is the middle of its foot
const bottle = (C, x, y) =>
  at(
    x,
    y,
    P(
      "M-3.600 0V-13Q-3.600 -16.500 -1.700 -18.500V-21H1.700V-18.500Q3.600 -16.500 3.600 -13V0Z",
      C.clear,
    ) +
      P("M-3.600 0V-13.500Q0 -12 3.600 -13.500V0Z", C.water) +
      B(-3.6, -10.5, 7.2, 5, C.label) +
      P("M-2.700 -13.500H-1.500V0H-2.700Z", C.clear) +
      B(-2.1, -23.6, 4.2, 3.2, C.cap),
  );
// a lump of ice
const lump = (C, x, y, turn) =>
  at(
    x,
    y,
    P("M-4 -3.500H4V4H-4Z", C.ice1) +
      P("M-4 -3.500H4L2 -1.500H-4Z", C.ice) +
      P("M4 -3.500V4H2V-1.500Z", C.ice2),
    ` rotate(${turn})`,
  );

// in the evening the lamp shines on the bench, and on the bus behind it
const cone = (d, C) => (C.sun ? "" : P(d, C.glow, ' opacity=".2"'));

const inFront = (C) => {
  const post =
    P("M107 9H112V89H107Z", C.post) +
    P("M110 9H112V89H110Z", C.post1) +
    P("M106.500 66H112.500V89H106.500Z", C.post2) +
    P("M104.500 87H114.500V91H104.500Z", C.roof2);
  const clock =
    L("M107 22H101", C.lamp, 1.6) +
    O(96.5, 22, 7.2, C.lamp) +
    O(96.5, 22, 5.9, C.clock) +
    part("clock", 96.5, 22, L("M-.5 .3L3.900 -2.300", C.ink, 1) + L("M0 -.4L.4 3.400", C.ink, 1.2));
  const lamp =
    L("M58 6V12", C.lamp, 1.2) +
    P("M55 19H61Q61 22 58 22T55 19Z", C.bulb) +
    P("M49 19.500C49 14 53 11.500 58 11.500S67 14 67 19.500Z", C.lamp) +
    P("M49 19.500C49 14 53 11.500 58 11.500C54.500 13 52.500 15.500 52.500 19.500Z", C.lamp1);
  const seller =
    [
      [126, 79],
      [135, 77.5],
      [144.5, 79],
      [153.5, 77.5],
    ]
      .map((b) => bottle(C, ...b))
      .join("") +
    lump(C, 121, 78, -12) +
    lump(C, 130.5, 79, 16) +
    lump(C, 140, 78.5, -20) +
    lump(C, 149, 79.5, 9) +
    lump(C, 158, 78, -8) +
    P("M117 82H163L160.500 107H119.500Z", C.cool) +
    P("M149 82H163L160.500 107H147Z", C.cool1) +
    P("M117.800 89H162.300L161.500 97H118.500Z", C.cool2) +
    P("M148.500 89H162.300L161.500 97H148Z", C.cool3) +
    P("M115 80.500H165V85H115Z", C.rim);
  return post + lamp + clock + seller;
};

/** The platform without the bus, and with nothing of the driver on the bench. */
export const busStation = (theme) => {
  const C = COLOURS[theme];
  const sky =
    B(0, 0, 164, 66, C.sky) +
    B(0, 28, 164, 38, C.sky1) +
    B(0, 43, 164, 23, C.sky2) +
    (C.sun ? O(57, 46, 10, C.sun) : "");
  const far =
    P("M0 52H12V47H24V55H40V58H76V54H90V44H104V50H120V56H134V46H146V51H164V66H0Z", C.far) +
    P(
      "M0 60Q5 52 12 56Q17 49 25 55Q32 52 36 60L44 62H72Q77 55 84 58Q90 52 98 57Q105 54 110 60L128 61Q134 54 141 57Q150 52 156 57L164 56V68H0Z",
      C.near,
    );
  const road =
    B(0, 65, 164, 17, C.road) +
    B(0, 65, 164, 3, C.road1) +
    P("M4 73H26L25 75H2ZM48 73H70V75H47ZM92 73H114L115 75H92ZM136 73H158L160 75H137Z", C.line);
  const kerb =
    B(0, 80, 164, 5, C.kerb) +
    P(
      "M0 80H18V85H0ZM36 80H54V85H36ZM72 80H90V85H72ZM108 80H126V85H108ZM144 80H162V85H144Z",
      C.kerbY,
    );
  const floor =
    B(0, 85, 164, 27, C.walk) +
    (C.sun ? "" : `<ellipse cx="58" cy="100" rx="52" ry="10" fill="${C.lit}"/>`) +
    L(
      "M0 91H164M0 101H164M14 85L-4 112M47 85L37 112M80 85L78 112M113 85L119 112M146 85L160 112",
      C.tile,
      1,
    );
  const bench =
    shadow("M17 105H97L104 112H9Z", C) +
    P("M20 91H24V106H20ZM90 91H94V106H90Z", C.leg) +
    L("M21 99H93", C.leg, 1.6) +
    P("M15 84H99L101 88H13Z", C.st3) +
    B(13, 88, 88, 4.5, C.st) +
    P("M13 91H101V92.500H13ZM42 84H43.500L43 92.500H41.500ZM71 84H72.500L73 92.500H71.500Z", C.st2);
  const roof =
    B(0, 0, 164, 7, C.roof) +
    P(Array.from({ length: 14 }, (_, i) => `M${i * 12} 0h5v7h-5Z`).join(""), C.roof1) +
    B(0, 7, 164, 2.5, C.roof2);
  return (
    sky +
    far +
    road +
    kerb +
    floor +
    shadow("M119.500 106H160.500L168 112H126Z", C) +
    cone("M52 20H64L110 100H6Z", C) +
    bench +
    roof +
    inFront(C)
  );
};

// An old bus without air-conditioning, as they go to the provinces. Here one drives on the left, so its door is at the kerb and its front to the left
export const bus = (theme) => {
  const C = COLOURS[theme];
  const window = (x, w = 21) => B(x, 30, w, 18, C.win) + B(x, 30, w, 6, C.pane);
  const wheel = (x) =>
    P(`M${x - 12.5} 74.500a12.500 12.500 0 0 1 25 0Z`, C.lo) +
    O(x, 71.5, 8.5, C.tyre) +
    O(x, 71.5, 3.7, C.hub);
  const tea =
    L("M0 1V5", C.bag, 1.4) +
    P("M-3.500 4H3.500L5 12Q5 15.500 0 15.500T-5 12Z", C.bag) +
    P("M-3.900 8H3.900L4.200 12Q4 14.300 0 14.300T-4.200 12Z", C.tea);
  return (
    part(
      "bus",
      98,
      80,
      at(
        -98,
        -80,
        L("M36 24H28V33", C.tyre, 2.4) +
          P("M26.500 31H30V41H26.500Z", C.tyre) +
          P("M41 17H166V54H31L35 23Q36 17 41 17Z", C.red) +
          P("M41 17H166V22H35.300Q36.500 17 41 17Z", C.hi) +
          P("M31 54H166V76H33Q30 76 30 73Z", C.cream) +
          B(31, 69, 135, 7, C.creamlo) +
          P("M31 51H166V55H30.700Z", C.band) +
          P("M36.500 29H42V48H33.800Z", C.win) +
          P("M36.500 29H38.500L36 48H33.800Z", C.pane) +
          // the door stands open, one sees its steps
          P("M45 27H58V75H45Z", C.lo) +
          P("M46.500 28.500H56.500V75H46.500Z", C.win) +
          P("M46.500 62H56.500V66H46.500ZM48.500 69H56.500V75H48.500Z", C.step) +
          L("M54.500 40V60", C.rail, 1.2) +
          [62, 86, 114, 138, 162].map((x) => window(x)).join("") +
          P(
            "M67 42Q67 40 69 40H76Q78 40 78 42V48H67ZM119 42Q119 40 121 40H128Q130 40 130 42V48H119Z",
            C.seat,
          ) +
          B(86, 31.5, 21, 1.5, C.rail) +
          part("tea", 96.5, 32, tea) +
          wheel(97) +
          P("M30.300 60H35V66H30Z", C.amber) +
          P("M27 71.500H40V76H27Z", C.tyre),
      ),
    ) +
    cone("M52 20H64L96.200 76H31V56.500Z", C) +
    inFront(C)
  );
};
