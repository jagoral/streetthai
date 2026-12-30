import { box, dot, escaped, moved, named, oval, shape, stroke, type Box } from "../drawing.ts";
import { cart } from "../street-places.ts";

export interface StallOptions {
  readonly isPhone: boolean;
  readonly sign: string | undefined;
}

export interface StallParts {
  readonly sign: string;
  readonly stall: string;
  readonly rightPost: string;
  readonly rightEnd: string;
}

export function drawStall({ isPhone, sign }: StallOptions): StallParts {
  const eave = cart.eave - (isPhone ? 40 : 0);
  return {
    sign: sign === undefined ? "" : drawSign(sign, isPhone ? -846 : -812),
    rightPost: post(882, eave),
    rightEnd: rightSide(),
    stall: `${oval({ x: 450, y: 4, wide: 470, high: 16 }, "#a3b5d0", 'fill-opacity=".7"')}${post(18, eave)}
${moved(`translate(104 ${cart.top + 2})`, jar())}
${named("cat", moved(`translate(300 ${cart.top - counterInSeller * 4.3}) scale(4.3)`, seller()), 'class="hit"')}
${awning(eave)}${counter()}${moved(`translate(499 ${cart.top + 2}) scale(.9)`, limes())}`,
  };
}

export function drawSign(text: string, y = -812): string {
  const [x, width, height] = [528, 324, 142];
  return `<g>${stroke(`M${x + 44} ${y - 60}V${y + 6}M${x + width - 44} ${y - 60}V${y + 6}`, "#6b4a3e", 6)}${box({ x, y, width, height, round: 20 }, "#112d4e")}${box({ x: x + 9, y: y + 9, width: width - 18, height: height - 18, round: 13 }, "none", 'stroke="#6b8bb5" stroke-width="3.5"')}<text x="${x + width / 2}" y="${y + 103}" text-anchor="middle" lang="th" font-family="var(--font-thai)" font-size="96" fill="#ffffff" stroke="#ffffff" stroke-width="3" stroke-linejoin="round">${escaped(text)}</text></g>`;
}

function post(x: number, eave: number): string {
  const height = cart.top + 60 - eave;
  return (
    box({ x: x - 9, y: eave - 30, width: 18, height }, "#a3b5d0") +
    box({ x: x + 2, y: eave - 30, width: 7, height }, "#8197b8")
  );
}

function awning(eave: number): string {
  const stripes = 9;
  const [wide, narrow] = [980 / stripes, 860 / stripes];
  const top = eave - 190;
  const cloth = { blue: "", white: "", shade: "" };
  for (let index = 0; index < stripes; index++) {
    const [left, high] = [-40 + index * wide, 20 + index * narrow];
    const right = left + wide;
    const hem = `V${eave + 12}C${right} ${eave + 66} ${left} ${eave + 66} ${left} ${eave + 12}`;
    cloth[index % 2 === 0 ? "blue" : "white"] +=
      `M${high} ${top}H${high + narrow}L${right} ${eave}${hem}V${eave}Z`;
    cloth.shade += `M${left} ${eave}H${right}${hem}Z`;
  }
  const bulbs = Array.from(
    { length: stripes + 1 },
    (_, index) =>
      `<circle class="cart-bulb" cx="${-40 + index * wide}" cy="${eave + 26}" r="11" stroke-width="5"/>`,
  );
  return `${shape(cloth.blue, "#506e98")}${shape(cloth.white, "#ffffff")}${shape(cloth.shade, "#112d4e", 'fill-opacity=".1"')}${box({ x: 14, y: top - 12, width: 872, height: 22, round: 11 }, "#35506f")}${bulbs.join("")}`;
}

function counter(): string {
  const { top } = cart;
  return `${box({ x: 10, y: top + 30, width: 880, height: 320, round: 14 }, "#6b8bb5")}${box({ x: 36, y: top + 56, width: 828, height: 262, round: 22 }, "#f9f7f7")}${box({ x: -20, y: top, width: 940, height: 32, round: 8 }, "#c3cfe0")}${box({ x: -20, y: top, width: 940, height: 9, round: 4.5 }, "#f1f5fa")}${box({ x: 10, y: top + 32, width: 780, height: 9 }, "#112d4e", 'fill-opacity=".18"')}
${wheel(190)}`;
}

