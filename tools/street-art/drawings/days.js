// Small pictures of a day: 44 days and 6 answers to "What is coming next?". Each says one sentence with one or two large things.
import { still } from "../../../apps/web/src/features/words/moving/still.ts";
import { Cook, cookActs } from "../../../apps/web/src/features/words/moving/hobbies/cook.tsx";
import {
  DoMuayThai,
  doMuayThaiActs,
} from "../../../apps/web/src/features/words/moving/hobbies/do-muay-thai.tsx";
import {
  GoToTheGym,
  goToTheGymActs,
} from "../../../apps/web/src/features/words/moving/hobbies/go-to-the-gym.tsx";
import {
  GoToTheSea,
  goToTheSeaActs,
} from "../../../apps/web/src/features/words/moving/hobbies/go-to-the-sea.tsx";
import { Hike, hikeActs } from "../../../apps/web/src/features/words/moving/hobbies/hike.tsx";
import {
  PlayGames,
  playGamesActs,
} from "../../../apps/web/src/features/words/moving/hobbies/play-games.tsx";
import { Swim, swimActs } from "../../../apps/web/src/features/words/moving/hobbies/swim.tsx";
import {
  TakePhotos,
  takePhotosActs,
} from "../../../apps/web/src/features/words/moving/hobbies/take-photos.tsx";
import {
  WalkAroundMarkets,
  walkAroundMarketsActs,
} from "../../../apps/web/src/features/words/moving/hobbies/walk-around-markets.tsx";
import {
  WatchFilm,
  watchFilmActs,
} from "../../../apps/web/src/features/words/moving/hobbies/watch-film.tsx";
import { Read, readActs } from "../../../apps/web/src/features/words/moving/hobbies/read.tsx";
import { Hot, hotActs } from "../../../apps/web/src/features/words/moving/talk/hot.tsx";
import { Rain, rainActs } from "../../../apps/web/src/features/words/moving/talk/rain.tsx";
import { WorkCat } from "../../../apps/web/src/features/words/moving/work-cat.tsx";
import {
  C,
  E,
  L,
  P,
  R,
  ant,
  at,
  bowl,
  box,
  brown,
  brown2,
  cabinet,
  cart,
  cat,
  coat2,
  coffee,
  coral,
  coral2,
  cream,
  cream2,
  flipped,
  green,
  green2,
  lyingHelmet,
  inTheme,
  inksOf,
  lunch,
  motorbike,
  mouseHead,
  navy,
  navy2,
  pink,
  pink2,
  place,
  purple,
  purple2,
  red,
  red2,
  riderHead,
  steam,
  steel,
  steel2,
  tortoise,
  tortoiseShell,
  umbrella,
  wheel,
  wok,
  wood,
  wood2,
  wall,
  ground,
  yellow,
  yellow2,
} from "./one-hand.js";

const width = 72;
const height = 64;

/** Wall, ground and the flat shadow of what stands at `x`. */
const on = (tone, x, rx, y = 54, floor = 45) =>
  place(tone, floor) + (rx === 0 ? "" : E(tone[2], x, y, rx, 1.9));

const sunshade = still(GoToTheSea, { acts: goToTheSeaActs, only: ["sunshade"] });
const sunbather = still(GoToTheSea, { acts: goToTheSeaActs, only: ["walker"] });
const swimmer = still(Swim, { acts: swimActs, step: 1, only: ["swimmer"] });
const octopus = still(PlayGames, { acts: playGamesActs, step: 1, only: ["octopus"] });
const bookworm = still(Read, { acts: readActs, step: 1, only: ["worm"] });
const hiker = still(Hike, { acts: hikeActs, step: 1, only: ["hiker"], without: ["friend"] });
const cook = still(Cook, {
  acts: cookActs,
  step: 1,
  only: ["bear-way", "pan"],
  without: ["topping"],
});
const strongChick = still(GoToTheGym, { acts: goToTheGymActs, step: 2, only: ["strong"] });
const kicker = still(DoMuayThai, { acts: doMuayThaiActs, step: 1, only: ["cat", "bag"] });
const dachshund = still(WalkAroundMarkets, { acts: walkAroundMarketsActs, step: 0, only: ["dog"] });
const giraffe = still(TakePhotos, { acts: takePhotosActs, step: 0, only: ["giraffe"] });
const fox = still(WatchFilm, { acts: watchFilmActs, step: 1, only: ["fox"] });
const bucket = still(WatchFilm, { acts: watchFilmActs, step: 1, only: ["bucket"] });
const hot = still(Hot, { acts: hotActs, step: 1, without: ["sun"] });
const rain = still(Rain, { acts: rainActs, step: 1 });
const typist = still(WorkCat).replaceAll("#dfe8f4", "#a9bddb").replaceAll("#c3d3e8", "#86a0c6");

const sun = (x, y, s = 1) =>
  at(
    x,
    y,
    s,
    L(
      "#f0a63c",
      4,
      "M0-17V-22M12-12L15.500-15.500M17 0H22M12 12L15.500 15.500M0 17V22M-12 12L-15.500 15.500M-17 0H-22M-12-12L-15.500-15.500",
    ) + C(yellow, 0, 0, 13),
  );
