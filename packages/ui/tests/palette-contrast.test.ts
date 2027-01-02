import { describe, expect, test } from "vitest";
import { designTokens, tones } from "../index.ts";

const themes = ["light", "dark"] as const;
const talkGrounds = ["talkDesk", "talkStairs", "talkStall", "talkRide", "talkDoor"] as const;
const textFloor = 4.5;
const inputFloor = 3;
const cssBeige = "#f5f5dc";
const visions = ["normal", "protan", "deutan", "tritan"] as const;
const toneSeparationFloor = { normal: 11, protan: 6.5, deutan: 6.5, tritan: 4 } as const;
const sameDirectionFloor = 10;
const inkFloor = 16;
const brandFloor = 10;
const errorFloor = { normal: 12, protan: 7, deutan: 7, tritan: 7 } as const;
const strokeDirections = {
  mid: "flat",
  low: "down",
  falling: "down",
  high: "up",
  rising: "up",
} as const;
const machado = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritan: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
} as const;

type Vision = (typeof visions)[number];

describe.each(themes)("%s theme WCAG contrast", (theme) => {
  const { color, tone } = designTokens[theme];
  const glass = over(color.tabGlass, color.background);
  const activeCapsule = over(color.tabPill, glass);

  test.each(["background", "card"] as const)("foreground reaches 4.5:1 on %s", (surface) => {
    expect(contrastRatio(color.foreground, color[surface])).toBeGreaterThanOrEqual(textFloor);
  });

  test.each(["background", "card", "muted"] as const)(
    "mutedForeground reaches 4.5:1 on %s",
    (surface) => {
      expect(contrastRatio(color.mutedForeground, color[surface])).toBeGreaterThanOrEqual(
        textFloor,
      );
    },
  );

  test.each(
    tones.flatMap((name) =>
      (["background", "card", "muted"] as const).map((surface) => [name, surface] as const),
    ),
  )("%s tone syllable reaches 4.5:1 on %s", (name, surface) => {
    expect(contrastRatio(tone[name], color[surface])).toBeGreaterThanOrEqual(textFloor);
  });

  test("the inactive tab label reaches 4.5:1 on the tab glass over the background", () => {
    expect(contrastRatio(color.tabInactive, glass)).toBeGreaterThanOrEqual(textFloor);
  });

  test("the active tab label reaches 4.5:1 on its capsule and on the bare glass", () => {
    expect(contrastRatio(color.foreground, activeCapsule)).toBeGreaterThanOrEqual(textFloor);
    expect(contrastRatio(color.foreground, glass)).toBeGreaterThanOrEqual(textFloor);
  });

  test.each(talkGrounds)("text, tones and the edge of an answer stand out on %s", (ground) => {
    for (const text of [color.foreground, color.mutedForeground, ...Object.values(tone)]) {
      expect(contrastRatio(text, color[ground])).toBeGreaterThanOrEqual(textFloor);
    }
    expect(contrastRatio(color.answerEdge, color[ground])).toBeGreaterThanOrEqual(inputFloor);
    expect(contrastRatio(color.answerEdge, color.card)).toBeGreaterThanOrEqual(inputFloor);
  });

  test.each(["background", "card"] as const)("input border reaches 3:1 on %s", (surface) => {
    expect(contrastRatio(color.input, color[surface])).toBeGreaterThanOrEqual(inputFloor);
  });
});

describe("the night of a talk", () => {
  const { color, tone } = designTokens.dark;

  test.each(["talkNight", "talkNightCard"] as const)("text and tones stand out on %s", (ground) => {
    for (const text of [color.foreground, color.mutedForeground, ...Object.values(tone)]) {
      expect(contrastRatio(text, color[ground])).toBeGreaterThanOrEqual(textFloor);
    }
  });

  test("text stands out on a raised button, and the night is the same in both themes", () => {
    expect(contrastRatio(color.foreground, color.talkNightRaised)).toBeGreaterThanOrEqual(
      textFloor,
    );
    const { talkNight, talkNightCard, talkNightRaised } = designTokens.light.color;
    expect(color).toMatchObject({ talkNight, talkNightCard, talkNightRaised });
  });
});

