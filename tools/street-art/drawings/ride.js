// The driver and the ride. One function draws the motorbike (bike), and each of the four places has one function for both of its cuts.

const f1 = (v) => +v.toFixed(1);
const P = (fill, d) => `<path fill="${fill}" d="${d}"/>`;
const L = (stroke, w, d, more = "") =>
  `<path fill="none" stroke="${stroke}" stroke-width="${w}" d="${d}"${more}/>`;
const O = (fill, x, y, rx, ry = rx) =>
  rx === ry
    ? `<circle fill="${fill}" cx="${f1(x)}" cy="${f1(y)}" r="${rx}"/>`
    : `<ellipse fill="${fill}" cx="${f1(x)}" cy="${f1(y)}" rx="${rx}" ry="${ry}"/>`;
const B = (fill, x, y, w, h) => P(fill, `M${x} ${y}h${w}v${h}h${-w}Z`);
const ring = (stroke, r, w, more = "") =>
  `<circle r="${r}" fill="none" stroke="${stroke}" stroke-width="${w}"${more}/>`;
const at = (x, y, html, more = "") => `<g transform="translate(${x} ${y})${more}">${html}</g>`;
// a part that can move: drawn around its own joint x y
const part = (name, x, y, html) =>
  `<g transform="translate(${x} ${y})"><g data-part="${name}"><g transform="translate(${-x} ${-y})">${html}</g></g></g>`;

export const BIKE = {
  light: {
    a: "#f07a5f",
    b: "#e2694f",
    d: "#d65d49",
    u: "#c2513f",
    p: "#ffc294",
    f: "#f99a6c",
    k: "#2b3a5c",
    k1: "#4d6188",
    k2: "#1e2947",
    s: "#e3ebee",
    s1: "#b3c3cf",
    s2: "#8499ad",
    lens: "#fffbe6",
    lens1: "#cfe3e6",
    amber: "#ffb765",
    plate: "#ffd24a",
    red: "#d64a3e",
    y: "#ffd84a",
    y1: "#fff0a6",
    y2: "#efb832",
    m: "#b9b1e2",
    m1: "#e6e1f8",
    m2: "#8d84c4",
    bag: "#eef6f2",
    tea: "#d9742f",
    ice: "#ffcf98",
    straw: "#2f9c98",
  },
  dark: {
    a: "#ec765c",
    b: "#da644c",
    d: "#c65444",
    u: "#ad463c",
    p: "#ffbd8a",
    f: "#f08c62",
    k: "#14213c",
    k1: "#33507a",
    k2: "#0c162b",
    s: "#c9d9df",
    s1: "#8fa6b8",
    s2: "#62798f",
    lens: "#fff2c4",
    lens1: "#a9c6cb",
    amber: "#e98d4a",
    plate: "#ffdb52",
    red: "#d64a3e",
    y: "#ffdb52",
    y1: "#ffee9f",
    y2: "#cb9a45",
    m: "#b3aadf",
    m1: "#dcd6f5",
    m2: "#7a71b4",
    bag: "#cfdcd9",
    tea: "#d9742f",
    ice: "#ffcf98",
    straw: "#2f9c98",
  },
};

const SPOKES = [12, 84, 156, 228, 300];
const wheel = (C, front) =>
  `${ring(C.k2, 24.6, 7.8, ' transform="translate(-2.6 -1)"')}${ring(C.k, 24.6, 7.8)}${ring(C.k1, 27.4, 1)}${ring(C.s1, 20, 2)}${SPOKES.map((a) => `<path transform="rotate(${a})" fill="${C.s1}" d="M-2.6 -4L-1.500 -19.500H1.500L2.600 -4Z"/>`).join("")}${front ? ring(C.s2, 9.5, 2.2) : ""}${O(C.s2, 0, 0, 5)}${O(C.s, 0, 0, 2.2)}`;

// his helmet stands on y = 16 and looks to the left. rim: the colour of a lamp in front of it
export const helmet = (C, strap = 1, rim = "") =>
  P(C.k2, "M-15 0C-17 6 -15 11 -12 14L1 14.500C-3 9 -3 4 -2 0C-7 -5 -12 -4 -15 0Z") +
  P(C.y2, "M-15.500 -1C-18 6 -17 12 -13 15L-10.500 13.500C-13 9 -13.500 4 -12.500 -1Z") +
  P(C.k1, "M-4.500 1C-5.500 6 -4.500 11 -1 14.500L2 14C-1.500 9 -2 5 -1.500 1Z") +
  P(
    C.y,
    "M-16 0C-17 -11 -8 -18 3 -18C14 -18 19 -9 19 1C19 7 18 11 16 14C11 16.500 5 16.500 0 15C-3 10 -3.500 5 -2 1C-7 -4.500 -12 -4 -16 0Z",
  ) +
  P(
    C.y2,
    "M19 1C19 7 18 11 16 14C11 16.500 5 16.500 0 15L-1.500 11.500C6 13 12 9 14 -1C14.800 -6 14 -11 12 -14.500C17 -11 19 -5 19 1Z",
  ) +
  P(
    C.y1,
    "M-12.500 -6.500C-11 -12 -5 -15.500 1.500 -15.500C-3 -13 -6 -10 -7 -5.800C-9 -6.800 -11 -7 -12.500 -6.500Z",
  ) +
  L(C.k, 1.8, "M-16 .6C-12 -4 -7 -4.500 -2 1C-3.500 5 -3 10 0 15C5 16.500 11 16.500 16 14") +
  (strap
    ? L(C.k, 2, "M1 15C0 21 2 25 5 28") + P(C.s1, "M3 25L6.500 23.500L8.500 28L5 29.500Z")
    : "") +
  (rim ? L(rim, 1.3, "M-15.600 -3C-15 -12 -7 -17.400 3 -17.400") : "");

// your helmet: another shape, turned towards us
const yours = (C) =>
  P(
    C.m2,
    "M-17 1C-18 -10 -9 -18 1 -18C12 -18 19 -10 19 0C19 7 18 11 16 15L8 16C-2 17 -9 16 -13 14C-16 10 -17 6 -17 1Z",
  ) +
  P(
    C.m,
    "M-17 1C-18 -10 -9 -18 1 -18C8 -18 13 -12 14 -4C15 3 13 10 10 15.500L8 16C-2 17 -9 16 -13 14C-16 10 -17 6 -17 1Z",
  ) +
  P(
    C.m1,
    "M-7 -16C-4 -17.500 -1 -18 2 -18C4 -14 5 -10 5.500 -5.500C2 -7 -3 -7.300 -7 -6.800C-8 -10 -8 -13 -7 -16Z",
  ) +
  P(
    C.k,
    "M-15.500 1C-14 -4.500 -9 -7 -3 -7C4 -7 9 -4 9.500 2C10 7 9.500 12 8 16C-2 17 -9 16 -13 14C-15.500 10 -16.500 5 -15.500 1Z",
  ) +
  P(C.k1, "M5 -2C7 3 7 10 5.500 16.200L8 16C9.500 12 10 7 9.500 2C9 -.5 7.500 -2.500 5 -4Z") +
  P(
    C.s2,
    "M-13 2C-11 -3 -6 -4.500 -1 -4C4 -3 5 2 4.500 7C4 10 3.500 13 3 16C-3 16.500 -8 16 -11 14C-13 10 -14 6 -13 2Z",
  ) +
  P(C.s1, "M-8.500 -3L-3.500 -4.200L-9.500 14.800L-11 14C-12 12 -12.800 10 -13.200 8Z") +
  L(C.k, 2, "M6 16C7 21 5 25 2 28") +
  P(C.s1, "M-1 27L2.500 24.500L5 29L1.500 31Z");

// iced tea in a bag, as one buys it at every corner. It hangs at 0 0
const bag = (C) =>
  `${L(C.s, 1.1, "M-2 3L0 -2L3 3")}${P(C.bag, "M-3 2L4 2C4 6 8 8 8.500 13C9 20 8 26 6 28L-5 28C-7 26 -8 20 -7.500 13C-7 8 -3 6 -3 2Z")}${P(C.tea, "M-7.500 12C-3 11 3 13 8.500 12C9 20 8 26 6 28L-5 28C-7 26 -8 20 -7.500 12Z")}${P(C.ice, "M-5.500 13L-1 12.200L0 16.500L-4.500 17.500ZM1.500 14L6 13L7 17.500L2.500 18.500ZM-3.500 19.500L1 19L1.500 23.500L-3 24Z")}${L(C.straw, 1.8, "M1.500 15L4.500 -3.500L8.500 -5.500")}${L(C.red, 1.6, "M-3.500 3.500H4.500")}`;

// the front of the basket, in the centimetres of the motorbike
export const wires = (C) =>
  L(
    C.k,
    1,
    "M-23 -95L-16 -70M-17 -94L-11 -69M-11 -93L-6 -68.500M-4 -92L-2 -68M8 -92L6 -68.500M13 -93L10 -70M-27 -89L3 -84L17 -88M-25 -82L2 -77L16 -81M-23 -76L2 -71.500L15 -75",
  ) +
  P(C.k, "M-30 -98L3 -93L19 -97V-94L3 -89.800L-29.500 -94.800Z") +
  L(C.k, 1.5, "M3 -91L1 -67M-29 -96L-21 -71L1 -67L14 -71L18 -95");