function rightSide(): string {
  const { top } = cart;
  return `${rightEnd({ x: 600, y: top + 30, width: 290, height: 320, round: 14 }, "#6b8bb5")}${box({ x: 790, y: top + 30, width: 100, height: 320, round: 14 }, "#506e98")}${rightEnd({ x: 560, y: top + 56, width: 304, height: 262, round: 22 }, "#f9f7f7")}${shape(`M812 ${top + 56}H842A22 22 0 0 1 864 ${top + 78}V${top + 296}A22 22 0 0 1 842 ${top + 318}H806C822 ${top + 240} 824 ${top + 140} 812 ${top + 56}Z`, "#e6ecf5")}
${rightEnd({ x: 560, y: top, width: 360, height: 32, round: 8 }, "#c3cfe0")}${rightEnd({ x: 556, y: top, width: 364, height: 9, round: 4.5 }, "#f1f5fa")}${box({ x: 600, y: top + 32, width: 290, height: 9 }, "#112d4e", 'fill-opacity=".18"')}${box({ x: 918, y: top + 10, width: 46, height: 14, round: 7 }, "#35506f")}${wheel(710)}`;
}

function rightEnd({ x, y, width, height, round = 0 }: Box, fill: string): string {
  const [right, bottom] = [x + width, y + height];
  return shape(
    `M${x} ${y}H${right - round}A${round} ${round} 0 0 1 ${right} ${y + round}V${bottom - round}A${round} ${round} 0 0 1 ${right - round} ${bottom}H${x}Z`,
    fill,
  );
}

function wheel(x: number): string {
  const size = 84;
  const spokes = [20, 80, 140].map(
    (turn) =>
      `<rect x="-1.6" y="${-size / 2}" width="3.2" height="${size}" fill="#a3b5d0" rx="1.6" transform="rotate(${turn})"/>`,
  );
  return moved(
    `translate(${x} ${-size})`,
    `${dot(0, 0, size, "#1d3350")}${dot(0, 0, size * 0.9, "none", `stroke="#35506f" stroke-width="${size * 0.07}" stroke-dasharray="${size * 0.2} ${size * 0.11}"`)}${dot(0, 0, size * 0.6, "#a3b5d0")}${dot(0, 0, size * 0.42, "#8197b8")}<g>${spokes.join("")}</g>${dot(0, 0, size * 0.2, "#dbe2ef")}${dot(0, 0, size * 0.08, "#8197b8")}`,
  );
}

function jar(): string {
  return `${box({ x: -52, y: -150, width: 104, height: 148, round: 20 }, "#c9d7ea")}${shape("M-46 -96C-28 -101 -12 -92 6 -96S36 -99 46 -95V-22C46 -13 40 -8 32 -8H-32C-40 -8 -46 -13 -46 -22Z", "#e39159")}${shape("M24 -97C32 -98 40 -97 46 -95V-22C46 -13 40 -8 32 -8H12C26 -28 30 -66 24 -97Z", "#cb6530")}${shape("M-46 -96C-28 -101 -12 -92 6 -96S36 -99 46 -95V-84C30 -80 22 -72 6 -78S-24 -82 -46 -74Z", "#fbd5b0")}${stroke("M-36 -132V-34", "#ffffff", 7, 'stroke-opacity=".6"')}${box({ x: -58, y: -164, width: 116, height: 20, round: 8 }, "#506e98")}${box({ x: -14, y: -178, width: 28, height: 16, round: 7 }, "#35506f")}`;
}

function limes(): string {
  return `${lime(-34, -62, 23)}${lime(36, -60, 22)}${lime(2, -74, 25)}${shape("M-70 -56H70C68 -22 46 0 22 0H-22C-46 0 -68 -22 -70 -56Z", "#ffffff")}${shape("M40 -56H70C68 -22 46 0 22 0H0C26 -10 40 -30 40 -56Z", "#dbe2ef")}${box({ x: -74, y: -62, width: 148, height: 11, round: 5.5 }, "#a3b5d0")}`;
}

function lime(x: number, y: number, size: number): string {
  return `${dot(x, y, size, "#a6bf5f")}${shape(`M${x + size * 0.3} ${y - size * 0.95}A${size} ${size} 0 0 1 ${x} ${y + size}C${x + size * 0.75} ${y + size * 0.4} ${x + size * 0.8} ${y - size * 0.4} ${x + size * 0.3} ${y - size * 0.95}Z`, "#6f8f35")}${stroke(`M${x - size * 0.5} ${y - size * 0.35}Q${x - size * 0.3} ${y - size * 0.6} ${x} ${y - size * 0.62}`, "#d3e09c", size * 0.16)}`;
}

