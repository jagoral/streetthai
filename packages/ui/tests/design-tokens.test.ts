import { describe, expect, test } from "vitest";
import { designTokens, designTokensCss, tones } from "../index.ts";

describe("designTokens", () => {
  test("light and dark themes define the same token paths", () => {
    expect(tokenPaths(designTokens.dark)).toEqual(tokenPaths(designTokens.light));
  });

  test("light colors are the Harbour Navy foundations", () => {
    expect(designTokens.light.color).toEqual({
      background: "#f9f7f7",
      foreground: "#112d4e",
      card: "#ffffff",
      cardForeground: "#112d4e",
      popover: "#ffffff",
      popoverForeground: "#112d4e",
      primary: "#112d4e",
      primaryForeground: "#ffffff",
      secondary: "#dbe2ef",
      secondaryForeground: "#112d4e",
      muted: "#edf1f7",
      mutedForeground: "#4a5d78",
      accent: "#edf1f7",
      accentForeground: "#112d4e",
      destructive: "#ce1212",
      destructiveForeground: "#ffffff",
      border: "#dbe2ef",
      input: "#808da2",
      ring: "#3f72af",
      overlay: "#112d4e4d",
      tabGlass: "#ffffffd6",
      tabPill: "#dbe2ef",
      tabInactive: "#4a5d78",
      tabLensCool: "#5fa8ff66",
      tabLensWarm: "#ff9a5c66",
      brandRed: "#e8273c",
      railGlow: "#5fa8ff",
      strokeLocked: "#a3b2ca",
      strokeLink: "#b9c5d8",
      talkDesk: "#f2eefb",
      talkStairs: "#eff4fb",
      talkStall: "#fdf1ee",
      talkRide: "#eff4fb",
      talkDoor: "#f0f7e8",
      talkNight: "#1a2a60",
      talkNightCard: "#24356d",
      talkNightRaised: "#3a4d8c",
      answerEdge: "#7c8aa1",
    });
  });

  test("dark colors are the near-black Paper foundations", () => {
    expect(designTokens.dark.color).toEqual({
      background: "#060607",
      foreground: "#f1f1f3",
      card: "#1c1c1e",
      cardForeground: "#f1f1f3",
      popover: "#252526",
      popoverForeground: "#f1f1f3",
      primary: "#f4f4f6",
      primaryForeground: "#060607",
      secondary: "#3d3d3f",
      secondaryForeground: "#f1f1f3",
      muted: "#38383a",
      mutedForeground: "#a9a9af",
      accent: "#38383a",
      accentForeground: "#f1f1f3",
      destructive: "#f97162",
      destructiveForeground: "#060607",
      border: "#38383a",
      input: "#808086",
      ring: "#b6b6b9",
      overlay: "#00000080",
      tabGlass: "#3a3a3ba3",
      tabPill: "#ffffff24",
      tabInactive: "#d2d2d5",
      tabLensCool: "#5fa8ff66",
      tabLensWarm: "#ff9a5c66",
      brandRed: "#e8273c",
      railGlow: "#3f72af",
      strokeLocked: "#4c4c50",
      strokeLink: "#5a5a5f",
      talkDesk: "#060607",
      talkStairs: "#060607",
      talkStall: "#060607",
      talkRide: "#060607",
      talkDoor: "#060607",
      talkNight: "#1a2a60",
      talkNightCard: "#24356d",
      talkNightRaised: "#3a4d8c",
      answerEdge: "#77777d",
    });
  });

  test("tones follow the ch.06 single-source-of-truth enum", () => {
    expect(tones).toEqual(["mid", "low", "falling", "high", "rising"]);
    expect(Object.keys(designTokens.light.tone)).toEqual([...tones]);
  });

  test("light tone syllable colors use the ch.06 table, with mid as the ink color", () => {
    expect(designTokens.light.tone).toEqual({
      mid: "#112d4e",
      low: "#384da9",
      falling: "#643404",
      high: "#2a753f",
      rising: "#9e478f",
    });
    expect(designTokens.light.tone.mid).toBe(designTokens.light.color.foreground);
  });

  test("dark tone syllable colors use the ch.06 table, with mid as the ink color", () => {
    expect(designTokens.dark.tone).toEqual({
      mid: "#f1f1f3",
      low: "#87a9ff",
      falling: "#fbb53f",
      high: "#7ae399",
      rising: "#da85c9",
    });
    expect(designTokens.dark.tone.mid).toBe(designTokens.dark.color.foreground);
  });

  test("fonts and weights are the Paper type families", () => {
    expect(designTokens.light.font).toEqual({
      interface: '"Schibsted Grotesk", ui-sans-serif, system-ui, sans-serif',
      sound: '"Noto Sans", ui-sans-serif, system-ui, sans-serif',
      thai: '"Noto Sans Thai Looped", "Noto Sans", sans-serif',
    });
    expect(designTokens.light.fontWeight).toEqual({
      normal: "400",
      medium: "500",
      semibold: "600",
    });
  });

  test("the type scale is the Paper size, line height, tracking and weight", () => {
    expect(designTokens.light.text).toEqual({
      uiXs: { size: "13px", lineHeight: "16px", tracking: "0em", weight: "400" },
      uiSm: { size: "14px", lineHeight: "20px", tracking: "0em", weight: "400" },
      uiMd: { size: "16px", lineHeight: "22px", tracking: "0em", weight: "400" },
      uiLg: { size: "23px", lineHeight: "30px", tracking: "-0.015em", weight: "500" },
      uiXl: { size: "28px", lineHeight: "34px", tracking: "-0.02em", weight: "500" },
      uiNote: { size: "15px", lineHeight: "20px", tracking: "0em", weight: "400" },
      uiLead: { size: "17px", lineHeight: "24px", tracking: "0em", weight: "400" },
      uiLeadLg: { size: "18px", lineHeight: "24px", tracking: "0em", weight: "400" },
      uiHeading: { size: "24px", lineHeight: "30px", tracking: "-0.02em", weight: "500" },
      uiSample: { size: "30px", lineHeight: "40px", tracking: "-0.02em", weight: "500" },
      uiXlWide: { size: "34px", lineHeight: "40px", tracking: "-0.02em", weight: "500" },
      uiTitle: { size: "40px", lineHeight: "44px", tracking: "-0.03em", weight: "500" },
      uiTitleWide: { size: "48px", lineHeight: "56px", tracking: "-0.03em", weight: "500" },
      uiScene: { size: "32px", lineHeight: "38px", tracking: "-0.02em", weight: "400" },
      uiNumber: { size: "72px", lineHeight: "76px", tracking: "-0.05em", weight: "400" },
      soundSm: { size: "17px", lineHeight: "22px", tracking: "0em", weight: "600" },
      soundMd: { size: "26px", lineHeight: "34px", tracking: "0em", weight: "600" },
      soundLg: { size: "36px", lineHeight: "44px", tracking: "-0.01em", weight: "600" },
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
  const { root, light, dark, desktop } = themeBlocks(designTokensCss);

  test("declares --st-* token properties on :root and only differing dark values on .dark", () => {
    expect(root.get("--st-color-background")).toBe("#f9f7f7");
    expect(root.get("--st-color-card-foreground")).toBe("#112d4e");
    expect(root.get("--st-color-tab-glass")).toBe("#ffffffd6");
    expect(root.get("--st-tone-rising")).toBe("#9e478f");
    expect(root.get("--st-text-ui-lg-line-height")).toBe("1.875rem");
    expect(root.get("--st-space-0_5")).toBe("2px");
    expect(root.get("--st-radius-base")).toBe("12px");
    expect(dark.get("--st-color-background")).toBe("#060607");
    expect(dark.get("--st-color-tab-pill")).toBe("#ffffff24");
    expect(dark.get("--st-tone-low")).toBe("#87a9ff");
    expect(dark.has("--st-space-4")).toBe(false);
    expect(dark.has("--st-font-interface")).toBe(false);
  });

  test("a .light part of a dark page has every colour that .dark changes, and no sizes", () => {
    expect(tokensOf(light).map(([property]) => property)).toEqual(
      tokensOf(dark).map(([property]) => property),
    );
    for (const [property, value] of tokensOf(light)) expect(root.get(property)).toBe(value);
    expect(semanticEntries(light)).toEqual(semanticEntries(dark));
  });

  test("type follows the text size on every screen", () => {
    const { size, lineHeight } = designTokens.light.text.uiMd;
    expect([size, lineHeight]).toEqual(["16px", "22px"]);
    expect(root.get("--st-text-ui-md-size")).toBe("1rem");
    expect(root.get("--st-text-ui-md-line-height")).toBe("1.375rem");
    const type = [...root].filter(([property]) => property.startsWith("--st-text-"));
    expect(type.filter(([, value]) => value.endsWith("px"))).toEqual([]);
  });

  test("from 1024px spacing follows the browser's font size too", () => {
    expect(desktop.get("--st-space-1")).toBe("0.25rem");
    for (const [property, value] of desktop) {
      expect(root.get(property)).toBe(`${Number.parseFloat(value) * 16}px`);
    }
  });

  test("maps every semantic color, the radius and each tone in both :root and .dark", () => {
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
      "--tab-glass": "var(--st-color-tab-glass)",
      "--tab-pill": "var(--st-color-tab-pill)",
      "--tab-inactive": "var(--st-color-tab-inactive)",
      "--tab-lens-cool": "var(--st-color-tab-lens-cool)",
      "--tab-lens-warm": "var(--st-color-tab-lens-warm)",
      "--brand-red": "var(--st-color-brand-red)",
      "--rail-glow": "var(--st-color-rail-glow)",
      "--stroke-locked": "var(--st-color-stroke-locked)",
      "--stroke-link": "var(--st-color-stroke-link)",
      "--talk-desk": "var(--st-color-talk-desk)",
      "--talk-stairs": "var(--st-color-talk-stairs)",
      "--talk-stall": "var(--st-color-talk-stall)",
      "--talk-ride": "var(--st-color-talk-ride)",
      "--talk-door": "var(--st-color-talk-door)",
      "--talk-night": "var(--st-color-talk-night)",
      "--talk-night-card": "var(--st-color-talk-night-card)",
      "--talk-night-raised": "var(--st-color-talk-night-raised)",
      "--answer-edge": "var(--st-color-answer-edge)",
      "--radius": "var(--st-radius-base)",
      ...Object.fromEntries(tones.map((tone) => [`--tone-${tone}`, `var(--st-tone-${tone})`])),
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
    expect(resolveIn(darkTheme, "--destructive")).toBe("#f97162");
    expect(resolveIn(root, "--tone-rising")).toBe("#9e478f");
    expect(resolveIn(darkTheme, "--tone-rising")).toBe("#da85c9");
    expect(resolveIn(darkTheme, "--tone-mid")).toBe("#f1f1f3");
    expect(resolveIn(darkTheme, "--tab-pill")).toBe("#ffffff24");
    expect(resolveIn(darkTheme, "--radius")).toBe("12px");
  });
});

interface TokenTree {
  readonly [key: string]: string | TokenTree;
}

function tokenPaths(tree: TokenTree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [`${prefix}${key}`] : tokenPaths(value, `${prefix}${key}.`),
  );
}

interface ThemeBlocks {
  desktop: Map<string, string>;
  root: Map<string, string>;
  light: Map<string, string>;
  dark: Map<string, string>;
}

function themeBlocks(css: string): ThemeBlocks {
  const match =
    /^:root\{(.*)\}\.light\{(.*)\}\.dark\{(.*)\}@media \(width >= 1024px\)\{:root\{(.*)\}\}$/.exec(
      css,
    );
  expect(
    match,
    "designTokensCss is a :root block, a .light block, a .dark block and a desktop block",
  ).not.toBeNull();
  return {
    root: declarationMap(match?.[1] ?? ""),
    light: declarationMap(match?.[2] ?? ""),
    dark: declarationMap(match?.[3] ?? ""),
    desktop: declarationMap(match?.[4] ?? ""),
  };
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

function tokensOf(block: Map<string, string>): [string, string][] {
  return [...block].filter(([name]) => name.startsWith("--st-"));
}

function semanticEntries(block: Map<string, string>): [string, string][] {
  return [...block].filter(([name]) => !name.startsWith("--st-"));
}