// The motorbike. 1 unit = 1 cm, it looks to the left, the ground is y = 0, the front axle is at 0 -28.5 and the back one at 123 -28.5.
//   show   what one sees: "front" (fork, wheel, mudguard, basket), "low" (engine, stand), "rear" (all behind the seat's front), "tail" (only what is behind the step)
//   off    the front wheel is off
//   hats   helmets on it: [hue, x, y, turn]. In the basket: BASKET. On the seat: SEAT, SEAT2
//   low    the mirrors are turned down, for a low roof
//   tea    the bag on its hook · sun: light on the coral, see coral() · rim: lamplight on its near edges
const BASKET = ["y", -9, -108, -6],
  SEAT = ["y", 87, -91.5, -3],
  SEAT2 = ["m", 123, -95, -7];
const bike = ({
  theme = "light",
  show = "front low rear",
  off,
  hats = [BASKET],
  tea,
  sun = "",
  rim = "",
  low: down,
} = {}) => {
  const C = BIKE[theme],
    has = (w) => show.includes(w),
    rear = has("rear") || has("tail"),
    low = has("low");
  const hat = ([hue, x, y, turn], strap) =>
    `<g transform="translate(${x} ${y})"><g data-part="helmet"><g transform="rotate(${turn}) scale(.94)">${hue === "m" ? yours(C) : helmet(C, strap, rim)}</g></g></g>`;
  const back = rear
    ? `${P(C.k, "M146 -74L158 -70C160 -61 164 -54 168 -46L163 -44C158 -52 150 -58 140 -60Z")}${P(C.plate, "M161 -63L166 -64L171 -49L166.500 -47.500Z")}${low ? L(C.k, 5, "M74 -33L123 -28.500") : ""}${part("back wheel", 123, -28.5, at(123, -28.5, wheel(C)))}` +
      P(C.k, "M104 -56C112 -62 128 -64 140 -60L146 -52C132 -60 116 -58 106 -46Z") +
      (low
        ? `${P(C.s1, "M70 -38L122 -35.500A7 7 0 0 1 122 -21.500L72 -25Z")}${P(C.s, "M70 -38L122 -35.500A7 7 0 0 1 128.500 -31C110 -31 90 -33 70 -33Z")}${O(C.s2, 122.5, -28.5, 3)}`
        : "") +
      `${L(C.s2, 2, "M113 -60L125 -33")}${L(C.s, 6.5, "M114.500 -57L124 -36", ' stroke-dasharray="2 1.3"')}`
    : "";
  const engine = low
    ? `${P(C.k2, rear ? "M44 -38L62 -46H88L92 -30L86 -17H62L50 -24Z" : "M44 -38L62 -46H101V-15H62L50 -24Z")}${P(C.k, "M64 -42H86L88 -22L82 -17H66Z")}${O(C.s2, 75, -29, 9)}${O(C.s1, 74.5, -29.5, 7.5)}` +
      (rear
        ? `${O(C.s2, 75, -29, 3)}${L(C.k, 2.4, "M58 -15L82 -14")}${P(C.k2, "M76 -16.500H90V-12.500H76Z")}${part("stand", 70, -17, L(C.k, 2.8, "M70 -17L79 -1") + P(C.k2, "M75 -2H86V0H75Z"))}`
        : "")
    : "";
  const front = has("front")
    ? `${L(C.s2, 4, "M-3 -29L9 -56")}${off ? "" : part("front wheel", 0, -28.5, at(0, -28.5, wheel(C, 1)))}${off ? P(C.u, "M-25 -40.500C-19 -50 -10 -54 0 -53L2 -50C-8 -50.500 -16 -46.500 -21.500 -38.800C-23 -39.200 -24 -40 -25 -40.500Z") : ""}${L(C.s, 4.6, "M2.500 -28L12 -51")}${L(C.s2, 1.4, "M4.400 -27.300L13.800 -50")}${O(C.s2, 2.5, -28, 3.2)}` +
      P(
        C.b,
        "M-32 -44C-28 -57 -14 -64.500 3 -64.500C16 -64.500 26 -59 31 -47L23 -46C21 -50 18 -51 15.500 -50L11 -39L2 -40L0 -53C-10 -54 -19 -50 -25 -40.500C-27 -39.500 -32 -41.500 -32 -44Z",
      ) +
      P(
        C.a,
        "M-32 -44C-28 -57 -14 -64.500 3 -64.500C12 -64.500 19 -62 24 -57C8 -62 -15 -61 -30 -42.500C-31 -42.800 -32 -43.300 -32 -44Z",
      ) +
      P(
        C.d,
        "M31 -47L23 -46C21 -50 18 -51 15.500 -50L11 -39L2 -40L1.500 -43H8L12 -54C18 -57 25 -54 31 -47Z",
      ) +
      (off
        ? L(C.s, 4.6, "M2.500 -28L15.500 -59") +
          L(C.s2, 1.4, "M4.400 -27.300L17.300 -58") +
          P(C.k, "M6.500 -49L16 -45L17.500 -48.500L8 -52.500Z") +
          O(C.s, 9.5, -49.5, 1.3) +
          O(C.s, 14.3, -47.5, 1.3)
        : "")
    : "";
  const body =
    (has("front") ? L(C.k, 2.8, "M26 -79L8 -70L-16 -68.500") : "") +
    (has("tail")
      ? P(C.b, "M30 -50L51 -57L64 -34L30 -20Z") + P(C.d, "M30 -42L53 -48L64 -34L30 -20Z")
      : P(C.k2, "M20 -70L30 -68L46 -34L44 -19L34 -36C28 -46 24 -58 20 -70Z")) +
    (rear
      ? P(
          C.b,
          "M50 -57C62 -53 72 -57 84 -61C106 -67 128 -71 152 -81L160 -83C158 -76 152 -68 138 -61C122 -55 104 -51 90 -47C80 -43 72 -40 62 -35Z",
        ) +
        P(
          C.d,
          "M52 -48C66 -45 86 -50 104 -55C124 -60 142 -65 157 -77C153 -70 147 -65 138 -61C122 -55 104 -51 90 -47C80 -43 72 -40 62 -35Z",
        ) +
        P(C.p, "M92 -59C112 -64 130 -67 146 -74.500C132 -65 112 -59 92 -55Z")
      : P(C.b, "M50 -57C62 -53 72 -57 84 -62L101 -67.500V-48L62 -36Z") +
        P(C.d, "M52 -48C66 -45 84 -50 101 -56V-48L62 -36Z")) +
    (has("tail")
      ? ""
      : P(
          C.b,
          "M18 -100C12 -95 7 -88 5 -81C5 -76 9 -73 14 -71L25 -68C28 -58 32 -48 37 -39L46 -20C50 -17 55 -19 56 -24L62 -42C58 -56 50 -74 45 -100Z",
        ) +
        P(
          C.a,
          "M18 -100C12 -95 7 -88 5 -81C5 -76 9 -73 14 -71L25 -68C28 -58 32 -48 37 -39L42 -29C42 -50 36 -76 32 -100Z",
        ) +
        P(
          C.d,
          "M62 -42C58 -56 50 -74 45 -100H39C42 -76 48 -52 52 -19.500C54 -20.500 55.500 -22 56 -24Z",
        ) +
        P(C.k, "M45 -100L53 -76C57 -66 62 -60 68 -57L62 -50C54 -58 47 -76 42 -100Z"));
  const seat =
    P(
      C.k,
      rear
        ? "M66 -61C66 -70 72 -76 84 -76.500C100 -77 112 -77.500 126 -80C138 -82.500 150 -85.500 156 -84.500C159 -82.500 157 -79.500 152 -78C130 -72 108 -67 90 -63.500C80 -61 72 -59 66 -61Z"
        : "M66 -61C66 -70 72 -76 84 -77L101 -79V-66Z",
    ) +
    P(
      C.k1,
      rear
        ? "M69 -70C72 -75 77 -76.500 84 -76.500C100 -77 112 -77.500 126 -80C138 -82.500 150 -85.500 156 -84.500C140 -80.500 126 -76 110 -74C96 -72 80 -72 69 -70Z"
        : "M69 -70C72 -75 77 -76.500 84 -77L101 -79V-75L84 -73C78 -72 73 -71 69 -70Z",
    ) +
    (rear
      ? `${L(C.s1, 2.2, "M134 -80L157 -89L165 -87.500L157 -80")}${part("tail light", 158, -80, at(0, 8, P(C.red, "M153.500 -88.500C154.500 -91.500 161 -94.500 164 -93C166.500 -91.500 164 -85.500 160.500 -82C158.500 -80 156 -80 155 -82.500Z") + P(C.a, "M156 -89C158 -90.800 161 -92 162.800 -91.600L161 -88.500L157 -86.500Z")))}`
      : "");
  const inBasket = hats.find(([, x]) => x < 40),
    onSeat = hats.filter(([, x]) => x > 40);
  // the basket stands on a bracket that is bolted to the leg shield and to the fork
  const basket = has("front")
    ? `${L(C.k, 2.6, "M1 -70L9 -58")}${O(C.s1, 9, -59, 2)}${P(C.k2, "M-29 -96L-11 -100L18 -95L3 -91Z")}${inBasket ? hat(inBasket, 0) : ""}${P(C.k2 + "66", "M-29 -96L3 -91L18 -95L14 -71L1 -67L-21 -71Z")}${wires(C)}`
    : "";
  // the glass looks at the rider: from here one sees the dark backs
  const mirror = (x, y, turn) =>
    `<g transform="translate(${x} ${y}) rotate(${turn})">${P(C.k, "M-9 1C-10 -5 -7 -9 0 -9.500C7 -9.500 11 -7 10 0C9 4.500 5 6 -1 6C-6 6 -8.500 5 -9 1Z")}${P(C.k1, "M-7 -1C-7.500 -5 -5 -7.300 0 -7.700C4 -7.700 7 -7 8 -4.500C3 -5.500 -3 -4.500 -7 -1Z")}</g>`;
  const bar = part(
    "handlebar",
    31,
    -100,
    `${L(C.k, 2, down ? "M21 -112C15 -117 6 -116 1 -121" : "M21 -112C16 -119 9 -120 6 -131")}${down ? mirror(-3, -126, -14) : mirror(5, -137, -8)}${L(C.s1, 1.6, "M18 -108L3 -109L-3 -106")}${L(C.k1, 5, "M21 -111L3 -115")}${L(C.k, 6, "M5.500 -114.500L2 -115.300")}` +
      L(C.k, 2, down ? "M45 -106C50 -111 56 -113 60 -118" : "M45 -106C50 -112 54 -118 55 -128") +
      (down ? mirror(64, -123.5, 12) : mirror(56, -134, 8)) +
      P(C.k, "M22 -119C27 -125 36 -124 41 -117Z") +
      P(
        C.a,
        "M9 -112.500C14 -118 20 -121.500 27 -121.500C35 -121.500 40 -119 43 -115L49 -106C48 -101 43 -96 36 -95L20 -95C14 -98 9 -104 9 -112.500Z",
      ) +
      P(C.d, "M43 -115L49 -106C48 -101 43 -96 36 -95L20 -95L17 -97C30 -97 40 -101 43 -115Z") +
      P(
        C.amber,
        "M26.500 -117L34 -114C32.500 -110 31 -107 28.300 -105.500C28.500 -110 28 -113.500 26.500 -117Z",
      ) +
      part(
        "light",
        16,
        -107,
        P(
          C.lens1,
          "M7.500 -112.500L24 -118.500C27.500 -111 27.500 -104 25 -97L15 -96.500C10 -101 7.500 -106 7.500 -112.500Z",
        ) +
          P(
            C.lens,
            "M10 -111L20 -114.700C23 -109 23 -104 21.500 -99.500L16 -99.300C12 -103 10.200 -106.500 10 -111Z",
          ),
      ) +
      P(C.k, "M43 -111L50 -109.500V-101.500L44 -101Z") +
      P(C.k1, "M49 -109.200L66 -106.500C68 -106 68 -101 66 -100.800L49 -102.300Z") +
      P(
        C.k,
        "M49 -105L66 -102.800V-100.800L49 -102.300ZM64 -107L67.500 -106.300V-100.600L64 -101Z",
      ),
  );
  return `${back}${engine}${front}${body}${seat}${onSeat.map(([, x, y]) => O(C.k2, x + 1, y + 14.5, 16, 2.2)).join("")}${onSeat.map((h) => hat(h, 1)).join("")}${has("tail") ? "" : `${sun}${P(C.u, "M16 -98L43 -98L44 -92C35 -88 24 -89 13 -94Z")}${bar}`}${basket}${tea ? L(C.s1, 1.8, "M43 -92L53 -93V-90") + `<g transform="translate(53 -91) scale(.8)"><g data-part="bag">${bag(C)}</g></g>` : ""}`;
};
// On the coral one patch of sun goes round the crease: pale on the front, deeper on the side, with one edge.
const coral = (theme) => {
  const C = BIKE[theme];
  return (
    P(
      C.f,
      "M33.400 -95L40 -95C41.500 -82 42.800 -76 44 -70C41 -65 40 -60 38.800 -57C36 -52 33 -52 31.500 -49L25 -68ZM-28 -51C-19 -61 -5 -64.500 3 -64.500C11 -64.500 18 -62.500 22 -58.500C10 -61 -12 -61 -28 -51Z",
    ) +
    P(
      C.p,
      "M32.600 -95H15L6 -80C6 -75 10 -72 14 -71L25 -68C26.500 -63 28 -59 29.700 -54.500C33 -56 35 -59 38 -62.500C37 -72 35.500 -81 32.600 -95ZM-24.500 -54C-16 -62 -4 -64.500 3 -64.500C8 -64.500 12 -63.800 15.500 -62.500C4 -63 -12 -61 -24.500 -54Z",
    )
  );
};
// 1. The stand: late morning under a tree. In the evening one bare bulb burns on its own cable from above.
const STAND = {
  light: {
    sky: "#fdf0c4",
    far: "#f6d9a6",
    far1: "#eec48f",
    win: "#dcae86",
    wall: "#5faaa6",
    dado: "#468f90",
    lit: "#fde8a8",
    lit1: "#f3c47e",
    ground: "#fbd774",
    shade: "#86b79b",
    shade1: "#5f9f95",
    kerb: "#fff3c8",
    kerb1: "#dcab5c",
    street: "#f2c05a",
    pole: "#e2d6c0",
    pole1: "#bfb5ab",
    pole2: "#857f8c",
    cord: "#a9744f",
    wire: "#3a4666",
    bulb: "#eef3ea",
    wood: "#b9825e",
    wood1: "#d29b6c",
    wood2: "#8b5c50",
    wood3: "#6f4a4b",
    board: "#8a5a3a",
    sq: "#f9e3b0",
    sq1: "#a8683f",
    c1: "#fffaea",
    c1s: "#cdbfae",
    c2: "#35507e",
    c2s: "#22355c",
    vest: "#f2813a",
    vest1: "#d9662f",
    vest2: "#2f4264",
    strip: "#fff6d8",
    patch: "#ffdfae",
    cast: "#9fc3a0",
    leaf: "#3c8b72",
    leaf1: "#2c7670",
    leaf2: "#86b95e",
    twig: "#8b5c50",
    st: "#4a9ad8",
    st2: "#2f74b5",
    st3: "#86c4ef",
    under: "#28639f",
    tip: "#d9dda6",
  },
  dark: {
    sky: "#31496f",
    far: "#2a4062",
    far1: "#223556",
    win: "#ffd27a",
    wall: "#1d5563",
    dado: "#164452",
    soft: "#2b6670",
    ground: "#4b8480",
    halo: "#c9c78c",
    shade: "#2c5f63",
    shade1: "#24505a",
    kerb: "#4a7674",
    kerb1: "#1a4653",
    street: "#234f5a",
    pole: "#a89a8a",
    pole1: "#5c6a7a",
    pole2: "#3d4d63",
    cord: "#0e1a31",
    wire: "#0e1a31",
    bulb: "#fffbe0",
    wood: "#94674f",
    wood1: "#b98259",
    wood2: "#6b4a48",
    wood3: "#3d2f3f",
    board: "#5d4040",
    sq: "#f0d09a",
    sq1: "#7c4f3e",
    c1: "#fff6e0",
    c1s: "#a7988f",
    c2: "#243d69",
    c2s: "#152647",
    vest: "#ec7c3a",
    vest1: "#c05a30",
    vest2: "#16243f",
    strip: "#fff3cc",
    patch: "#f6c98e",
    cast: "#2b5c62",
    leaf: "#1f625c",
    leaf1: "#123f48",
    leaf2: "#5f8f56",
    twig: "#2b2a3c",
    st: "#2d68a8",
    st2: "#5aa6e2",
    st3: "#9ad0f4",
    under: "#1f4a80",
    rim: "#ffe9b0",
  },
};
// his vest from behind, on a nail at 0 -17.5. side: where its shadow falls
const vest = (W, turn, side2) =>
  `<g transform="rotate(${turn})">${at(side2 * 5, 5, P(W.cast, "M-7.500 -15L-12 -12.500C-10.500 -6 -12 -2 -14 0L-13.500 18H13.500L14 0C12 -2 10.500 -6 12 -12.500L7.500 -15Z"))}${L(W.vest2, 0.9, "M-3 -13.500L0 -17.500L3 -13.500")}${O(W.vest2, 0, -17.5, 1.1)}${P(W.vest, "M-7.500 -15C-3 -13 3 -13 7.500 -15L12 -12.500C10.500 -6 12 -2 14 0L13.500 18C9 19 -9 19 -13.500 18L-14 0C-12 -2 -10.500 -6 -12 -12.500Z")}${P(W.vest1, "M9 -14.200L12 -12.500C10.500 -6 12 -2 14 0L13.500 18L8 18.600C9 10 7 -4 9 -14.200Z")}${P(W.patch, "M-6.500 -9.500H6L5.500 -1H-6Z")}${P(W.strip, "M-13.900 3.500C-9 4.500 9 4.500 13.900 3.500L13.800 7C9 8 -9 8 -13.800 7ZM-13.700 10.500C-9 11.500 9 11.500 13.700 10.500L13.600 14C9 15 -9 15 -13.600 14Z")}</g>`;