const candle = (x, y, h, colour) =>
  R(colour, x - 1.8, y - h, 3.6, h, 1.2) +
  P(
    yellow,
    `M${x} ${y - h - 8}C${x + 4} ${y - h - 3} ${x + 2.5} ${y - h} ${x} ${y - h}S${x - 4} ${y - h - 3} ${x} ${y - h - 8}Z`,
  );
const car = (k, body, shade) =>
  P(shade, "M-15-15C-13-23-10-25-5-25H5C10-25 13-23 15-15Z") +
  P(k.pane, "M-11-15C-10-21-8-22-4-22H4C8-22 10-21 11-15Z") +
  P(body, "M-18-5V-12Q-18-16-14-16H14Q18-16 18-12V-5Q18-3 16-3H-16Q-18-3-18-5Z") +
  R(k.tyre, -15, -4, 7, 5, 1.5) +
  R(k.tyre, 8, -4, 7, 5, 1.5) +
  R("#ff8f72", -16, -12, 6, 3.4, 1) +
  R("#ff8f72", 10, -12, 6, 3.4, 1);
/** The bus whole, its front to the left, with somebody at its one large window. */
const wholeBus = (k, rider) =>
  P(red, "M3 19Q4 12 11 12H64Q69 12 69 17V53H3Z") +
  P(cream, "M4 18H69V38H3Z") +
  R(red2, 3, 48, 66, 5) +
  R(green, 3, 38, 66, 2.5) +
  P(k.pane, "M6.500 21H14V36H5Z") +
  R(k.pane, 17.5, 21, 9, 15, 1.5) +
  R(k.pane, 56.5, 21, 9, 15, 1.5) +
  R(k.pane, 29.5, 16.5, 24, 21.5, 2) +
  rider +
  R(steel, 28.5, 37, 26, 2.5, 1.2) +
  C(yellow, 6.5, 45, 2) +
  wheel(k, 18, 53, 6.5) +
  wheel(k, 54, 53, 6.5);
const laptop = (screen) =>
  R(navy, -24, -38, 48, 34, 3) +
  R("#dfe8f4", -21, -35, 42, 28, 1) +
  screen +
  P(steel, "M-29-4H29L27-.500Q27 0 25 0H-25Q-27 0-27-.500Z");
const plane =
  P(steel2, "M-4-2L-16 12H-9L8-2Z") +
  P("#ffffff", "M-27-9C-10-11 12-11 20-7C26-4 26 0 18 1H-14C-22 0-26-4-27-9Z") +
  P(steel, "M-22-4C-10-2 10-2 23-3C23 0 21 1 18 1H-14C-18 0-20-1-22-4Z") +
  P(coral, "M-27-9L-33-21H-26L-16-10Z") +
  [-11, -4, 3, 10].map((x) => C("#7fa3cf", x, -5.5, 1.5)).join("") +
  P(coral2, "M0-1L-12 9H-6L10-1Z");
const suitcase = (h = 26) =>
  L(purple2, 2.6, `M-5 ${-h}V${-h - 8}H5V${-h}`) +
  R(purple, -11, -h, 22, h - 2, 3.5) +
  P(purple2, `M5 ${-h}H7.500Q11 ${-h} 11 ${3.5 - h}V-5.500Q11-2 7.500-2H5Z`) +
  R(navy, -9, -3, 5, 3, 1.5) +
  R(navy, 4, -3, 5, 3, 1.5);
const mug = (colour) =>
  L(colour, 2.6, "M6-10H9Q11-10 11-7.500T9-4H6") +
  R(colour, -7, -13, 14, 13, 2.5) +
  R("#8a5a3a", -5.5, -13, 11, 2, 1);
const chair = (colour, shade) =>
  L(shade, 3, "M-8 0V-12M8 0V-12") +
  R(colour, -11, -15, 22, 5, 2) +
  P(colour, "M-11-36Q-11-39-8-39H-7V-12H-11Z");
const leaves = (x, y, s, colour = "#7f9d42") =>
  at(
    x,
    y,
    s,
    [-70, -35, 0, 35, 70]
      .map((turn) => at(0, 0, 1, P(colour, "M0 0C-5-7-3-15 0-19C3-15 5-7 0 0Z"), turn))
      .join(""),
  );
const pineapple =
  leaves(0, -19, 0.7) + E("#f0ac3a", 0, -10, 8, 10) + L("#c97a2f", 1.2, "M-6-14L4-3M5-17L-6-5");
const tower = (colours, w, h) =>
  colours.map((colour, i) => R(colour, -w / 2 + ((i * 7) % 5) - 2, -(i + 1) * h, w, h, 1)).join("");

/** The ant when it carries something: light enough for the evening, with six legs that one can count. */
const carrier =
  L(
    "#a85a45",
    1.5,
    "M-4-5L-10-3L-12 0M-1-5L-4-2L-5 0M2-5L5-2L6 0M5-6L11-4L13 0M-6-6L-14-6L-17 0M6-7L14-8L18 0",
  ) +
  ant
    .replace(/<path[^>]*stroke-width="1.1"[^>]*\/>/g, "")
    .replaceAll("#6b3a33", "#a85a45")
    .replaceAll("#854b40", "#cf7a5f");

