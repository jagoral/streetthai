// The round pictures of those who speak. Nobody is seen: each person is one thing of theirs on one colour. Golf has two, because he is only a door at first.
import {
  C,
  E,
  L,
  P,
  R,
  at,
  coffee,
  coral,
  coral2,
  cream,
  ground,
  inTheme,
  inksOf,
  navy,
  navy2,
  paper,
  pink,
  pink2,
  red,
  red2,
  steel,
  steel2,
  umbrella,
  wall,
  wood,
  yellow,
  yellow2,
} from "./one-hand.js";

/** One boxing glove that stands on its laced cuff, 40 wide. The middle of its foot is 0,0. */
const glove =
  P(red, "M-10-10C-15-22-14-42 4-43C19-43 22-26 14-10Z") +
  P(red2, "M10-42C20-38 21-25 14-10H4C11-20 14-32 10-42Z") +
  P(red2, "M-9-13C-12-15-13-19-12-23L-5-20C-5-17-6-14-9-13Z") +
  P(red, "M-8-13C-20-13-23-22-20-29C-18-34-10-33-10-26C-10-22-6-22-5-19C-4-15-5-13-8-13Z") +
  R(paper, -11, -12, 26, 12, 2.5) +
  L(steel2, 1.6, "M-2-10L6-2M6-10L-2-2") +
  at(3, -33, 1, R("#f6d3a8", -6, -2.2, 12, 4.4, 2.2) + R("#dba777", -2, -2.2, 4, 4.4), -24);
const leaf = (x, y, turn, s = 1) =>
  at(
    x,
    y,
    s,
    P("#86b063", "M0 0C-9-5-9-15 0-21C9-15 9-5 0 0Z") + P("#6b8a3e", "M0 0C9-5 9-15 0-21Z"),
    turn,
  );
const key = (front, back) =>
  P(back, "M-2.500 0H2.500V28L0 31L-2.500 28ZM2 17H8V21H2ZM2 24H7V28H2Z") +
  C(front, 0, 0, 8) +
  C(back, 0, -2.5, 2.6);