// spare cable, wound up by hand and tied on, as on every pole
const coil = (W, x, y) =>
  `<g fill="none" stroke="${W.wire}" stroke-width="1">${[
    [0, 13, 9, 12, 4],
    [2, 12, 10, 10.5, -14],
    [-2, 14, 8, 13, 16],
    [1, 15, 11, 12.5, -4],
    [-1, 11, 7.5, 9.5, 24],
  ]
    .map(
      ([a, b, rx, ry, turn]) =>
        `<ellipse rx="${rx}" ry="${ry}" transform="translate(${x + a} ${y + b}) rotate(${turn})"/>`,
    )
    .join("")}</g>${P(W.strip, `M${x - 2.5} ${y - 2}h5l.5 6h-6Z`)}`;
// the game: a board on the bench. q = its four corners
const game = (W, q, n, men) => {
  const map = (u, v) =>
      [0, 1].map(
        (i) => (q[0][i] * (1 - u) + q[1][i] * u) * (1 - v) + (q[3][i] * (1 - u) + q[2][i] * u) * v,
      ),
    p = (u, v) =>
      map(u / n, v / n)
        .map(f1)
        .join(" ");
  let dark = "";
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if ((r + c) % 2) dark += `M${p(c, r)}L${p(c + 1, r)}L${p(c + 1, r + 1)}L${p(c, r + 1)}Z`;
  const e = 0.35,
    rim = `M${p(-e, -e)}L${p(n + e, -e)}L${p(n + e, n + e)}L${p(-e, n + e)}Z`,
    h = (q[3][1] - q[0][1]) / n,
    w = (q[1][0] - q[0][0]) / n;
  return `${at(0.8, 1.6, P(W.wood3, rim))}${P(W.board, rim)}${P(W.sq, `M${p(0, 0)}L${p(n, 0)}L${p(n, n)}L${p(0, n)}Z`)}${P(W.sq1, dark)}${men.map(([c, r, who]) => cap(W, ...map((c + 0.5) / n, (r + 0.5) / n), w * 0.44, h * 0.6, who)).join("")}`;
};
const cap = (W, x, y, rx, ry, who) => {
  const t = f1(rx * 0.55),
    [a, b] = who ? [W.c2, W.c2s] : [W.c1, W.c1s],
    arc = (h) => `M${f1(x - rx)} ${f1(y - h)}A${f1(rx)} ${f1(ry)} 0 0 0 ${f1(x + rx)} ${f1(y - h)}`;
  return `${P(b, `${arc(0)}V${f1(y - t)}H${f1(x - rx)}Z`)}${rx > 2.9 ? L(a, t, arc(t / 2), ' stroke-dasharray=".8 .6"') : ""}${O(a, x, y - t, f1(rx), f1(ry))}`;
};
// the blue stool, as at the cook's stall
const stool = (W, x, y, k) =>
  at(
    x,
    y,
    `${P(W.shade1, W.rim ? "M-17 -5L-36 -3L-34 2L-10 0H15Z" : "M-17 -4L15 0H30L16 -9Z")}${B(W.under, -5, -17, 14, 8)}${P(W.st2, "M-12 -28L-7 -24L-10 0L-12 -1.400L-11 -8L-13.600 -10L-15 -3.600L-17 -5Z")}<path fill="${W.st}" fill-rule="evenodd" d="M-7 -24H11L15 0H10L9 -6.500H-4L-5 0H-10ZM-3.800 -16.500L-4.400 -10.500H8.400L7.800 -16.500Z"/>${P(W.st3, "M-12 -28H6L11 -24H-7Z")}${O(W.under, -0.5, -26, 2.4, 0.8)}`,
    ` scale(${k})`,
  );