/** Two eyes in the dark. */
const eyes = (x, y, s) =>
  at(
    x,
    y,
    s,
    [-7, 7]
      .map((dx) => E("#fff3c4", dx, 0, 4.4, 5.4) + E("#33201c", dx + 0.8, 0.5, 2.2, 3.4))
      .join(""),
  );

const pictures = {
  park: (k) =>
    wall(k.blue[0]) +
    ground("#9dbb7c", 40) +
    ground(k.sand, 51) +
    P("#6b4a3a", "M12 47C14 38 14 34 13 26H21C20 34 20 38 22 47Z") +
    P(
      "#7f9d5a",
      "M17 2C26 0 32 5 32 11C39 14 38 26 31 28C27 33 21 32 17 30C12 33 6 32 4 28C-4 26-5 15 2 12C3 5 10 1 17 2Z",
    ) +
    P("#68874a", "M32 11C39 14 38 26 31 28C27 33 21 32 17 30C26 29 32 22 32 11Z") +
    L(navy2, 2.4, "M50 48V26M68 48V26") +
    R("#4a8fd0", 47, 24, 23, 4.5, 1.5) +
    R("#4a8fd0", 47, 30.5, 23, 4.5, 1.5) +
    R("#2f6fb0", 46, 38, 25, 4, 1.5) +
    E(k.isLight ? "#d9c391" : "#5f4f38", 23, 59, 18, 1.8) +
    at(-20.5, 59, 0.41, dachshund),
  birthday: (k) =>
    on(k.rose, 36, 25) +
    candle(24, 33, 5, pink) +
    candle(34, 33, 5, "#8fb6dc") +
    candle(47, 33, 15, pink) +
    P(cream, "M16 33H56V48Q56 50 54 50H18Q16 50 16 48Z") +
    P(cream2, "M46 33H56V48Q56 50 54 50H46Z") +
    P(
      pink,
      "M15 33Q15 30 18 30H54Q57 30 57 33V37C57 42 50 42 50 38C50 44 43 44 43 38C43 42 36 42 36 38C36 44 29 44 29 38C29 42 22 42 22 38C22 42 15 42 15 37Z",
    ) +
    R("#ffffff", 9, 50, 54, 3.5, 1.7),
  taxi: (k) =>
    on(k.leaf, 36, 30) +
    at(
      0,
      0,
      1,
      at(35, 27, 0.66, cat.face) +
        at(35, 14.5, 1, R(yellow, -7, -5, 14, 6, 2) + R("#ffffff", -4, -3.5, 8, 3, 1)) +
        P(pink2, "M12 40C14 31 17 30 20 30H23V40ZM47 30C53 31 56 35 58 40H45Z") +
        P(k.pane, "M15.500 39C17 33 19 32 21 32V39ZM48 32C52 33 54 36 55.500 39H48Z") +
        P(pink, "M6 42Q6 38 11 38H59Q66 39 67 44V49Q67 51 65 51H8Q6 51 6 49Z") +
        P(pink2, "M6 45H67V49Q67 51 65 51H8Q6 51 6 49Z") +
        R(yellow, 63, 42, 4, 3.5, 1) +
        R("#ffffff", 33, 41.5, 6, 1.8, 0.9),
      0,
    ) +
    wheel(k, 18, 50, 6) +
    wheel(k, 54, 50, 6),
  parcel: (k) => on(k.rose, 36, 19) + at(33, 37, 1, box(42, 28)) + at(33, 54, 1.5, carrier),
  "island-boat": (k) =>
    wall(k.blue[0]) +
    ground(k.sea, 40) +
    at(32, 53, 0.86, tortoise) +
    L(wood, 3, "M30 24C29 19 30 16 32.500 13") +
    leaves(32.5, 15, 0.62, "#8fb26e") +
    P(k.sea, "M0 46Q6 43 12 46T24 46T36 46T48 46T60 46T72 46V140H0Z") +
    P(k.sea2, "M0 53Q9 50 18 53T36 53T54 53T72 53V140H0Z"),
  "power-cut": (k) => {
    const [back, glow, table] = k.isLight
      ? ["#3c3f66", "#575784", "#7b5a55"]
      : ["#211d3c", "#3b3561", "#5f4447"];
    return (
      wall(back) +
      C(glow, 23, 26, 20) +
      ground(table, 48) +
      P("#ffb347", "M23 12C29 19 28 25 23 25S17 19 23 12Z") +
      P("#fff3c4", "M23 17C26 21 25 24.500 23 24.500S20 21 23 17Z") +
      R(cream, 18.5, 26, 9, 22, 2) +
      R(cream2, 24, 26, 3.5, 22, 1.7) +
      E(steel, 23, 49, 10, 2.5) +
      eyes(52, 27, 1) +
      eyes(62, 44, 0.36)
    );
  },
  laundry: (k) =>
    on(k.blue, 36, 24) +
    L(steel2, 1.8, "M-2 10Q36 15 74 10") +
    [
      [-27, coral, coral2],
      [27, "#ffffff", steel],
    ]
      .map(([dx, colour, shade]) =>
        at(
          36 + dx * 0.78,
          11.5,
          0.86,
          P(colour, "M-10 1L-4 0Q0 4 4 0L10 1L14 9L8.500 11V18H-8.500V11L-14 9Z") +
            P(shade, "M4 0L10 1L14 9L8.500 11V18H4Z"),
        ),
      )
      .join("") +
    at(36, 36, 0.72, cat.asleep) +
    P("#8fb6dc", "M15 41H57L53 52Q52.500 54 50 54H22Q19.500 54 19 52Z") +
    P("#6d97c2", "M46 41H57L53 52Q52.500 54 50 54H42Z") +
    R("#a9cbe8", 13, 39.5, 46, 4, 2) +
    P(purple, "M21 42H27V49Q27 52 30 53T32 57H24Q21 55 21 51Z") +
    R(cream, 20.5, 41, 7, 3, 1),
  airport: (k) =>
    on(k.lilac, 20, 13) + at(45, 23, 0.84, plane, -16) + at(20, 54, 0.9, suitcase(26)),
  "video-call": (k) =>
    on(k.lilac, 34, 30) +
    at(
      34,
      54,
      1,
      laptop(
        R("#9cc3e0", -21, -35, 42, 28, 1) +
          P("#ffffff", "M-21-14Q-6-19 21-13V-8Q21-7 20-7H-20Q-21-7-21-8Z") +
          R(coral, -9, -25, 17, 12) +
          P("#ffffff", "M-13-24L-.500-33L12-24Z") +
          R(yellow, -5, -22, 5, 5) +
          R(wood2, 2, -20, 4, 7) +
          [
            [-16, -29],
            [-12, -20],
            [15, -30],
            [17, -20],
            [7, -33],
          ]
            .map(([x, y]) => C("#ffffff", x, y, 1.2))
            .join("") +
          C(red, 15, -13, 4) +
          L("#ffffff", 1.6, "M12.800-12.300Q15-14.300 17.200-12.300") +
          R(navy, 11, -33, 8, 10, 1) +
          C(yellow, 15, -28, 2.4),
      ),
    ),
  "nothing-special": (k) =>
    on(k.leaf, 36, 30) +
    at(
      36,
      54,
      1.08,
      [
        [-17, "#b0a862"],
        [10, "#c9c27a"],
      ]
        .map(([x, colour]) => R(colour, x, -7, 10, 7, 3))
        .join("") +
        tortoiseShell +
        P("#3d4f2b", "M8-9C8-20 21-20 21-9Z"),
    ) +
    eyes(51.5, 39.5, 0.4),
  "work-desk": (k) => on(k.blue, 0, 0, 0, 46) + at(-3, 56, 0.47, typist),
  market: (k) =>
    on(k.leaf, 35, 23) +
    L(red, 12, "M6 0V9M30 0V9M54 0V9") +
    L(cream, 12, "M18 0V9M42 0V9M66 0V9") +
    R(wood, -60, -6, 292, 7) +
    R(brown, 2, 31, 68, 14, 1) +
    at(11, 31, 0.72, pineapple) +
    at(
      21,
      31,
      0.5,
      P("#5d9e62", "M-12 0C-16-14-8-20 0-20S16-14 12 0Z") +
        L("#a8cf8f", 2.5, "M-4-18Q-7-9-4-1M5-18Q8-9 5-1"),
    ) +
    C("#eda257", 31, 27.5, 3.8) +
    C("#eda257", 39, 27.5, 3.8) +
    at(-15, 55, 0.52, dachshund) +
    at(
      61,
      46,
      0.8,
      L(wood2, 1.6, "M-6-5C-6-15 6-15 6-5") + P(brown, "M-9-6H9L7 5H-7Z") + C(red, 3, -6.5, 2.6),
    ),
  pool: (k) =>
    wall(k.blue[0]) +
    ground(k.sea, 34) +
    at(-38, 65, 0.72, swimmer) +
    P(k.sea, "M0 40Q6 37 12 40T24 40T36 40T48 40T60 40T72 40V140H0Z") +
    P(k.sea2, "M0 50Q9 47 18 50T36 50T54 50T72 50V140H0Z"),
  paperwork: (k) =>
    on(k.rose, 36, 27) +
    at(33, 54, 0.95, tortoise) +
    at(31, 20.5, 1, tower(["#8fb6dc", "#ffffff", coral, "#ffffff", "#8fb6dc"], 27, 3)),
  cinema: (k) =>
    wall(k.isLight ? "#8a4257" : "#4b2739") +
    R("#9fd0ea", 7, 8, 58, 30, 2) +
    C("#fbe08a", 50, 20, 7) +
    P("#7fb4d8", "M7 32Q24 24 40 32T65 31V36Q65 38 63 38H9Q7 38 7 36Z") +
    at(-31, 63, 0.72, fox) +
    at(-23, 63, 0.72, bucket) +
    ground(k.isLight ? "#6f3145" : "#391c2b", 62),
  "iced-coffee": (k) => on(k.rose, 36, 14) + at(36, 54, 0.95, coffee),
  "muay-thai": (k) =>
    on(k.rose, 28, 14) + L(steel2, 1.6, "M48.300-80V6") + at(-26, 55.5, 0.58, kicker),
  waterfall: (k) =>
    wall("#8a7a68") +
    ground(k.sea, 46) +
    P("#8a7a68", "M0-80H20V0C18 14 22 30 15 48H0Z") +
    P("#756655", "M72-80H52V0C55 14 50 30 57 48H72Z") +
    P("#b9def0", "M20-80H52V0C54 16 51 32 55 48H17C22 32 18 16 20 0Z") +
    P("#ffffff", "M25-80H30V22H26ZM43-80H47V26H43Z") +
    at(36, 35, 0.9, cat.face) +
    P(
      "#ffffff",
      "M18 21C17 13 26 8 36 9S55 13 54 21C51 25 47 22 45 19C41 23 37 22 35 18C31 23 27 22 26 19C24 24 20 24 18 21Z",
    ) +
    ground(k.sea, 50) +
    L("#ffffff", 2, "M12 50Q16 47 20 50T28 50M44 50Q48 47 52 50T60 50M22 56H30M44 57H54"),
  games: (k) => on(k.lilac, 36, 24) + at(-5, 56, 0.9, octopus),
  "work-cafe": (k) =>
    on(k.leaf, 36, 22) +
    at(26, 24, 0.66, mouseHead) +
    R(steel, 12, 27, 28, 17, 2) +
    C("#e4eaf3", 26, 35, 2) +
    at(51, 43.5, 1.25, mug(coral)) +
    steam(k.isLight ? "#ffffff" : "#b9cbbd", 48, 24, 0.55) +
    R(wood, 7, 43, 58, 4, 2) +
    R(wood2, 33, 47, 5, 7) +
    R(wood2, 25, 52, 21, 3, 1.5),
  "ill-home": (k) =>
    wall(k.lilac[0]) +
    R(k.isLight ? "#b9abdb" : "#5d5196", 2, 6, 68, 40, 7) +
    R(k.isLight ? "#ffffff" : "#d5d0ea", 5, 25, 43, 16, 7) +
    ground(k.isLight ? "#8fa9d8" : "#3f5a94", 36) +
    ground(k.isLight ? "#dfe8f4" : "#8fa3cc", 36).replace(/height="[^"]*"/, 'height="5"') +
    steam("#ffffff", 23, 22, 0.6) +
    at(26, 52, 1.4, bowl(coral)) +
    R(wood, 5, 51, 62, 4.5, 2.2) +
    at(
      57,
      51,
      0.95,
      at(
        1,
        -4,
        1,
        R("#ffffff", -3, -27, 6, 26, 3) + R(red, -1.2, -19, 2.4, 15, 1.2) + C(red, 0, -3.5, 3.6),
        8,
      ) +
        R("#a9d3e0", -7, -12, 14, 12, 2) +
        R("#d3ebf2", -7, -14, 14, 3, 1.5),
    ),
  "shopping-centre": (k) =>
    wall(k.lilac[0]) +
    P(k.lilac[1], "M0 140V58L72 24V140Z") +
    P(navy2, "M-2 57H8V52H18V47H28V42H38V37H48V32H58V27H74V36L-2 72Z") +
    at(-22, 64, 0.5, dachshund, -26.5) +
    at(
      45,
      30,
      0.8,
      L(wood2, 1.8, "M-4-15C-4-21 4-21 4-15") +
        R(yellow, -8, -15, 16, 16, 1.5) +
        P(yellow2, "M3-15H8V1H3Z"),
    ),
  gym: (k) => on(k.lilac, 36, 14) + at(-58, 62.3, 0.73, strongChick),
  "motorbike-ride": (k) =>
    on(k.blue, 35, 26) +
    at(35, 54, 0.5, motorbike(k)) +
    at(22, 33, 0.57, tortoiseShell) +
    at(37, 15.5, 0.45, riderHead) +
    L("#b0a862", 4, "M31 30L44 24.500"),
  "traffic-jam": (k) =>
    on(k.rose, 0, 0, 0, 22) +
    at(36, 25, 0.9, car(k, yellow, yellow2)) +
    at(12, 37, 1.15, car(k, "#8fb6dc", "#6d97c2")) +
    at(60, 37, 1.15, car(k, coral, coral2)) +
    E(k.rose[2], 37, 55, 23, 1.9) +
    at(34, 55, 0.74, tortoise),
  massage: (k) =>
    on(k.leaf, 36, 31) +
    R(coral, 4, 51, 64, 4, 2) +
    R(coral2, 4, 53, 64, 2, 1) +
    at(33, 51, 0.82, tortoise) +
    at(
      31,
      21,
      1.25,
      P(cream, "M-9-4C-9-10-3-11 0-12C3-11 9-10 9-4S5 1 0 1S-9 2-9-4Z") +
        P(cream2, "M3-11C9-10 9-8 9-4S5 1 0 1C6-1 6-8 3-11Z") +
        L(brown2, 1.4, "M-3-10.500C-5-6-4-2-2 1M0-11V1") +
        R(wood, -2, -17, 4, 6, 2) +
        R(red, -4.5, -13, 9, 2.8, 1.4),
    ),
  mountains: (k) =>
    wall(k.blue[0]) +
    P(k.isLight ? "#b9d0c0" : "#2f5a5c", "M20 56Q40 2 60 18T100 40V90H20Z") +
    P(k.isLight ? "#9cbfa4" : "#39696a", "M30 60Q52 16 84 30V90H30Z") +
    R("#ffffff", 44, 24, 22, 3.6, 1.8) +
    R("#ffffff", 52, 29, 24, 3.6, 1.8) +
    P("#8fb26e", "M0 58L72 36V140H0Z") +
    P("#76995a", "M0 62L72 44V140H0Z") +
    at(-37, 63, 0.66, hiker),
  "cooked-home": (k) =>
    on(k.rose, 0, 0) +
    R(green2, 38, 42, 40, 100, 1) +
    R("#e4ebf5", 35, 39, 42, 4, 1) +
    at(-36, 62, 0.74, cook),
  haircut: (k) =>
    on(k.blue, 0, 0, 0, 66) +
    at(31, 32, 0.9, cat.face) +
    P(
      "#7a4a33",
      "M19 22C16 13 22 9 28 9C29 3 36 0 40 4C46 0 53 3 51 9C49 13 46 14 43 15C44 18 43 20 42 21Q39 18 36 20.500Q32 17.500 28 21Q24 18.500 19 22Z",
    ) +
    P(
      "#63392a",
      "M40 4C46 0 53 3 51 9C49 13 46 14 43 15C44 18 43 20 42 21Q39 18 36 20.500C41 15 42 9 40 4Z",
    ) +
    P("#ffffff", "M31 46C45 46 54 53 54 64V140H8V64C8 53 17 46 31 46Z") +
    P("#8fb6dc", "M16 51L22 48.500V140H16ZM28 46H34V140H28ZM40 48.500L46 51V140H40Z") +
    at(
      62,
      13,
      1,
      L(steel2, 2.6, "M-3-14L2 6M4-14L-2 6") +
        L(coral, 2.4, "M-3.500 6.500a3 3 0 1 0 .100 0M3.500 6.500a3 3 0 1 0 .100 0"),
      -72,
    ),
  "dinner-friends": (k) =>
    on(k.rose, 0, 0) +
    steam(k.isLight ? "#ffffff" : "#c9a0ae", 28, 23, 0.7) +
    P(steel, "M20 30H52V40Q52 45 47 45H25Q20 45 20 40Z") +
    P(steel2, "M42 30H52V40Q52 45 47 45H40Z") +
    R("#e4ebf5", 17, 28, 38, 4, 2) +
    L(steel2, 2.6, "M50 15L43 29") +
    C(steel2, 50.5, 14, 2.6) +
    at(10, 47, 0.72, bowl("#8fb6dc")) +
    at(62, 47, 0.72, bowl(pink)) +
    R(wood, -2, 46.5, 76, 5, 2) +
    R(wood2, 8, 51.5, 5, 22) +
    R(wood2, 59, 51.5, 5, 22),
  "heavy-rain": (k) => on(k.blue, 0, 0) + at(-21, 56, 0.66, rain),
  "long-walk": (k) =>
    wall(k.blue[0]) +
    P("#9dbb7c", "M0 30Q36 14 72 30V140H0Z") +
    P(
      k.sand,
      "M4 140L18 64C22 52 62 50 52 42C44 36 24 38 32 31C36 28 38 26 37 22.200H40C43 27 38 30 36 32C34 36 58 34 64 42C70 50 54 54 52 64L60 140Z",
    ) +
    at(33, 57, 0.66, cat.fromBehind),
  bus: (k) => on(k.blue, 36, 33, 57, 47) + wholeBus(k, at(41.5, 29, 0.47, cat.face)),
  "slept-in": (k) =>
    on(k.lilac, 36, 33, 54, 44) +
    R("#6b8bb5", 3, 43, 66, 10, 5) +
    at(34, 46, 0.66, cat.loaf(cat.asleep)),
  "very-hot": (k) => on(k.rose, 30, 23) + sun(57, 17, 0.62) + at(-12, 55, 0.66, hot),
  "convenience-store": (k) =>
    on(k.blue, 0, 0) +
    R("#ffffff", 5, 15, 62, 33) +
    R(navy2, 3, 8, 66, 9, 2) +
    R(pink, 3, 13, 66, 2.5) +
    R(k.pane, 9, 20, 14, 20, 1) +
    R(k.pane, 49, 20, 14, 20, 1) +
    R(k.isLight ? "#cfe6ee" : "#fff0c8", 26, 20, 20, 28) +
    R(steel2, 35, 20, 2, 28) +
    [
      [12, 26, coral],
      [17, 26, yellow],
      [12, 35, green],
      [17, 35, pink],
      [52, 26, purple],
      [57, 26, green],
      [52, 35, yellow],
      [57, 35, coral],
    ]
      .map(([x, y, colour]) => R(colour, x, y, 3.4, 5, 1))
      .join("") +
    E(k.blue[2], 38, 55, 24, 1.9) +
    at(34, 55, 0.47, cat.loaf(cat.asleep)),
  music: (k) =>
    wall(k.lilac[0]) +
    P(coat2, "M10 140V64Q10 50 32 50T54 64V140Z") +
    at(32, 36, 0.92, cat.asleep) +
    L(red, 4, "M8 34C4-2 60-2 56 34") +
    R(red2, 4, 28, 8, 17, 4) +
    R(red2, 52, 28, 8, 17, 4) +
    E(purple, 62, 19, 3.4, 2.7) +
    L(purple, 2, "M64.600 19V7L70 9.500"),
  "stayed-home": (k) =>
    on(k.leaf, 36, 26) +
    R(cream, 14, 26, 44, 28, 1) +
    R(cream2, 50, 26, 8, 28, 1) +
    P(red, "M36 6L66 28Q66 30 63 30H9Q6 30 6 28Z") +
    P(red2, "M36 6L66 28Q66 30 63 30H50Z") +
    R(wood, 19, 32, 30, 20, 2) +
    R(k.isLight ? "#bfe0ea" : "#ffd98a", 21.5, 34, 25, 16, 1) +
    at(34, 43.5, 0.5, cat.face) +
    R(wood, 17.5, 49.5, 33, 3, 1),
  "street-food": (k) =>
    on(k.rose, 36, 29) +
    R(navy, 6, 10, 60, 32, 4) +
    R("#263b55", 9, 13, 54, 26, 2) +
    [
      [15, 18],
      [28, 33],
      [41, 17],
      [57, 32],
      [20, 31],
      [50, 22],
    ]
      .map(([x, y]) => E("#ff8a4a", x, y, 4.5, 2.8))
      .join("") +
    L(steel2, 1.4, "M9 19H63M9 26H63M9 33H63") +
    [18, 36, 54]
      .map((x) =>
        at(
          x,
          0,
          1,
          R(cream2, -1.3, 9, 2.6, 47, 1.2) +
            [13, 21.5, 30]
              .map(
                (y) =>
                  P(
                    "#b9683a",
                    `M-5.500 ${y}Q0 ${y - 2} 5.500 ${y}L6 ${y + 7}Q0 ${y + 9}-6 ${y + 7}Z`,
                  ) + L("#e59a6a", 1.5, `M-3.500 ${y + 2}H0`),
              )
              .join(""),
        ),
      )
      .join(""),
  book: (k) =>
    on(k.leaf, 36, 30) +
    at(-32, 60, 0.9, bookworm) +
    P(red, "M4 31L36 35L68 31V52L36 55L4 52Z") +
    P("#fff8e6", "M7 28Q24 26 36 32V52Q24 47 7 49Z") +
    P("#f3e6c8", "M65 28Q48 26 36 32V52Q48 47 65 49Z") +
    L("#b9b4cf", 1.8, "M12 34Q22 33 31 37M12 40Q22 39 31 43M60 34Q50 33 41 37M60 40Q50 39 41 43"),
  visit: (k) =>
    on(k.leaf, 51, 20, 59, 48) +
    R(wood2, 3, 3, 32, 46) +
    R(k.isLight ? "#fff2cf" : "#ffdf9a", 6, 6, 26, 43) +
    P("#f2b266", "M9 49C9 38 13 33 19 33S29 38 29 49Z") +
    P(cream, "M14 49C14 42 16 39 19 39S24 42 24 49Z") +
    at(19, 26, 0.5, cat.face) +
    P(green2, "M32 6L41 2V53L32 49Z") +
    C(yellow, 38.5, 29, 1.5) +
    flipped(54.5, 59, 0.52, tortoise) +
    R(pink, 49.5, 27, 14, 13, 1.5) +
    R(red, 55, 27, 3, 13) +
    L(
      red,
      2,
      "M56.500 27C51.500 26 50.500 21 53.500 21S56.500 25 56.500 27C56.500 25 56.500 21 59.500 21S61.500 26 56.500 27",
    ),
  meeting: (k) =>
    on(k.blue, 0, 0) +
    R(steel2, 17, 2, 38, 27, 2) +
    R("#ffffff", 19.5, 4.5, 33, 22, 1) +
    [
      [24, 7, "#8fb6dc"],
      [31, 11, "#8fb6dc"],
      [38, 15, yellow],
      [45, 18, coral],
    ]
      .map(([x, h, colour]) => R(colour, x, 25 - h, 5, h, 1))
      .join("") +
    P("#b9c2cf", "M3 50C3 42 8 39 15 39S27 42 27 50Z") +
    at(15, 33, 0.52, mouseHead) +
    P("#f2b266", "M45 50C45 42 50 39 57 39S69 42 69 50Z") +
    at(57, 33, 0.58, cat.face) +
    R(wood, -2, 47, 76, 5, 2) +
    R("#ffffff", 29, 45, 15, 2, 1) +
    at(25, 47, 0.6, mug(navy2)) +
    at(50, 47, 0.6, mug(coral)),
  sea: (k) =>
    wall(k.blue[0]) +
    R(k.sea, 0, 30, width, 16) +
    R(k.sea2, 0, 30, width, 3) +
    P(k.sand, "M0 48Q20 42 40 45T72 44V140H0Z") +
    at(-1, 58, 0.72, sunshade) +
    at(-1, 58, 0.72, sunbather),
  skytrain: (k) =>
    on(k.blue, 54, 12) +
    R(steel2, -2, 33, 76, 5) +
    R(steel2, 12, 38, 7, 17) +
    R("#ffffff", -4, 14, 46, 19, 3) +
    P("#ffffff", "M30 14H40C48 16 50 24 50 33H30Z") +
    R(navy2, -4, 27, 53, 3) +
    R(coral, -4, 30, 54, 3) +
    [2, 13, 24].map((x) => R(k.pane, x, 18, 8, 7, 1.5)).join("") +
    P(k.pane, "M35 18H40C43 19 45 22 45.500 25H35Z") +
    at(-22, 55, 0.58, giraffe),
  "next-before-lunch": (k) =>
    on(k.lilac, 0, 0) +
    C(navy, 55, 19, 12) +
    C("#ffffff", 55, 19, 9.6) +
    L(navy, 2, "M55 19V12.500M55 19L51.500 14.500") +
    at(27, 51.5, 0.82, lunch) +
    R(wood, -2, 51.5, 76, 5) +
    R(wood2, -2, 54.5, 76, 2),
  "next-at-the-table": (k) =>
    on(k.rose, 0, 0) +
    at(8, 57, 0.95, chair("#8fb6dc", "#6d97c2")) +
    flipped(64, 57, 0.95, chair(pink, pink2)) +
    R(wood2, 33.5, 40, 5, 15) +
    R(wood, 10, 36, 52, 5, 2.5) +
    E("#ffffff", 36, 35.5, 13, 2.2) +
    at(
      36,
      2,
      1,
      P("#e59a4a", "M-11 31C-7 25 2 25 7 31L13 27V36L7 33C2 37-7 37-11 31Z") +
        L("#c4762c", 1.5, "M-3 28.500Q-1 31-3 34M2 28Q4 31 2 34") +
        C("#33201c", -7, 30.3, 1),
    ) +
    [17, 56]
      .map(
        (x) =>
          P("#ffffff", `M${x - 5} 33C${x - 4} 28 ${x + 4} 28 ${x + 5} 33Z`) +
          R("#8fb6dc", x - 6.5, 33, 13, 3, 1.5),
      )
      .join(""),
  "next-stall": (k) =>
    on(k.rose, 36, 28) +
    at(36, 33, 0.62, umbrella) +
    at(20, 34, 0.68, cabinet) +
    at(43, 34, 0.68, wok) +
    at(36, 33, 0.66, cart(k, 74)),
  "next-ride": (k) =>
    on(k.blue, 35, 27) + at(35, 54, 0.54, motorbike(k)) + at(21, 27.5, 0.5, lyingHelmet()),
  "next-home": (k) =>
    on(k.leaf, 36, 30) +
    at(12, 54, 0.95, chair(purple, purple2)) +
    flipped(60, 54, 0.95, chair("#9dbb5e", "#7f9d42")) +
    R(wood2, 34, 38, 4, 15) +
    R(wood, 23, 35, 26, 4, 2) +
    [30, 42]
      .map((x) =>
        at(
          x,
          35,
          1,
          L("#ffffff", 1.6, "M1-12L3-20") +
            P("#f0a05a", "M-4.500-13H4.500L3.500 0H-3.500Z") +
            P("#ffffff", "M-4.500-13H4.500L4.200-9Q0-7-4.200-9Z"),
        ),
      )
      .join(""),
  "next-nobody": (k) =>
    on(k.leaf, 36, 20) +
    R(wood, 3, 4, 6, 50, 2) +
    R(wood, 63, 4, 6, 50, 2) +
    L(cream2, 1.8, "M8 16L18 30M64 16L54 30") +
    P(coral, "M12 24C20 50 52 50 60 24C50 36 22 36 12 24Z") +
    P(cream, "M19 33C28 46 44 46 53 33C44 38 28 38 19 33Z") +
    P(yellow, "M21 32C21 25 34 23 37 30C39 36 24 41 21 32Z") +
    P(yellow2, "M33 26C36 27 38 31 36 34C33 37 27 38 24 36C32 35 34 31 33 26Z"),
};

export default {
  names: Object.keys(pictures),
  draw({ name, theme, width: size }) {
    const view = size === 44 ? "3 2.5 65 59.1" : `0 0 ${width} ${height}`;
    return `<svg viewBox="${view}" overflow="visible">${inTheme(theme, pictures[name](inksOf(theme)))}</svg>`;
  },
};