const counterInSeller = 46;

function seller(): string {
  const fur = "#d9924a";
  const paw = "#f0b368";
  return `${stroke("M12 44C28 42 33 32 29 24C27 19 29 15 33 15", fur, 5.5)}
${shape("M-15.5 60C-19.5 38 -13 13 0 13S19.5 38 15.5 60Z", paw)}${shape("M6 14.5C15 19 19 38 15.5 60H8C12 42 11 26 6 14.5Z", "#e2a45a")}
${shape("M-9 22C-5 25 5 25 9 22L14.5 34V60H-14.5V34Z", "#506e98")}${shape("M7 23.3L9 22L14.5 34V60H8.5C10.5 46 10 32 7 23.3Z", "#35506f")}${stroke("M-9 22.5C-9.5 19 -8.5 16.5 -6.5 14.8M9 22.5C9.5 19 8.5 16.5 6.5 14.8", "#506e98", 2)}${shape("M-6 37H6V42C6 45 3.5 47 0 47S-6 45 -6 42Z", "#6b8bb5")}
${named("cat-wave", `${stroke("M-12.5 25C-19 24 -23 18 -24 9", fur, 6.5)}${oval({ x: -24.3, y: 6.8, wide: 4.3, high: 4.3 }, paw)}${stroke("M-26 4.5V6.5M-24 3.8V6M-22 4.5V6.5", fur, 0.9)}`)}
<g>${stroke("M12.5 25C18 30 20.5 36 21 42", fur, 6.5)}${oval({ x: 21.5, y: 43, wide: 5.4, high: 3.5 }, paw)}${stroke("M20 41.5V43.5M23 41.5V43.5", fur, 0.9)}</g>
${named("cat-head", sellerHead(fur))}`;
}

function sellerHead(fur: string): string {
  const ear = `${shape("M-19 2C-23 -10 -23 -17 -21 -21C-15 -20 -8 -15 -3 -11Z", fur)}${shape("M-18 -7C-19.5 -12 -19.6 -15 -19 -17.3C-15.5 -16.5 -12 -14.5 -9.5 -12.6Z", "#e8aca0")}`;
  return `<g class="ear-left">${ear}</g><g transform="scale(-1 1)"><g class="ear-right">${ear}</g></g>
${oval({ x: 0, y: 0, wide: 20, high: 16 }, "#f0b368")}${shape("M8 -14.7C15.5 -12 20 -6.5 20 0C20 8.8 11 16 0 16C10 12 14.5 6 14 -2C13.7 -7.5 11.5 -11.7 8 -14.7Z", "#e8a95d")}${stroke("M0 -15V-9M-5 -14V-10M5 -14V-10", fur, 2.2)}
${oval({ x: 0, y: 6.5, wide: 9, high: 7 }, "#fdf0d8")}${stroke("M-10.5 6.5L-18.5 5.2M-10.5 8.5L-18 9.5M10.5 6.5L18.5 5.2M10.5 8.5L18 9.5", fur, 0.7)}${oval({ x: -13.3, y: 4, wide: 2.7, high: 1.7 }, "#e8aca0")}${oval({ x: 13.3, y: 4, wide: 2.7, high: 1.7 }, "#e8aca0")}
${dot(-8.5, -2, 2.9, "#33201c")}${dot(8.5, -2, 2.9, "#33201c")}<g class="look" data-m=".8">${dot(-7.7, -2.9, 0.95, "#ffffff")}${dot(9.3, -2.9, 0.95, "#ffffff")}</g>${shape("M-12 -2A3.5 3.5 0 0 1 -5 -2Z", "#f0b368", 'class="lid"')}${shape("M5 -2A3.5 3.5 0 0 1 12 -2Z", "#f0b368", 'class="lid"')}
<path data-part="mouth" d="" fill="#8f2f20"/>${oval({ x: 0, y: 3.5, wide: 3, high: 2.2 }, "#d9705c")}<path d="M-4 8Q-2 10 0 8Q2 10 4 8" fill="none" stroke="#33201c" stroke-width="1.5" stroke-linecap="round"/>`;
}