// one leaf, its stalk at 0 0, hanging down. Without a rib it is only its shadow
const LEAF = "M0 0C5 4 8 12 6 20C5 26 2 30 -2 35C-5 29 -8 23 -7 14C-6 7 -4 3 0 0Z";
const leaf = (fill, rib, [x, y, turn, k]) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${P(fill, LEAF)}${rib ? L(rib, 1, "M0 0Q1 16 -1.500 30") : ""}</g>`;
const leaves = (W, list) =>
  list.map(([t, ...l]) => leaf([W.leaf, W.leaf2, W.leaf1][t], t ? W.leaf : W.leaf1, l)).join("");
const bareBulb = (W, x, y) =>
  `${W.halo ? O(W.halo, x, y + 1, 12, 11) : ""}${L(W.cord, 0.9, `M${x} ${y - 8}V-2`)}${P(W.wire, `M${x - 2.5} ${y - 9}h5l.5 5h-6Z`)}${O(W.bulb, x, y, 4.8)}`;

const motorbike = (wide, theme) => {
  const W = STAND[theme],
    dark = theme === "dark",
    side3 = dark ? -1 : 1,
    rim = W.rim ?? "",
    men = [
      [1, 0, 0],
      [5, 0, 0],
      [2, 1, 0],
      [6, 2, 0],
      [3, 3, 0],
      [1, 5, 1],
      [4, 4, 1],
      [6, 6, 1],
      [3, 7, 1],
    ];
  if (!wide) {
    const light2 = dark
      ? `${O(W.soft, 58, 40, 46, 42)}${O(W.ground, 56, 42, 32, 29)}${B(W.shade, 0, 80, 164, 32)}${O(W.soft, 36, 98, 62, 13)}${O(W.ground, 34, 97, 46, 9)}`
      : `${P(W.lit, "M0 0H70L90 80H0Z")}${B(W.ground, 0, 80, 164, 32)}${P(W.shade, "M90 80H164V112H70C80 104 74 92 90 80Z")}`;
    const bench2 = `${P(W.wood2, "M48 80H54L53 105H49Z")}${P(W.wood1, "M-6 64H53L59 76H-6Z")}${B(W.wood2, -6, 76, 65, 5)}`;
    const play2 = game(
      W,
      [
        [5, 65.5],
        [43, 65.5],
        [47, 75],
        [1, 75],
      ],
      6,
      [
        [1, 0, 0],
        [4, 1, 0],
        [2, 3, 1],
        [5, 4, 1],
      ],
    );
    return `${B(W.wall, 0, 0, 164, 80)}${light2}${L(W.wire, 1.3, "M-2 2Q62 14 166 -2M-2 8Q62 20 166 0")}${at(28, 38, vest(W, 2, side3))}${bareBulb(W, 60, 37)}${bench2}${play2}${stool(W, 27, 109, 0.86)}${at(98, 136, bike({ theme, show: "front low", sun: coral(theme), tea: 1, rim }), " scale(.84)")}`;
  }
  const street = `${B(W.sky, 0, 0, 56, 104)}${P(W.far, "M0 34L22 40V104H0Z")}${B(W.far1, 22, 52, 34, 52)}${P(W.win, "M3 48L9 49.500V60L3 59ZM13 50.500L18 52V62L13 61ZM3 68L9 69V80L3 79.500ZM13 70L18 71V81L13 80.500ZM28 60H34V68H28ZM28 76H34V84H28Z")}`;
  const wall = B(W.wall, 56, 0, 286, 90) + B(W.dado, 56, 90, 286, 22);
  const light = dark
    ? `${wall}${O(W.soft, 168, 52, 88, 62)}${O(W.ground, 170, 54, 58, 43)}${street}${B(W.shade, 0, 104, 57, 64)}${B(W.shade, 56, 112, 286, 56)}${O(W.soft, 146, 130, 108, 18)}${O(W.ground, 146, 129, 86, 12)}`
    : `${wall}${P(W.lit, "M56 0H196L222 90H56Z")}${P(W.lit1, "M56 90H222L228 112H56Z")}${L(W.tip, 2, "M200 12Q190 14 184 24")}${[
        [185, 22, 30, 0.9],
        [192, 15, 70, 0.8],
        [199, 12, 8, 0.8],
      ]
        .map((l) => leaf(W.tip, "", l))
        .join(
          "",
        )}${street}${B(W.ground, 0, 104, 57, 64)}${B(W.ground, 56, 112, 286, 56)}${P(W.shade, "M228 112H342V148H194Q206 128 228 112Z")}`;
  const kerb = `${B(W.kerb, 0, 148, 342, 3)}${B(W.kerb1, 0, 151, 342, 6)}${B(W.street, 0, 157, 342, 11)}${dark ? "" : P(W.shade, "M194 148H342V151H191ZM186 157H342V168H180Z") + P(W.shade1, "M191 151H342V157H186Z")}`;
  const pole = `${dark ? P(W.shade1, "M40 121L8 130H24L61 121Z") : P(W.shade1, "M42 121H62L84 112H68Z") + P(W.cast, "M68 0H84V112H68Z")}${P(W.pole1, "M42 0H59L61 119Q51 123 40 119Z")}${P(dark ? W.pole2 : W.pole, "M42 0H49L48 121Q43 121 40 119Z")}${P(dark ? W.pole : W.pole2, "M54 0H59L61 119Q58 121 54.500 121Z")}`;
  const cables =
    L(W.wire, 1.7, "M0 6Q30 7 50 3Q180 16 344 -12M0 14Q30 15 50 11Q180 26 344 -6") +
    L(W.wire, 1, "M0 10Q30 11 50 7Q180 21 344 -9") +
    coil(W, 53, 12);
  const bench = `${P(W.shade1, dark ? "M52 134L76 123H170L178 134Z" : "M70 134L82 123H186L206 128L198 134Z")}${stool(W, 112, 128, 0.88)}${P(W.wood3, "M82 92H86V123H82ZM164 92H168V123H164Z")}${P(W.wood2, "M69 98H75L74 134H70ZM173 98H179L178 134H174Z")}${P(W.wood1, "M76 81H174L184 94H64Z")}${B(W.wood, 64, 94, 120, 1)}${B(W.wood2, 64, 95, 120, 5)}`;
  const play =
    game(
      W,
      [
        [97, 82],
        [151, 82],
        [156, 93],
        [92, 93],
      ],
      8,
      men,
    ) +
    O(W.wood2, 171, 91.4, 5, 1.5) +
    cap(W, 168.5, 90.8, 4.4, 1.7, 0);
  const tree =
    L(W.twig, 1.8, "M346 6Q334 0 324 5") +
    leaves(W, [
      [2, 336, 2, -14, 0.8],
      [0, 324, 5, 6, 0.85],
      [1, 331, 2, -4, 1],
    ]);
  return `${light}${kerb}${pole}${cables}${at(124, 48, vest(W, -2, side3), " scale(1.1)")}${bareBulb(W, 176, 51)}${bench}${play}${stool(W, 152, 143, 1)}${tree}${at(238, 194, bike({ theme, show: "front low", sun: coral(theme), tea: 1, rim }), " scale(1.18)")}`;
};
// 2. Under a tin roof, until the rain stops. One looks out over the seat: shops, a wet street with a taxi, and water from the waves of the roof.
const RAIN = {
  light: {
    sky: "#dcf3e6",
    b: "#8cc3b8",
    b2: "#79b3ab",
    b1: "#4f8f8b",
    walk: "#dfe3cf",
    kerb: "#fffdf0",
    kerb1: "#ffd65c",
    kerb2: "#5b7a85",
    street: "#86a3ab",
    sheen: "#9cb7bc",
    wet: "#4d6b78",
    lane: "#ffe08a",
    amber: "#ffdb8c",
    rose: "#ffb070",
    cream: "#fff6d4",
    ramber: "#dcc79a",
    rrose: "#d8b08c",
    rcar: "#bd9cab",
    rcream: "#dbe0d0",
    win: "#a9d9d6",
    floor: "#e6d0a6",
    floor1: "#bfa384",
    roof: "#5f8b99",
    roof1: "#7da9b3",
    roof2: "#33586b",
    rim: "#d9eeee",
    water: "#f6fdfa",
    car: "#f58fae",
    car1: "#cf6c8d",
    k: "#2b3a5c",
    hub: "#cdd8dc",
  },
  dark: {
    sky: "#2a5873",
    b: "#1d465c",
    b2: "#183c50",
    b1: "#102c3f",
    walk: "#345a69",
    kerb: "#9fb6b6",
    kerb1: "#d5ad55",
    kerb2: "#122c3d",
    street: "#2b4a5b",
    sheen: "#37596a",
    wet: "#152f40",
    lane: "#b99f55",
    amber: "#ffe09a",
    rose: "#ffab66",
    cream: "#fff3c4",
    ramber: "#b8996a",
    rrose: "#a98560",
    rcar: "#6f6580",
    rcream: "#a3b0a0",
    win: "#2f6076",
    floor: "#77646a",
    floor1: "#4b4254",
    roof: "#234a5f",
    roof1: "#33637a",
    roof2: "#10283a",
    rim: "#7fa9b6",
    water: "#cfe9ec",
    car: "#e3809f",
    car1: "#a5577a",
    k: "#0e1a31",
    hub: "#62798f",
  },
};
// a light on wet asphalt: soft slabs right below it, each narrower and farther from the one before
const smear = (W, c, x, y, w, h) =>
  P(
    c,
    [
      [0, 1, 0.34],
      [0.42, 0.86, 0.17],
      [0.66, 0.64, 0.12],
      [0.86, 0.38, 0.07],
    ]
      .map(([t, k, l], i) => {
        const v = f1(w * k),
          q = f1(v / 4),
          r = i ? 1.3 : 0;
        return `M${f1(x + (w - v) / 2 + [0, 2, -1.5, 1][i])} ${f1(y + h * t)}q${q} ${-r} ${f1(v / 2)} 0t${f1(v / 2)} 0v${f1(h * l)}q${-q} 1.800 ${f1(-v / 2)} 0t${f1(-v / 2)} 0Z`;
      })
      .join(""),
  );
// corrugated tin from below: ribs, the thickness of the sheet, a bright wavy rim
const tin = (W, w, step, h) => {
  const n = Math.ceil(w / step),
    a = f1(step * 0.36),
    edge = (y) => `M0 ${y}q${step / 4} ${-a} ${step / 2} 0${`t${step / 2} 0`.repeat(n * 2)}`;
  return (
    P(W.roof, `${edge(h)}V0H0Z`) +
    P(
      W.roof1,
      Array.from(
        { length: n },
        (_, i) => `M${f1((i + 0.1) * step)} 0h${f1(step * 0.3)}V${h - 1.5}h${f1(-step * 0.3)}Z`,
      ).join(""),
    ) +
    L(W.roof2, 3, edge(h + 1.6)) +
    L(W.rim, 1.1, edge(h))
  );
};
const some = (i, m) => (i * i * 7 + i * 13 + 5) % m;
// water from the waves of the roof: thin strings that tear, then single drops. free: from where to where the helmets wait, and how far down it may rain there
const pour = (W, w, step, h, foot, free) => {
  const land = [];
  let d = "";
  const fall = (x, y, l, r) => {
    d += `M${x} ${y}h${r}v${l}h${-r}Z`;
  };
  for (let i = 0; (i + 0.75) * step < w; i++) {
    const x = f1((i + 0.75) * step),
      dry = x > free[0] && x < free[1],
      end = dry && i % 2 ? free[2] : foot - some(i, 6),
      r = [0.7, 1.1, 0.9, 1.3, 0.6][i % 5];
    if (i % 7 === 1) continue;
    let y = h + 2;
    const len = dry ? Math.min(8 + some(i, 30), end - y - some(i, 9)) : 14 + some(i, 36);
    if (len > 3 && y + len < end + 1) fall(x, y, f1(len), r);
    y += len;
    for (let j = 0; j < 3; j++) {
      const l = 9 + some(i + j * 3, 14);
      y += 9 + some(i + j, 17);
      if (y + l > end) break;
      fall(x, y, l, r);
      y += l;
    }
    if (!dry && i % 2) land.push([x, end, 3 + (i % 3)]);
  }
  return (
    P(W.water, d) +
    `<g fill="none" stroke="${W.water}" stroke-width=".8">${land.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${f1(r * 0.3)}"/>`).join("")}</g>`
  );
};
const cab = (W, x, y, k) =>
  at(
    x,
    y,
    `${P(W.wet, "M-40 2Q-36 -2 -20 -2H40Q56 -2 58 3Q40 7 4 7T-40 2Z")}${P(W.car, "M-36 -1C-38 -9 -35 -12 -24 -14L-14 -24H14C20 -24 24 -18 28 -14L46 -12C49 -10 49 -5 48 -1Z")}${P(W.car1, "M-37 -5H48.500L48 -1H-36Z")}${P(W.win, "M-20 -14L-12 -21.500H1V-14ZM4 -21.500H13C17 -21.500 20 -17 22 -14H4Z")}${B(W.cream, -5, -28.5, 12, 4.5)}${O(W.k, -21, -0.5, 6.2)}${O(W.k, 31, -0.5, 6.2)}${O(W.hub, -21, -0.5, 2.6)}${O(W.hub, 31, -0.5, 2.6)}${P(W.cream, "M49.400 -9.500L42 -11.500V-6.500H49Z")}${P("#d64a3e", "M-37.600 -10.500L-33 -12V-6.500H-37.300Z")}`,
    ` scale(${k})`,
  );
