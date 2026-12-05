import { describe, expect, test } from "vitest";
import { designTokens, designTokensCss, tones } from "../index.ts";

const lightPillSurround = "#FFFFFF";
const darkPillSurround = "#0F172A";
const lightBorderFloor = 3.68;
const darkBorderFloor = 3.75;

describe("designTokens", () => {
  test("light and dark themes define the same token paths", () => {
    expect(tokenPaths(designTokens.dark)).toEqual(tokenPaths(designTokens.light));
  });

  test("light colors are the Paper foundations", () => {
    expect(designTokens.light.color).toEqual({
      background: "#eeebdd",
      foreground: "#1b1717",
      card: "#ffffff",
      cardForeground: "#1b1717",
      popover: "#ffffff",
      popoverForeground: "#1b1717",
      primary: "#1b1717",
      primaryForeground: "#eeebdd",
      secondary: "#f3f0e6",
      secondaryForeground: "#1b1717",
      muted: "#f6f4ec",
      mutedForeground: "#6b5f57",
      accent: "#f6f4ec",
      accentForeground: "#1b1717",
      destructive: "#ce1212",
      destructiveForeground: "#ffffff",
      border: "#e8e3d5",
      input: "#8a8174",
      ring: "#6b5f57",
      overlay: "#1b17176b",
      chart1: "#ce1212",
      chart2: "#3b82f6",
      chart3: "#059669",
      chart4: "#9333ea",
      chart5: "#c2410c",
    });
  });

  test("dark colors are the Paper foundations", () => {
    expect(designTokens.dark.color).toEqual({
      background: "#1b1717",
      foreground: "#eeebdd",
      card: "#2a2322",
      cardForeground: "#eeebdd",
      popover: "#2a2322",
      popoverForeground: "#eeebdd",
      primary: "#eeebdd",
      primaryForeground: "#1b1717",
      secondary: "#332c2b",
      secondaryForeground: "#eeebdd",
      muted: "#332c2b",
      mutedForeground: "#a69e94",
      accent: "#241e1d",
      accentForeground: "#eeebdd",
      destructive: "#f05252",
      destructiveForeground: "#1b1717",
      border: "#3a3332",
      input: "#807673",
      ring: "#a69e94",
      overlay: "#0000008c",
      chart1: "#f05252",
      chart2: "#60a5fa",
      chart3: "#34d399",
      chart4: "#c084fc",
      chart5: "#fb923c",
    });
  });

  test("tones follow the ch.06 single-source-of-truth enum", () => {
    expect(tones).toEqual(["mid", "low", "falling", "high", "rising"]);
    expect(Object.keys(designTokens.light.tone)).toEqual([...tones]);
  });

  test("light tone pills use the ch.06 table values", () => {
    expect(designTokens.light.tone).toEqual({
      mid: { text: "#334155", bg: "#F1F5F9", border: "#64748B" },
      low: { text: "#1D4ED8", bg: "#EFF6FF", border: "#3B82F6" },
      falling: { text: "#9A3412", bg: "#FFF7ED", border: "#C2410C" },
      high: { text: "#7E22CE", bg: "#FAF5FF", border: "#9333EA" },
      rising: { text: "#065F46", bg: "#ECFDF5", border: "#059669" },
    });
  });

  test("dark tone pills use the ch.06 table values", () => {
    expect(designTokens.dark.tone).toEqual({
      mid: { text: "#CBD5E1", bg: "#1E293B", border: "#64748B" },
      low: { text: "#93C5FD", bg: "#1E3A5F", border: "#60A5FA" },
      falling: { text: "#FDBA74", bg: "#431407", border: "#FB923C" },
      high: { text: "#D8B4FE", bg: "#3B0764", border: "#C084FC" },
      rising: { text: "#6EE7B7", bg: "#064E3B", border: "#34D399" },
    });
  });

  test.each(tones)("light %s pill border reaches 3.68:1 against #FFFFFF", (tone) => {
    expect(
      publishedRatio(designTokens.light.tone[tone].border, lightPillSurround),
    ).toBeGreaterThanOrEqual(lightBorderFloor);
  });

  test.each(tones)("dark %s pill border reaches 3.75:1 against #0F172A", (tone) => {
    expect(
      publishedRatio(designTokens.dark.tone[tone].border, darkPillSurround),
    ).toBeGreaterThanOrEqual(darkBorderFloor);
  });

  test.each(["light", "dark"] as const)(
    "%s input border reaches 3:1 against card and background",
    (theme) => {
      const { input, card, background } = designTokens[theme].color;
      expect(publishedRatio(input, card)).toBeGreaterThanOrEqual(3);
      expect(publishedRatio(input, background)).toBeGreaterThanOrEqual(3);
    },
  );

  test("publishedRatio rounds WCAG contrast to the two decimals ch.06 publishes", () => {
    expect(publishedRatio("#3B82F6", lightPillSurround)).toBe(3.68);
    expect(publishedRatio("#64748B", darkPillSurround)).toBe(3.75);
    expect(publishedRatio("#C2410C", lightPillSurround)).toBe(5.18);
  });

  test("fonts and weights are the Paper type families", () => {
    expect(designTokens.light.font).toEqual({
      interface: '"Geist", ui-sans-serif, system-ui, sans-serif',
      sound: '"Noto Sans", ui-sans-serif, system-ui, sans-serif',
      thai: '"Noto Sans Thai Looped", "Noto Sans", sans-serif',
    });
    expect(designTokens.light.fontWeight).toEqual({ normal: "400", medium: "500" });
  });

  test("the type scale is the Paper size, line height, tracking and weight", () => {
    expect(designTokens.light.text).toEqual({
      uiXs: { size: "13px", lineHeight: "16px", tracking: "0em", weight: "400" },
      uiSm: { size: "14px", lineHeight: "20px", tracking: "0em", weight: "400" },
      uiMd: { size: "16px", lineHeight: "22px", tracking: "0em", weight: "400" },
      uiLg: { size: "23px", lineHeight: "30px", tracking: "-0.015em", weight: "500" },
      soundSm: { size: "17px", lineHeight: "22px", tracking: "0em", weight: "500" },
      soundMd: { size: "26px", lineHeight: "34px", tracking: "0em", weight: "500" },
      soundLg: { size: "36px", lineHeight: "44px", tracking: "-0.01em", weight: "500" },
      thaiLg: { size: "32px", lineHeight: "50px", tracking: "0em", weight: "400" },
      thaiXl: { size: "48px", lineHeight: "76px", tracking: "0em", weight: "400" },
    });
  });

  test("spacing is the Paper 4px scale", () => {
    expect(designTokens.light.space).toEqual({
      "0": "0px",
      "0.5": "2px",
      "1": "4px",
      "1.5": "6px",
      "2": "8px",
      "2.5": "10px",
      "3": "12px",
      "3.5": "14px",
      "4": "16px",
      "5": "20px",
      "6": "24px",
      "8": "32px",
      "11": "44px",
      "13": "52px",
      "16": "64px",
    });
  });

  test("radius and opacity are the Paper values", () => {
    expect(designTokens.light.radius).toEqual({ base: "12px", full: "9999px" });
    expect(designTokens.light.opacity).toEqual({ disabled: "0.4", placeholder: "0.5" });
  });

  test("type, spacing, radius and opacity are identical in both themes", () => {
    for (const group of ["font", "fontWeight", "text", "space", "radius", "opacity"] as const) {
      expect(designTokens.dark[group]).toEqual(designTokens.light[group]);
    }
  });
});

