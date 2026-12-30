import { box, dot, moved, named, oval, shape, stroke, tinted } from "../drawing.ts";
import { hillPath } from "../hill.ts";

export interface HouseParts {
  readonly hill: string;
  readonly house: string;
}

export function drawHouse(room: string): HouseParts {
  return {
    hill: `${tinted(shape(`${hillPath}V6000H-6400Z`, "#e3eddf") + `<path d="${hillPath}" fill="none" stroke="#cbdcc4" stroke-width="10"/>`, 1.07)}${tinted(palm(410, 156, 1.35) + palm(560, 170, 1), 0.8)}
${tinted(shape("M22 150H128C150 190 60 300 -160 420C-620 670 -900 860 -1200 2400H-3300C-2700 1200 -1500 700 -760 470C-260 310 10 230 22 150Z", "#f9f7f7"))}`,
    house: `${tinted(back(), 0.9)}<g>${room}</g>${tinted(frame + leaf, 0.45)}${tinted(front(), 0.7)}${shape("M18 127H110L124 150H4Z", "#ffcf70", 'id="street-door-light" fill-opacity="0"')}${tinted(plant(206, 117, 0.5) + plant(229, 117, 0.4), 0.5)}
<g>${shoes.map(([light, dark, x]) => moved(`translate(${x} 121.5)`, shoe(light, dark))).join("")}</g>`,
  };
}

export const highWall = { x: -640, y: -760, width: 1400, height: 890 };

export function drawHighWall(): string {
  const planks = Array.from({ length: 50 }, (_, index) => `M-640 ${-60 - index * 14}H760`);
  return named(
    "high-wall",
    box({ x: -640, y: -760, width: 1400, height: 700 }, "#395071") +
      box({ x: -640, y: -62, width: 504, height: 190 }, "#395071") +
      box({ x: 246, y: -62, width: 514, height: 190 }, "#395071") +
      stroke(planks.join(""), "#334968", 1.1),
  );
}

export function drawPin(): string {
  return `${oval({ x: 104, y: -8, wide: 13, high: 3.2 }, "#112d4e", 'fill-opacity=".2"')}${shape("M104 -9C100 -22 89 -28 89 -40A15 15 0 0 1 119 -40C119 -28 108 -22 104 -9Z", "#d6453d")}${shape("M108 -54.5C114.5 -52.8 119 -47 119 -40C119 -28 108 -22 104 -9C104 -22 113.5 -30 113.5 -42C113.5 -47 111.5 -51.5 108 -54.5Z", "#b2342f")}${dot(104, -40, 6, "#ffffff")}`;
}

const shoes = [
  ["#506e98", "#35506f", 24],
  ["#e2583e", "#b83f2c", 56],
] as const;

function shoe(light: string, dark: string): string {
  return `${moved("translate(5.5 -1.2)", box({ x: 0, y: -2.6, width: 19, height: 2.6, round: 1.3 }, dark) + stroke("M6.5 -2.6C8 -8 13 -8.5 16 -2.8", dark, 1.5))}${box({ x: 0, y: -2.8, width: 19.5, height: 2.8, round: 1.4 }, light)}${box({ x: 1.2, y: -2.8, width: 17, height: 0.9, round: 0.45 }, "#ffffff", 'fill-opacity=".35"')}${stroke("M6 -2.9C7.5 -9 13 -9.5 16.3 -3", "#ffffff", 1.7)}`;
}

const frame = `${shape("M13 11H115C118 11 120 13 120 16V117H110V20H18V117H8V16C8 13 10 11 13 11Z", "#8f6038")}${shape("M13 11H115C118 11 120 13 120 16H8C8 13 10 11 13 11Z", "#a87546")}${shape("M106.5 20H110V117H106.5Z", "#6b4a3e", 'fill-opacity=".35"')}`;

const leaf = `${shape("M110 20L141 12.5V126.5L110 117Z", "#b07c4c")}${shape("M137.5 13.3L141 12.5V126.5L137.5 125.4Z", "#8f6038")}${shape("M115.5 28L133.5 23.8V63L115.5 63.5ZM115.5 71L133.5 71V114.5L115.5 109.5Z", "#8f6038")}${shape("M117.5 30L133.5 26.3V63L117.5 63.4ZM117.5 73H133.5V114.5L117.5 110Z", "#9c6b40")}${dot(113.3, 68, 2.4, "#ffd83d")}${dot(112.7, 67.3, 0.8, "#fff0a3")}`;