const rain = (wide, theme) => {
  const W = RAIN[theme],
    w = wide ? 342 : 164,
    y = wide ? 56 : 41,
    foot = wide ? 149 : 105,
    step = wide ? 9 : 8.2,
    h = wide ? 11 : 7;
  const shop = (c, x, sw, sh) =>
    B(c, x, y - 1 - sh, sw, sh) +
    P(W.b1, `M${x - 2} ${y - 5 - sh}h${sw + 4}l3 7h${-sw - 10}Z`) +
    B(W.b1, x + sw * 0.3, y - 1 - sh, 1.6, sh);
  const blocks = Array.from(
    { length: Math.ceil(w / 24) },
    (_, i) => `M${i * 24} ${y + 3}h12v4h-12Z`,
  ).join("");
  const place = (fronts, more) =>
    `${B(W.sky, 0, 0, w, y)}${P(W.b, fronts)}${P(W.b2, more)}${B(W.street, 0, y, w, 120)}${B(W.walk, 0, y - 1, w, 4)}${B(W.kerb, 0, y + 3, w, 4)}${P(W.kerb1, blocks)}${B(W.kerb2, 0, y + 7, w, 1.4)}`;
  const lane = (ly, a, gap, t) =>
    P(
      W.lane,
      Array.from(
        { length: Math.ceil(w / (a + gap)) + 1 },
        (_, i) => `M${i * (a + gap) - 14} ${ly}h${a}l-3 ${t}h${-a}Z`,
      ).join(""),
    );
  const front = (free) =>
    `${pour(W, w, step, h, foot, free)}${B(W.floor, 0, foot + 2, w, 30)}${B(W.floor1, 0, foot + 2, w, 2)}${tin(W, w, step, h)}`;
  if (!wide)
    return `${place("M0 12H42V6H110V14H164V42H0Z", "M42 6H110V42H42Z")}${shop(W.amber, 3, 26, 16)}${shop(W.rose, 54, 32, 16)}${shop(W.cream, 103, 25, 16)}${smear(W, W.ramber, 3, 50, 26, 30)}${smear(W, W.rcar, 126, 74, 44, 20)}${lane(86, 22, 15, 2.4)}${cab(W, 151, 62, 0.8)}${front([16, 122, 30])}${at(-66, 186, bike({ theme, show: "tail", hats: [SEAT, SEAT2] }), " scale(1.28)")}`;
  return `${place("M0 20H56V12H130V22H204V10H262V18H342V60H0Z", "M56 12H130V60H56ZM204 10H262V60H204Z")}${shop(W.amber, 74, 42, 22)}${shop(W.rose, 172, 46, 22)}${shop(W.cream, 282, 40, 22)}${smear(W, W.ramber, 74, 65, 42, 40)}${smear(W, W.rrose, 172, 65, 46, 44)}${smear(W, W.rcar, 234, 109, 88, 28)}${lane(124, 40, 26, 3)}${cab(W, 276, 98, 1.18)}${front([24, 156, 44])}${at(-85, 238, bike({ theme, show: "tail", hats: [SEAT, SEAT2] }), " scale(1.66)")}`;
};
// 3. Parked on the pavement: over the handlebar one looks across the street, where the jam stands from edge to edge. In the mirror, behind him, the cook's stall.
const ROAD = {
  light: {
    sky: "#ffe6b4",
    sky1: "#ffd29c",
    sky2: "#ffb98a",
    sun: "#fff8dc",
    city: "#e9ad9c",
    fly: "#a88fae",
    fly1: "#8d769c",
    road: "#b8a3b6",
    shadow: "#8f7a99",
    line: "#f2e2d6",
    kerb: "#fff3d2",
    walk: "#eccfa9",
    house: "#8c8dba",
    house1: "#7678a8",
    shut: "#a9aed2",
    shut1: "#9196c2",
    aw: "#fff3d6",
    aw1: "#4f93bd",
    win: "#b4b8da",
    k: "#34345c",
    glass: "#4f5a86",
    lamp: "#fffbe6",
    tail: "#e0402f",
    box: "#fff6dc",
    far: ["#6f6c98", "#8d89b4", "#e0685c", "#f0cb74"],
    frame: "#2b3a5c",
    hub: "#d5d2de",
    kerbY: "#ffd65c",
    tile: "#dab993",
    back: ["#fbb7a8", "#fae0c0", "#5d7390", "#fff6e6", "#25a287", "#4a9ad8"],
    cars: [
      ["#ffb1c4", "#f58aa8", "#c76383", "#d66f8f", "#b25577"],
      ["#ffe88a", "#ffd23f", "#d9a02f", "#46a374", "#2f7a70"],
      ["#9cc9ea", "#68a6d8", "#3f78ac", "#4d8ec4", "#356a9c"],
      ["#fffaf0", "#f1e9df", "#b9aebb", "#cfc4c6", "#a397a8"],
      ["#f0e2cb", "#dcc7ac", "#a78f8f", "#c0a894", "#927c82"],
      ["#f9f1e2", "#efe4d4", "#3b8a9b", "#4f9fb0", "#2f7686"],
    ],
  },
  dark: {
    sky: "#1f3d5e",
    sky1: "#3a5874",
    sky2: "#d98b6a",
    sun: "",
    city: "#1b3553",
    fly: "#142b45",
    fly1: "#0f2238",
    road: "#24465a",
    shadow: "#122b3f",
    line: "#7f9ba2",
    kerb: "#a9b3a4",
    walk: "#4f7a82",
    house: "#173a52",
    house1: "#112e45",
    shut: "#2a5770",
    shut1: "#1f475f",
    aw: "#a8b8b0",
    aw1: "#2f6c8c",
    win: "#ffd98c",
    k: "#0c1830",
    glass: "#15294a",
    lamp: "#fffbe0",
    tail: "#ff5a45",
    box: "#fff0c0",
    far: ["#1b3f57", "#5b8ba3", "#ff7a62", "#e9c874"],
    frame: "#86aac6",
    hub: "#8fa6b8",
    kerbY: "#d5ad55",
    tile: "#3f6672",
    back: ["#a8536a", "#5d3055", "#f0c9a0", "#f0cfc0", "#2a9184", "#5aa6e2"],
    cars: [
      ["#e994ad", "#d9738f", "#8e4a6c", "#a95474", "#743c5c"],
      ["#ffe98c", "#e8cb45", "#a87a35", "#2f8466", "#1f5f55"],
      ["#78aed6", "#4c86ba", "#2c5a88", "#376ea0", "#234a74"],
      ["#dfe0e2", "#bfc4cc", "#6c7d93", "#93a0b0", "#586a82"],
      ["#cdbfae", "#aa9a94", "#62606f", "#857a80", "#504f62"],
      ["#d3d8d4", "#b5bfc2", "#1f5a70", "#2f6f84", "#184a5e"],
    ],
  },
};
// What stands on the road, from the side, in metres from its back to its front: [x, height]. b is the body, w its windows, p the posts between them
const SHAPE = {
  car: {
    b: [
      [0, 0.3],
      [-0.05, 0.95],
      [0.75, 1.02],
      [1.35, 1.5],
      [2.75, 1.5],
      [3.45, 1.02],
      [4.35, 0.84],
      [4.35, 0.3],
    ],
    w: [
      [0.98, 1.02],
      [1.45, 1.4],
      [2.68, 1.4],
      [3.2, 1.02],
    ],
    p: [2.05],
  },
  truck: {
    b: [
      [0, 0.45],
      [0, 1.08],
      [2, 1.08],
      [2.1, 1.72],
      [3.3, 1.72],
      [4, 1.15],
      [5, 1.02],
      [5, 0.45],
    ],
    w: [
      [2.3, 1.14],
      [2.3, 1.6],
      [3.2, 1.6],
      [3.68, 1.14],
    ],
    p: [2.85],
  },
  van: {
    b: [
      [0, 0.35],
      [0, 1.95],
      [3.75, 1.95],
      [4.5, 1.15],
      [5, 1],
      [5, 0.35],
    ],
    w: [
      [0.3, 1.15],
      [0.3, 1.72],
      [3.65, 1.72],
      [4.15, 1.15],
    ],
    p: [1.4, 2.6],
  },
  bus: {
    b: [
      [0, 0.4],
      [0, 3.1],
      [9.6, 3.1],
      [9.8, 1.7],
      [9.8, 0.4],
    ],
    w: [
      [0.5, 1.7],
      [0.5, 2.7],
      [9.3, 2.7],
      [9.5, 1.7],
    ],
    p: [1.7, 2.9, 4.1, 5.3, 6.5, 7.7],
  },
};
// left: it drives to the left and stands with its front at x, otherwise its back is at x. far: the other side of the street, paler
const side = (W, [shape, paint, x], y, m, left, far) => {
  const { b, w, p } = SHAPE[shape],
    tones = W.cars[paint],
    [body, low] =
      shape === "bus"
        ? [tones[2], tones[0]]
        : far
          ? [tones[far], tones[far + 1 > 2 ? 4 : 1]]
          : [tones[1], tones[3]],
    len = b.at(-1)[0],
    X = (v) => f1((left ? len - v : v) * m),
    q = (l) => l.map(([u, h]) => `${X(u)} ${f1(-h * m)}`).join("L"),
    bar = (c, u, v, h, t) =>
      P(
        c,
        `M${q([
          [u, h],
          [v, h],
          [v, t],
          [u, t],
        ])}Z`,
      );
  const tyre = (u) =>
    O(W.k, +X(u), -0.34 * m, f1(0.36 * m)) +
    O(far ? W.shadow : W.hub, +X(u), -0.34 * m, f1(0.17 * m));
  return at(
    x,
    y,
    `${P(
      W.shadow,
      `M${q([
        [-0.2, 0.12],
        [len + 0.2, 0.12],
        [len + 0.2, -0.1],
        [-0.2, -0.1],
      ])}Z`,
    )}<path fill="${body}" stroke="${body}" stroke-width="${f1(m * 0.12)}" stroke-linejoin="round" d="M${q(b)}Z"/>${bar(low, 0.02, len - 0.02, b[0][1], 0.62)}${P(W.glass, `M${q(w)}Z`)}${p.map((u) => bar(body, u - 0.06, u + 0.06, w[0][1] - 0.05, w[1][1] + 0.05)).join("")}${bar(W.tail, -0.06, 0.2, 0.68, 0.9)}${bar(W.lamp, len - 0.26, len, 0.64, 0.8)}${shape === "car" && paint < 3 ? bar(W.box, 1.8, 2.4, 1.54, 1.78) : ""}${tyre(0.85)}${tyre(len - 0.9)}`,
  );
};
// his handlebar as he sees it. 0 0 is the middle of the dial
const MIRROR =
  "M-26 2C-28 -14 -20 -22 0 -23C20 -24 28 -16 27 0C26 14 18 19 -2 19C-19 19 -25 15 -26 2Z";