describe("designTokensCss", () => {
  const { root, dark } = themeBlocks(designTokensCss);

  test("declares --st-* token properties on :root and only differing dark values on .dark", () => {
    expect(root.get("--st-color-background")).toBe("#eeebdd");
    expect(root.get("--st-color-card-foreground")).toBe("#1b1717");
    expect(root.get("--st-color-chart-1")).toBe("#ce1212");
    expect(root.get("--st-tone-rising-border")).toBe("#059669");
    expect(root.get("--st-text-ui-lg-line-height")).toBe("30px");
    expect(root.get("--st-space-0_5")).toBe("2px");
    expect(root.get("--st-radius-base")).toBe("12px");
    expect(dark.get("--st-color-background")).toBe("#1b1717");
    expect(dark.get("--st-tone-low-border")).toBe("#60A5FA");
    expect(dark.has("--st-tone-mid-border")).toBe(false);
    expect(dark.has("--st-space-4")).toBe(false);
  });

  test("maps every shadcn/ui semantic variable and tone triple in both :root and .dark", () => {
    const expected = {
      "--background": "var(--st-color-background)",
      "--foreground": "var(--st-color-foreground)",
      "--card": "var(--st-color-card)",
      "--card-foreground": "var(--st-color-card-foreground)",
      "--popover": "var(--st-color-popover)",
      "--popover-foreground": "var(--st-color-popover-foreground)",
      "--primary": "var(--st-color-primary)",
      "--primary-foreground": "var(--st-color-primary-foreground)",
      "--secondary": "var(--st-color-secondary)",
      "--secondary-foreground": "var(--st-color-secondary-foreground)",
      "--muted": "var(--st-color-muted)",
      "--muted-foreground": "var(--st-color-muted-foreground)",
      "--accent": "var(--st-color-accent)",
      "--accent-foreground": "var(--st-color-accent-foreground)",
      "--destructive": "var(--st-color-destructive)",
      "--destructive-foreground": "var(--st-color-destructive-foreground)",
      "--border": "var(--st-color-border)",
      "--input": "var(--st-color-input)",
      "--ring": "var(--st-color-ring)",
      "--overlay": "var(--st-color-overlay)",
      "--chart-1": "var(--st-color-chart-1)",
      "--chart-2": "var(--st-color-chart-2)",
      "--chart-3": "var(--st-color-chart-3)",
      "--chart-4": "var(--st-color-chart-4)",
      "--chart-5": "var(--st-color-chart-5)",
      "--radius": "var(--st-radius-base)",
      ...Object.fromEntries(
        tones.flatMap((tone) => [
          [`--tone-${tone}`, `var(--st-tone-${tone}-bg)`],
          [`--tone-${tone}-foreground`, `var(--st-tone-${tone}-text)`],
          [`--tone-${tone}-border`, `var(--st-tone-${tone}-border)`],
        ]),
      ),
    };

    expect(Object.fromEntries(semanticEntries(root))).toEqual(expected);
    expect(Object.fromEntries(semanticEntries(dark))).toEqual(expected);
  });

  test("no semantic variable holds a raw value, and each points at a declared --st-* property", () => {
    for (const [name, value] of [...semanticEntries(root), ...semanticEntries(dark)]) {
      const target = /^var\((--st-[a-z0-9_-]+)\)$/.exec(value)?.[1];
      expect(target, `${name} must reference a --st-* property, got ${value}`).toBeDefined();
      expect(root.has(target ?? ""), `${name} references undeclared ${target}`).toBe(true);
    }
  });

  test("semantic variables resolve to the theme's design token values", () => {
    const darkTheme = new Map([...root, ...dark]);

    expect(resolveIn(root, "--primary")).toBe(designTokens.light.color.primary);
    expect(resolveIn(darkTheme, "--primary")).toBe(designTokens.dark.color.primary);
    expect(resolveIn(darkTheme, "--destructive")).toBe("#f05252");
    expect(resolveIn(root, "--tone-rising")).toBe("#ECFDF5");
    expect(resolveIn(darkTheme, "--tone-rising-foreground")).toBe("#6EE7B7");
    expect(resolveIn(darkTheme, "--tone-mid-border")).toBe("#64748B");
    expect(resolveIn(darkTheme, "--radius")).toBe("12px");
  });
});

