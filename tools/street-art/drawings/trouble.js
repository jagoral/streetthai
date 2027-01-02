// What the gecko gets into trouble with. It hangs on his tail, and 0 0 is the point of the tail on which it hangs.
// The page moves `hung-bag` with the tail, and `moth` up and down in the bag.

const P = (fill, d) => `<path fill="${fill}" d="${d}"/>`;
const E = (fill, x, y, rx, ry) =>
  `<ellipse fill="${fill}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
const L = (stroke, width, d) =>
  `<path fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
const at = (x, y, drawing) => `<g transform="translate(${x} ${y})">${drawing}</g>`;
// The bag and the moth keep their colours in the evening. Only what shines gets a little softer.
const gleams = { light: "#ffffff", dark: "#eef3fa" };

const handles = L("#a3bfd8", 3.4, "M-9 14C-11 4-5-2.500 0-2.500S11 4 9 14");
const back =
  P(
    "#c4d9ea",
    "M-12 10L-5 15H5L12 10C12 20 17 28 16 38Q16 42 11 42H-11Q-16 42-16 38C-17 28-12 20-12 10Z",
  ) + P("#a3bfd8", "M12 10C12 20 17 28 16 38Q16 42 11 42H5C11 34 9 22 7 13.500Z");
const leaf = P("#6b8a3e", "M-10 38C-8 32 0 31 5 35C2 40-5 41-10 38Z");
const front = `<g opacity=".38">${P("#c4d9ea", "M-14.500 25C-5 28 6 28 14.500 25C16 30 16.500 34 16 38Q16 42 11 42H-11Q-16 42-16 38C-16.500 34-16 30-14.500 25Z")}</g>`;
const gleam = (theme) => L(gleams[theme], 2.2, "M-10 20L-12 30");

// brown, with its wings shut like a roof, as a moth sits: with bright open wings it would be a butterfly
const moth =
  L("#7a6350", 2, "M-2-8C-3-12-6-14-9-14M2-8C3-12 6-14 9-14") +
  P("#b39b80", "M0-7C-7-5-13 5-14 12C-8 14-3 13 0 9C3 13 8 14 14 12C13 5 7-5 0-7Z") +
  P("#8f775e", "M-9 2C-6 5-3 5 0 3C3 5 6 5 9 2L11 6C7 9 3 9 0 7C-3 9-7 9-11 6Z") +
  E("#7a6350", 0, 0, 2.6, 7) +
  E("#e9dcc6", 0, -7.5, 4.4, 3.6) +
  E("#33201c", -1.1, -8.9, 1.3, 1.3) +
  E("#33201c", 2.7, -8.9, 1.3, 1.3);

// where the tail is when he asks, and when he sleeps
const hung = (theme, x, y, inside) =>
  at(
    x,
    y,
    `<g data-part="hung-bag"><g transform="scale(1.2)">${handles}${back}${inside}${gleam(theme)}</g></g>`,
  );

export const emptyBag = (theme) => hung(theme, 55, 154.6, leaf);
export const mothInBag = (theme) =>
  hung(
    theme,
    54,
    152,
    leaf + at(0, 27.5, `<g data-part="moth"><g transform="scale(.9)">${moth}</g></g>`) + front,
  );