const cockpit = (theme, W, view) => {
  const C = BIKE[theme],
    grip = (s) =>
      `<g${s < 0 ? "" : ' transform="scale(-1 1)"'}>${L(C.s1, 2.4, "M-34 9L-64 15L-76 23")}${L(C.k1, 8, "M-22 16L-44 21")}${P(C.k, "M-40 15L-78 25C-82 27 -81 37 -77 37L-38 30Z")}${P(C.k1, "M-40 15L-78 25L-77 28.500L-40 19Z")}</g>`;
  return part(
    "handlebar",
    0,
    20,
    `${L(W.frame, 3.4, "M34 16C42 7 57 3 60.500 -14M-34 16C-40 4 -50 -2 -58 -18")}${at(61, -28, P(W.frame, MIRROR) + `<g transform="scale(.86)">${view}</g><path fill="none" stroke="${W.frame}" stroke-width="3.400" d="${MIRROR}"/>`, " scale(.9)")}${grip(-1)}${grip(1)}` +
      P(C.b, "M-36 60C-38 32 -32 8 -17 -8C-8 -15 8 -15 17 -8C32 8 38 32 36 60Z") +
      P(
        C.a,
        "M-36 60C-38 32 -32 8 -17 -8C-8 -15 8 -15 17 -8C6 -10 -7 -7 -14 2C-23 15 -26 36 -25 60Z",
      ) +
      P(C.d, "M36 60C38 32 32 8 17 -8C22 8 25 32 23 60Z") +
      O(C.k2, 0, 12, 21, 14) +
      O(C.k, 0, 12, 18, 11.5) +
      `<path fill="none" stroke="${C.s1}" stroke-width="2.200" stroke-dasharray="1 3.400" d="M-12.500 16A13 9 0 0 1 12.500 16"/>` +
      L(C.f, 1.8, "M0 17L-11 14.500") +
      O(C.s1, 0, 17, 2) +
      `<g transform="translate(-63 -36)"><g data-part="helmet"><g transform="rotate(-5) scale(1.55)">${helmet(C)}</g></g></g>`,
  );
};
// behind him, in the mirror: the cook's umbrella, green and white, and a free stool
const behind = (W) =>
  `${P(W.back[0], MIRROR)}${P(W.back[1], "M-25.700 5H26.300C25 15 17 19 -2 19C-18 19 -24 15.500 -25.700 5Z")}${P(W.back[2], "M3 -6H6.500V15H3Z")}${P(W.back[3], "M-18 -5L4.500 -20L26.800 -5V-1.500H-18Z")}${P(W.back[4], "M-6 -4L4.500 -20L15.500 -4L15 .5H-5.500Z")}${P(W.back[5], "M-18 4H-8L-4.500 16H-8.500L-9.500 11.500H-16.500L-17.500 16H-21.500Z")}`;