type TokenTree = { readonly [key: string]: string | TokenTree };

function tokenPaths(tree: TokenTree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [`${prefix}${key}`] : tokenPaths(value, `${prefix}${key}.`),
  );
}

function themeBlocks(css: string): { root: Map<string, string>; dark: Map<string, string> } {
  const match = /^:root\{(.*)\}\.dark\{(.*)\}$/.exec(css);
  expect(match, "designTokensCss is a :root block followed by a .dark block").not.toBeNull();
  return { root: declarationMap(match?.[1] ?? ""), dark: declarationMap(match?.[2] ?? "") };
}

function declarationMap(body: string): Map<string, string> {
  return new Map(
    body
      .split(";")
      .filter((declaration) => declaration.length > 0)
      .map((declaration) => {
        const colon = declaration.indexOf(":");
        return [declaration.slice(0, colon), declaration.slice(colon + 1)] as const;
      }),
  );
}

function resolveIn(theme: Map<string, string>, name: string): string | undefined {
  return theme.get(/^var\((.+)\)$/.exec(theme.get(name) ?? "")?.[1] ?? "");
}

function semanticEntries(block: Map<string, string>): [string, string][] {
  return [...block].filter(([name]) => !name.startsWith("--st-"));
}

function publishedRatio(foreground: string, background: string): number {
  return Math.round(contrastRatio(foreground, background) * 100) / 100;
}

function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function relativeLuminance(hex: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