function back(): string {
  const planks = Array.from({ length: 12 }, (_, index) => `M-136 ${-46 + index * 14}H246`);
  return `${shape("M-140 -78L55 -230L250 -78Z", "#f1f5fa")}${stroke("M-60 -92H170M-34 -112H144M-8 -132H118M18 -152H92M44 -172H66", "#dbe2ef", 1.6)}${stroke("M-164 -72L65 -250M274 -72L45 -250", "#506e98", 17)}${stroke("M-164 -72L62 -247.5", "#6b8bb5", 6, 'transform="translate(-1 -4.5)"')}${stroke("M65 -250L77 -268M45 -250L33 -268", "#506e98", 9)}
${box({ x: -140, y: -76, width: 390, height: 193 }, "#ffffff")}${stroke(planks.join(""), "#e9eef6", 1.1)}${shape("M-140 -76H250V-62H-140Z", "#dbe2ef")}${shape("M-172 -76L-138 -104H248L282 -76C282 -70 279 -68 275 -68H-165C-169 -68 -172 -70 -172 -76Z", "#6b8bb5")}${shape("M-172 -76H282C282 -70 279 -68 275 -68H-165C-169 -68 -172 -70 -172 -76Z", "#506e98")}
${box({ x: -146, y: -68, width: 10, height: 218 }, "#8f6038")}${box({ x: 246, y: -68, width: 10, height: 218 }, "#8f6038")}
${moved("translate(174 14)", `${box({ x: -4, y: -4, width: 54, height: 58, round: 3 }, "#8f6038")}<rect class="pane" width="46" height="50"/>${stroke("M23 0V50M0 25H46", "#8f6038", 3)}${shape("M-22 -5L-4 0V50L-22 57Z", "#506e98")}${shape("M68 -5L50 0V50L68 57Z", "#506e98")}`)}`;
}

function front(): string {
  const posts = [-120, -60, 200].map((x) => box({ x, y: 127, width: 9, height: 24 }, "#8f6038"));
  return `${box({ x: -150, y: 117, width: 410, height: 10 }, "#b07c4c")}${box({ x: -150, y: 117, width: 410, height: 3 }, "#c98f4e")}${box({ x: -150, y: 124.5, width: 410, height: 2.5 }, "#8f6038")}${shape("M-140 127H250V150H-140Z", "#35506f", 'fill-opacity=".55"')}${posts.join("")}
${box({ x: 4, y: 134, width: 142, height: 8.5, round: 2 }, "#c98f4e")}${box({ x: 4, y: 134, width: 142, height: 2.8, round: 1.4 }, "#dba967")}${box({ x: 4, y: 140, width: 142, height: 2.5, round: 1.2 }, "#a3703f")}${box({ x: 14, y: 142, width: 8, height: 9 }, "#8f6038")}${box({ x: 128, y: 142, width: 8, height: 9 }, "#8f6038")}`;
}

function plant(x: number, y: number, size: number): string {
  return moved(
    `translate(${x} ${y}) scale(${size})`,
    `${shape("M0 -24C-18 -30 -24 -44 -22 -56C-8 -52 0 -40 0 -24Z", "#6f8f35")}${shape("M0 -24C18 -30 24 -46 21 -60C6 -54 0 -40 0 -24Z", "#4f621a")}${shape("M0 -22C-6 -42 -4 -58 2 -70C9 -56 8 -40 0 -22Z", "#a6bf5f")}${shape("M-15 -26H15L11 0H-11Z", "#506e98")}${shape("M6 -26H15L11 0H4Z", "#35506f")}${box({ x: -17, y: -29, width: 34, height: 6, round: 3 }, "#6b8bb5")}`,
  );
}

export function palm(x: number, y: number, size: number): string {
  const turns = [
    "rotate(-52)",
    "scale(-1 1) rotate(-40)",
    "rotate(42)",
    "scale(-1 1) rotate(42)",
    "rotate(0)",
    "scale(-1 1)",
  ];
  const leaves = turns.map((turn, index) =>
    moved(
      turn,
      shape("M0 0C8 -18 30 -24 48 -6C32 -10 16 -8 0 0Z", index % 2 === 0 ? "#4f621a" : "#6f8f35"),
    ),
  );
  return moved(
    `translate(${x} ${y}) scale(${size}) translate(-40 -160)`,
    `${shape("M32 160C37 132 34 108 26 92L34 88C46 106 50 132 47 160Z", "#8f6038")}${shape("M41 160C45 132 42 108 31 89.5L34 88C46 106 50 132 47 160Z", "#6b4a3e", 'fill-opacity=".5"')}${moved("translate(30 92)", leaves.join(""))}`,
  );
}