const traffic = (wide, theme) => {
  const W = ROAD[theme],
    [w, h] = wide ? [342, 168] : [164, 112],
    u = wide ? 1 : 0.66,
    y = (v) => f1(v * u);
  const [low, far, line, near, kerb] = wide ? [55, 65, 69, 90, 94] : [32, 40, 43, 57, 60];
  const sky = `${B(W.sky, 0, 0, w, low)}${B(W.sky1, 0, y(20), w, low)}${B(W.sky2, 0, y(36), w, low)}${W.sun ? O(W.sun, wide ? 199 : 80, y(27), wide ? 11 : 8) : ""}`;
  // the other side: shop houses, and between them a gap with the evening sky
  const shop = ([x, s, t, c, awn]) =>
    `${B(c ? W.house1 : W.house, x, t, s, low - t)}${P(W.win, [0.16, 0.58].map((k) => `M${f1(x + s * k)} ${f1(t + 5 * u)}h${f1(s * 0.26)}v${y(9)}h${f1(-s * 0.26)}Z`).join(""))}${B(awn ? W.aw : W.aw1, x, f1(low - 19 * u), s, y(5))}${B(W.shut, f1(x + s * 0.1), f1(low - 14 * u), f1(s * 0.8), y(14))}`;
  const houses = (
    wide
      ? [
          [0, 40, 14, 0, 1],
          [40, 46, 22, 1, 0],
          [86, 38, 12, 0, 0],
          [124, 40, 24, 1, 1],
          [226, 42, 16, 0, 0],
          [268, 38, 24, 1, 1],
          [306, 40, 12, 0, 0],
        ]
      : [
          [-6, 30, 8, 1, 0],
          [24, 30, 13, 0, 1],
          [108, 30, 9, 0, 0],
          [138, 32, 14, 1, 1],
        ]
  )
    .map(shop)
    .join("");
  const fly = wide
    ? P(W.fly1, "M176 12H184V58H176ZM214 12H222V58H214Z") +
      P(W.fly, "M0 4H342V13H0Z") +
      B(W.fly1, 0, 11, 342, 2)
    : P(W.fly1, "M58 8H63V34H58ZM98 8H103V34H98Z") +
      P(W.fly, "M0 2H164V8H0Z") +
      B(W.fly1, 0, 7, 164, 1.5);
  const road = `${B(W.walk, 0, low, w, 3)}${B(W.road, 0, low + 2.5, w, kerb - low)}${B(W.cars[1][1], 0, line, w, wide ? 1.4 : 1)}`;
  const A = (
    wide
      ? [
          ["car", 3, -28],
          ["bus", 5, 36],
          ["car", 2, 168],
          ["van", 4, 232],
          ["car", 0, 303],
        ]
      : [
          ["van", 4, -8],
          ["car", 3, 76],
          ["car", 2, 122],
        ]
  )
    .map((v) => side(W, v, far, wide ? 12.6 : 8.8, 0, theme === "light" ? 0 : 2))
    .join("");
  const Z = (
    wide
      ? [
          ["truck", 3, -12],
          ["car", 0, 131],
          ["car", 1, 212],
          ["van", 4, 293],
        ]
      : [
          ["car", 2, -42],
          ["car", 0, 50],
          ["car", 1, 115],
        ]
  )
    .map((v) => side(W, v, near, wide ? 17 : 13.2, 1))
    .join("");
  // kerb and pavement. The bike stands on the pavement, and the kerb runs across in front of it
  const n = wide ? 30 : 20,
    edge = `${B(W.kerb, 0, kerb, w, h)}${P(W.kerbY, Array.from({ length: Math.ceil(w / n / 2) }, (_, i) => `M${i * n * 2} ${kerb}h${n}v${y(8)}h${-n}Z`).join(""))}${B(W.walk, 0, f1(kerb + 8 * u), w, h)}`;
  const mid = wide ? 165 : 80,
    tiles = L(
      W.tile,
      1,
      `M0 ${f1(kerb + 22 * u)}H${w}M0 ${f1(kerb + 42 * u)}H${w}` +
        [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5]
          .map((i) => `M${f1(mid + i * 34 * u)} ${f1(kerb + 8 * u)}L${f1(mid + i * 62 * u)} ${h}`)
          .join(""),
    );
  return `${sky}${fly}${houses}${road}${A}${Z}${edge}${tiles}${wide ? at(165, 142, cockpit(theme, W, behind(W))) : at(80, 95.5, cockpit(theme, W, behind(W)), " scale(.74)")}`;
};
// 4. Broken again: at the small repair shop round the corner, with its front on a crate.
const SHOP = {
  light: {
    wall: "#8fc4b2",
    wall1: "#7bb3a4",
    lit: "#d9efcf",
    out: "#fff3c6",
    out1: "#f3cf8c",
    ledge: "#fff0cd",
    shut: "#7fb3a6",
    win: "#d9a877",
    floor: "#c9ab8b",
    floor1: "#a98a78",
    sun: "#ffe6a4",
    roof: "#8397ad",
    roof1: "#a9bac9",
    roof2: "#667b94",
    post: "#8b5c50",
    post1: "#b9825e",
    lamp: "#eef3ea",
    cord: "#3a4666",
    w: "#b9825e",
    w1: "#dba873",
    w2: "#8b5c50",
    w3: "#5f4047",
    tube: "#4a5478",
    tube1: "#8490b4",
    tube2: "#3d466a",
    patch: "#dcb59c",
    patch1: "#ff9a55",
    metal: "#d9e4e8",
    cloth: "#4f93bd",
    cloth1: "#3a78a3",
    can: ["#f2813a", "#4f93bd", "#fff3cc", "#d9662f"],
  },
  dark: {
    wall: "#245761",
    wall1: "#1d4955",
    lit: "#7fb5a4",
    out: "#2f4a72",
    out1: "#223556",
    ledge: "#3d5a80",
    shut: "#2c4a63",
    floor: "#574a5c",
    floor1: "#3f364d",
    sun: "#c79a72",
    roof: "#2c4159",
    roof1: "#3f5a74",
    roof2: "#1c2c42",
    post: "#3d2f3f",
    post1: "#6b4a48",
    lamp: "#fffbe0",
    cord: "#0e1a31",
    win: "#ffd27a",
    w: "#a1704f",
    w1: "#c48f61",
    w2: "#6b4a48",
    w3: "#33263a",
    tube: "#27335a",
    tube1: "#5d709d",
    tube2: "#1d2748",
    patch: "#c29a86",
    patch1: "#f5914c",
    metal: "#9fb3c4",
    cloth: "#3f7ba3",
    cloth1: "#2c5d83",
    can: ["#d9703a", "#3f7ba3", "#d9cdb2", "#b5552e"],
  },
};
// the inner tube, thin and slack, hung twice over its nail. Three small patches, the lowest is new
const tube = (W, x, y) =>
  at(
    x,
    y,
    `${L(W.tube2, 2.6, "M0 0C8 4 9 16 8 28C7 41 1 45 -3 44C-9 43 -10 34 -8 23C-6 11 -4 2 0 0")}${L(W.tube, 2.8, "M0 0C10 1 13 18 15 33C17 50 9 62 -2 61C-14 60 -18 46 -15 31C-12 15 -9 1 0 0")}${L(W.tube, 2, "M-15 31L-20 29.500")}${O(W.metal, 0, 0, 1.8)}${[
      [-12.5, 19, 16, W.patch],
      [14, 25, -8, W.patch],
      [12, 54, 34, W.patch1],
    ]
      .map(
        ([a, b, turn, c]) =>
          `<rect transform="translate(${a} ${b}) rotate(${turn})" fill="${c}" x="-2.300" y="-3.500" width="4.600" height="7" rx="1.200"/>`,
      )
      .join("")}`,
  );