describe("no beige surfaces", () => {
  test.each(themes)("no %s color or tone is beige in OKLCH", (theme) => {
    const { color, tone } = designTokens[theme];
    const beige = Object.entries({ ...color, ...tone }).filter(([, value]) => isBeige(value));

    expect(beige).toEqual([]);
  });

  test("the beige check flags CSS beige and passes the Harbour Navy page", () => {
    expect(isBeige(cssBeige)).toBe(true);
    expect(isBeige(designTokens.light.color.background)).toBe(false);
  });
});

describe.each(themes)("%s tone colors for colour-blind learners", (theme) => {
  const { color, tone } = designTokens[theme];
  const pairs = tones.flatMap((first, index) =>
    tones.slice(index + 1).map((second) => [first, second] as const),
  );
  const marked = tones.filter((name) => name !== "mid");

  test.each(visions)("every tone pair stays apart under %s vision", (vision) => {
    const tooClose = pairs.flatMap(([first, second]) => {
      const distance = deltaE(tone[first], tone[second], vision);
      const floor =
        strokeDirections[first] === strokeDirections[second]
          ? Math.max(toneSeparationFloor[vision], sameDirectionFloor)
          : toneSeparationFloor[vision];
      return distance < floor ? [`${first}/${second} ${distance.toFixed(1)} < ${floor}`] : [];
    });

    expect(tooClose).toEqual([]);
  });

  test("marked tones never read as ink, navy, ice or the focus ring", () => {
    const tooClose = marked.flatMap((name) =>
      [
        { label: "ink", value: tone.mid, floor: inkFloor },
        { label: "primary", value: color.primary, floor: brandFloor },
        { label: "secondary", value: color.secondary, floor: brandFloor },
        { label: "ring", value: color.ring, floor: brandFloor },
      ]
        .filter(({ value, floor }) => deltaE(tone[name], value, "normal") < floor)
        .map(({ label }) => `${name} ~ ${label}`),
    );

    expect(tooClose).toEqual([]);
  });

  test.each(visions)("marked tones never read as the error red under %s vision", (vision) => {
    const tooClose = marked.filter(
      (name) => deltaE(tone[name], color.destructive, vision) < errorFloor[vision],
    );

    expect(tooClose).toEqual([]);
  });
});

function deltaE(first: string, second: string, vision: Vision): number {
  const [firstL, firstA, firstB] = oklab(simulate(first, vision));
  const [secondL, secondA, secondB] = oklab(simulate(second, vision));
  return 100 * Math.hypot(firstL - secondL, firstA - secondA, firstB - secondB);
}

function simulate(hex: string, vision: Vision): readonly [number, number, number] {
  const [red, green, blue] = channels(hex);
  const rgb = [linear(red / 255), linear(green / 255), linear(blue / 255)] as const;
  if (vision === "normal") return rgb;
  const project = (row: readonly [number, number, number]) =>
    Math.min(1, Math.max(0, row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]));
  const [first, second, third] = machado[vision];
  return [project(first), project(second), project(third)];
}

function isBeige(hex: string): boolean {
  const [red, green, blue, alpha] = channels(hex);
  if (alpha < 0.3) return false;
  const { lightness, chroma, hue } = oklch(red, green, blue);
  return lightness >= 0.8 && chroma >= 0.012 && chroma <= 0.09 && hue >= 45 && hue <= 110;
}

function oklch(red: number, green: number, blue: number) {
  const [lightness, a, b] = oklab([linear(red / 255), linear(green / 255), linear(blue / 255)]);
  return {
    lightness,
    chroma: Math.hypot(a, b),
    hue: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360,
  };
}

function oklab([r, g, b]: readonly [number, number, number]): [number, number, number] {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function over(top: string, bottom: string): string {
  const [topRed, topGreen, topBlue, alpha] = channels(top);
  const [bottomRed, bottomGreen, bottomBlue] = channels(bottom);
  const mix = (upper: number, lower: number) => Math.round(upper * alpha + lower * (1 - alpha));
  return `#${[mix(topRed, bottomRed), mix(topGreen, bottomGreen), mix(topBlue, bottomBlue)]
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function relativeLuminance(hex: string): number {
  const [red, green, blue] = channels(hex);
  return 0.2126 * linear(red / 255) + 0.7152 * linear(green / 255) + 0.0722 * linear(blue / 255);
}

function linear(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function channels(hex: string): [red: number, green: number, blue: number, alpha: number] {
  const byte = (start: number) => Number.parseInt(hex.slice(start, start + 2), 16);
  return [byte(1), byte(3), byte(5), hex.length === 9 ? byte(7) / 255 : 1];
}