const people = {
  ploy: (k) => disc(k.lilac, 53, 12) + at(26.5, 54, 1.06, coffee, 4),
  cook: (k) =>
    wall(k.rose[1]) +
    R(steel2, 26.5, 34, 3, 40) +
    at(28, 51, 0.62, umbrella) +
    at(
      19,
      27,
      1,
      R(pink, -4, -4, 8, 8, 1) + P("#ffffff", "M-2.200-4H-.600V4H-2.200ZM1-4H2.600V4H1Z"),
      -16,
    ),
  driver: (k) =>
    disc(k.blue, 50, 18) +
    P(navy, "M22 24H46L43 49H26Z") +
    P(yellow, "M5 42C1 18 14 5 30 5C42 5 50 11 52 19L30 25C25 30 25 40 28 50H12Q6 50 5 42Z") +
    P(yellow2, "M5 42C4 36 4.500 31 6 26C7 36 14 44 28 50H12Q6 50 5 42Z") +
    P(
      k.isLight ? "#8ec4da" : "#a9d9ea",
      "M28 24.500L52.500 18C55 28 54 37 49 43L27 39C25.500 33 26 28 28 24.500Z",
    ) +
    P("#ffffff", "M45 23L49 22C50.500 28 50 33 47.500 38L44 37.400C46 33 46.500 28 45 23Z") +
    C(steel, 28.5, 26, 3.4),
  golf: (k) => disc(k.leaf, 51, 16) + at(28, 51, 1, glove),
  "golf-door": (k) =>
    wall(k.leaf[0]) +
    ground(k.leaf[1], 47) +
    R(wood, 11, 6, 34, 41.5, 2) +
    R("#ffe3a0", 14.5, 9.5, 27, 37.5, 1) +
    P(navy2, "M23 9.500H41.500V47H23Z") +
    P(navy, "M23 9.500H25V47H23Z") +
    C(yellow, 28.5, 29, 2.3) +
    P("#ffe3a0", "M14.500 47H23L19 56H7Z"),
  mint: (k) =>
    disc(k.rose, 51, 15) +
    L(k.isLight ? "#c98f8c" : "#d9a9ad", 2.6, "M29 16Q25 12 29 8M36 16Q32 12 36 8") +
    L("#3f7fb8", 5, "M39 28C50 26 50 43 38 42") +
    P("#5b9bd0", "M10 21H41L39 48Q39 51 36 51H15Q12 51 12 48Z") +
    P("#3f7fb8", "M32 21H41L39 48Q39 51 36 51H28Q32 45 32 21Z") +
    R("#dceaf6", 8.5, 19, 34, 4.5, 2.2) +
    leaf(18, 20, -38, 0.62) +
    leaf(18, 20, 24, 0.7) +
    leaf(18, 21, 190, 0.8),
  beam: (k) =>
    disc(k.blue, 51, 14) +
    L("#6b8a3e", 8, "M29 29H41V19") +
    L("#86b063", 8, "M27 33H14V23") +
    R("#86b063", 20, 9, 15, 32, 7.5) +
    P("#6b8a3e", "M29 9.200C33 10 35 13 35 16.500V40H29Z") +
    L(cream, 1.8, "M25 17V20M25 25V28M30.500 21V24M30.500 29V32") +
    C(pink, 23.5, 8, 3.6) +
    C(pink, 31.5, 8, 3.6) +
    C(pink, 27.5, 4.8, 3.6) +
    C(yellow, 27.5, 8, 2.4) +
    R(coral, 15, 36, 25, 15, 1.5) +
    P(coral2, "M33 36H40V49.500Q40 51 38.500 51H33Z") +
    R(steel, 13.5, 34, 28, 3.5, 1.7) +
    P(
      cream,
      "M18.500 43.500C21.500 40 26 40 29 43L32 40.500V46.500L29 44C26 47 21.500 47 18.500 43.500Z",
    ),
  landlady: (k) =>
    wall(k.lilac[1]) +
    at(24, 23, 0.95, key(steel, steel2), 24) +
    at(33, 23, 0.95, key(yellow, yellow2), -24) +
    L(coral, 3, "M28.500 22.500A8 8 0 1 1 28.600 22.500"),
  seller: (k) =>
    disc(k.leaf, 53, 13) +
    P("#86b063", "M28 14C20 13 18 8 18 4L24 7L28 1L32 7L38 4C38 8 36 13 28 14Z") +
    E(yellow, 28, 20, 9.5, 10) +
    L("#c98a2e", 1.8, "M21 14L35 26M21 26L35 14M28 11L37 19M28 29L19 21") +
    R(steel, 6, 28, 44, 4.5, 2.2) +
    R(steel2, 24, 32, 8, 4) +
    P("#3f8f8a", "M14 38Q14 35 17 35H39Q42 35 42 38L44 53H12Z") +
    C("#ffffff", 28, 44, 7.5) +
    L(red, 2.2, "M28 44L32 40"),
  guest: (k) =>
    wall(k.lilac[1]) +
    R("#2f6fb0", 9, 50, 38, 20) +
    R("#4a8fd0", 4, 44, 48, 7, 3.5) +
    L("#f6d78f", 5, "M15 23C15 11 25 11 26 21M24 21C25 9 36 10 36 21M34 21C36 13 42 14 42 23") +
    L("#d9a457", 1.5, "M18.500 21C19 15 23 15 24 21M27.500 21C28 13 33 14 33.500 21") +
    P(pink, "M8 22H48C46 36 38 44 33 44H23C18 44 10 36 8 22Z") +
    P(pink2, "M36 22H48C46 36 38 44 33 44H28C34 39 37 32 36 22Z") +
    L("#a5652f", 2.4, "M5 22.500L51 18.500M6 26L52 22.500"),
};

/** One colour, and the flat shadow of what stands on it. */
function disc([, strip, shade], y, rx) {
  return wall(strip) + E(shade, 28, y, rx, 2);
}

export default {
  names: Object.keys(people),
  draw: ({ name, theme }) =>
    `<svg viewBox="0 0 56 56">${inTheme(theme, people[name](inksOf(theme)))}</svg>`,
};