// an open-ended spanner on its nail
const spanner = (W, x, y, k) =>
  at(
    x,
    y,
    [
      [2.5, 2.5, W.wall1],
      [0, 0, W.metal],
    ]
      .map(([a, b, c]) =>
        at(
          a,
          b,
          `${ring(c, 4.2, 3.4)}${P(c, "M-2.600 5H2.600V31C5.500 33 8.500 37 8 43L4.800 47L3.400 40.500L0 38L-3.400 40.500L-4.800 47L-8 43C-8.500 37 -5.500 33 -2.600 31Z")}`,
        ),
      )
      .join("") + O(W.w3, 0, -1.5, 1.6),
    ` scale(${k})`,
  );
const crate = (W, x, y, w, h) =>
  B(W.w3, x + 1, y + 1, w - 2, h - 1) +
  [0, 1, 2].map((i) => B(i ? W.w : W.w1, x, f1(y + i * h * 0.36), w, f1(h * 0.28))).join("") +
  B(W.w2, x + 1.5, y, 3.5, h) +
  B(W.w2, x + w - 5, y, 3.5, h);
const turned = (w, html) => `<g transform="translate(${w}) scale(-1 1)">${html}</g>`;
const broken = (wide, theme) => {
  const W = SHOP[theme],
    C = BIKE[theme],
    dark = theme === "dark";
  const loose = (x, y, k) =>
    `<g transform="translate(${x} ${y}) rotate(-8) scale(${f1(k * 92) / 100} ${k})"><g data-part="loose wheel">${wheel(C, 1)}</g></g>`;
  const rig = (x, y, k, o) =>
    at(x, y, bike({ theme, off: 1, hats: [SEAT], low: 1, ...o }), ` scale(${k})`);
  const ribs = (n, step, h, lean) =>
    P(
      W.roof2,
      Array.from(
        { length: n },
        (_, i) => `M${i * step} 0h${step * 0.3}l${-lean} ${h}h${-step * 0.3}Z`,
      ).join(""),
    ) +
    P(
      W.roof1,
      Array.from(
        { length: n },
        (_, i) => `M${f1(i * step + step * 0.5)} 0h${step * 0.2}l${-lean} ${h}h${-step * 0.2}Z`,
      ).join(""),
    );
  const sheet = (w, h, step, lean) =>
    B(W.roof, 0, 0, w, h) + ribs(Math.ceil(w / step) + 1, step, h, lean) + B(W.w2, 0, h, w, 2.5);
  if (!wide)
    return turned(
      164,
      `${B(W.wall, 0, 0, 164, 84)}${dark ? P(W.lit, "M14 9H44C70 28 94 56 100 84H0V18Z") : P(W.lit, "M0 0H52L80 84H0Z")}${B(W.floor, 0, 82, 164, 30)}${dark ? O(W.sun, 52, 99, 76, 10) : P(W.sun, "M0 82H79L102 112H0Z")}${B(W.lamp, 13, 13, 32, 3)}${P(W.floor1, "M10 109L30 102H164V110H12Z")}${crate(W, 72, 89.5, 25, 18)}${rig(84, 108, 0.66, { low: 1 })}${loose(31, 82, 0.92)}${P(W.w2, "M42 108H54L52 102Z")}${sheet(164, 8, 10, 3)}`,
    );
  const outside = `${B(W.out, 0, 0, 58, 128)}${B(W.out1, 0, 42, 46, 86)}${B(W.ledge, 0, 39, 49, 4)}${B(W.ledge, 0, 78, 49, 3)}${P(W.win, "M9 51h9v16h-9ZM29 51h9v16h-9Z")}${P(W.shut, "M4 51h5v16h-5ZM18 51h5v16h-5ZM24 51h5v16h-5ZM38 51h5v16h-5Z")}${L(W.cord, 1, "M0 26Q28 34 56 24M0 31Q28 39 56 27")}`;
  const chair = at(
    28,
    145,
    `${P(W.floor1, dark ? "M-14 0H14L-4 4H-28Z" : "M-14 0H14L32 4H0Z")}${L(W.metal, 2, "M-12 0L9 -26L12 -50M14 0L-10 -27M12 -50L9 -27")}${P(W.cloth, "M7 -50L16 -51L13 -34L5 -33Z")}${P(W.cloth1, "M-15 -30L10 -28L9 -24.500L-15 -26Z")}${at(-4, -38.5, helmet(C, 0), " scale(.58)")}`,
    " scale(1.5)",
  );
  const wall = `${B(W.wall, 56, 0, 286, 128)}${dark ? P(W.lit, "M136 18H196C232 44 256 88 262 128H61V44C84 30 110 20 136 18Z") : P(W.lit, "M56 0H120L172 128H56Z")}${B(W.wall1, 56, 118, 286, 9)}`;
  return turned(
    342,
    `${outside}${wall}${B(W.floor, 0, 127, 342, 41)}${dark ? O(W.sun, 160, 145, 136, 15) : P(W.sun, "M0 127H168L196 168H0Z")}${P(W.post, "M54 0H61V130H54Z")}${B(W.post1, 54, 0, 2.5, 130)}${L(W.cord, 1, "M146 10V20M190 10V20")}${B(W.lamp, 136, 19, 60, 4)}${tube(W, 84, 27)}${spanner(W, 110, 32, 0.6)}${spanner(W, 122, 32, 0.5)}${spanner(W, 132, 32, 0.42)}${chair}${P(W.floor1, dark ? "M160 141L138 135H110L120 142Z" : "M130 141L154 135H178L166 142Z")}${P(W.floor1, "M70 165L96 157H342V168H74Z")}${crate(W, 149, 136, 37, 28)}${rig(166, 165, 1.02, { hats: [] })}${loose(92, 134, 1.08)}${P(W.w2, "M104 165H119L117 157Z")}${sheet(342, 10, 15, 4)}`,
  );
};
const SCENE = { motorbike, "rain-ride": rain, traffic, broken };
const SIZE = { tile: [164, 112], wide: [342, 168] };
const draw = ({ name, format, theme }) =>
  `<svg viewBox="0 0 ${SIZE[format].join(" ")}">${SCENE[name](format === "wide", theme)}</svg>`.replace(
    /-?\d*\.\d+/g,
    (v) => String(+v).replace(/^(-?)0\./, "$1."),
  );
export default { names: Object.keys(SCENE), draw, bike };
