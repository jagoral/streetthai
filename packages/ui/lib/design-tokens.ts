import { pageColors, tones, type Tone, type textSizeNames } from "./start-tokens.ts";

export type ThemeName = keyof DesignTokens;

export type ThemeTokens = DesignTokens["light"];

export type TokenGroup = keyof ThemeTokens;

/**
 * Design tokens shared by `apps/web` and the NitroUI mobile app (ADR-0002), as a light and a dark theme
 * with the same keys. Colors are the shadcn/ui semantic surface/foreground pairs on the Harbour Navy
 * palette in light and near-black neutrals in dark (ADR-0004), plus the floating tab bar glass, its
 * active capsule, inactive label and moving-lens colour fringe, the logo red, the grey tone strokes
 * of a locked phrase, the thin line that links strokes on Home and the thin line of a sound not told
 * yet. `tone` holds the
 * color of each tone's Sound Spelling syllable text and tone stroke; mid is the ink color.
 * Type, spacing, radius and opacity are shared by both themes.
 * Apps style only through these tokens, never through raw color or size literals.
 */
export const designTokens = {
  light: lightTheme(),
  dark: darkTheme(),
} as const;

export type DesignTokens = typeof designTokens;

const defaultFontSize = 16;

/**
 * A stylesheet with a `:root` block (light) and a `.dark` block (dark). Each block declares the token
 * values as `--st-<group>-<name>` custom properties in kebab-case (`color.cardForeground` becomes
 * `--st-color-card-foreground`, `space["0.5"]` becomes `--st-space-0_5`; `.dark` repeats only values
 * that differ), then points every semantic variable at one of them: the shadcn/ui `--background`,
 * `--primary`, ..., `--overlay`, the `--tab-glass`, `--tab-pill`, `--tab-inactive`, `--tab-lens-cool`,
 * `--tab-lens-warm`, `--brand-red`, `--rail-glow`, `--stroke-locked` and `--stroke-link` colors, `--radius`, and per tone `--tone-<tone>` (syllable text
 * and tone stroke). Semantic variables never hold a raw value, so a Paper change is one edit in
 * `designTokens`.
 *
 * Type is in rem, so it follows the text size of the phone or the browser. From 1024px, where desktop
 * starts, a last block repeats spacing in rem too, so there a larger font makes the whole layout larger.
 *
 * Only the build uses it. The mark lets the bundler leave it out of the app, where it would run at every start.
 */
export const designTokensCss = /* @__PURE__ */ themeCss();

type ThemeShape<Tree> = {
  readonly [Key in keyof Tree]: Tree[Key] extends string ? string : ThemeShape<Tree[Key]>;
};

interface TokenTree {
  readonly [key: string]: string | TokenTree;
}

type CssDeclaration = readonly [property: string, value: string];

type ColorName = keyof ThemeTokens["color"];

function lightTheme() {
  return {
    color: {
      background: pageColors.light,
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
    },
    tone: {
      mid: "#112d4e",
      low: "#384da9",
      falling: "#643404",
      high: "#2a753f",
      rising: "#9e478f",
    } satisfies Record<Tone, string>,
    ...sharedTokens(),
  } as const;
}

function darkTheme() {
  return {
    color: {
      background: pageColors.dark,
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
    },
    tone: {
      mid: "#f1f1f3",
      low: "#87a9ff",
      falling: "#fbb53f",
      high: "#7ae399",
      rising: "#da85c9",
    },
    ...sharedTokens(),
  } as const satisfies ThemeShape<ReturnType<typeof lightTheme>>;
}

function sharedTokens() {
  return {
    font: {
      interface: '"Schibsted Grotesk", ui-sans-serif, system-ui, sans-serif',
      sound: '"Noto Sans", ui-sans-serif, system-ui, sans-serif',
      thai: '"Noto Sans Thai Looped", "Noto Sans", sans-serif',
    },
    fontWeight: { normal: "400", medium: "500", semibold: "600" },
    text: {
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
    } satisfies Record<(typeof textSizeNames)[number], object>,
    space: {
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
    },
    radius: { base: "12px", full: "9999px" },
    opacity: { disabled: "0.4", placeholder: "0.5" },
  } as const;
}

function themeCss(): string {
  const light = themeDeclarations(designTokens.light);
  const lightValues = new Map(light);
  const darkOverrides = themeDeclarations(designTokens.dark).filter(
    ([property, value]) => lightValues.get(property) !== value,
  );
  const overridden = new Set(darkOverrides.map(([property]) => property));
  const lightAgain = light.filter(([property]) => overridden.has(property));
  const semanticVariables = semanticDeclarations();
  return `:root{${cssBody([...light, ...semanticVariables])}}.light{${cssBody([...lightAgain, ...semanticVariables])}}.dark{${cssBody([...darkOverrides, ...semanticVariables])}}@media (width >= 1024px){:root{${cssBody(inRem({ space: designTokens.light.space }))}}}`;
}

function themeDeclarations({ text, ...rest }: DesignTokens[ThemeName]): readonly CssDeclaration[] {
  const type = new Map(inRem({ text }));
  return declarations({ ...rest, text }).map(
    ([property, value]) => [property, type.get(property) ?? value] as const,
  );
}

function inRem(tree: TokenTree): readonly CssDeclaration[] {
  return declarations(tree).flatMap(([property, value]) =>
    value.endsWith("px")
      ? [[property, `${Number.parseFloat(value) / defaultFontSize}rem`] as const]
      : [],
  );
}

function semanticDeclarations(): readonly CssDeclaration[] {
  const colorNames = Object.keys(designTokens.light.color).filter(isColorName);
  return [
    ...colorNames.map((name) => semantic(toCssIdentifier(name), ["color", name])),
    semantic("radius", ["radius", "base"]),
    ...tones.map((tone) => semantic(`tone-${tone}`, ["tone", tone])),
  ];
}

function semantic(name: string, tokenPath: readonly string[]): CssDeclaration {
  return [`--${name}`, `var(${customProperty(tokenPath)})`];
}

function isColorName(name: string): name is ColorName {
  return name in designTokens.light.color;
}

function declarations(tree: TokenTree, path: readonly string[] = []): readonly CssDeclaration[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string"
      ? [[customProperty([...path, key]), value] as const]
      : declarations(value, [...path, key]),
  );
}

function cssBody(entries: readonly CssDeclaration[]): string {
  return entries.map(([property, value]) => `${property}:${value};`).join("");
}

function customProperty(path: readonly string[]): string {
  return `--st-${path.map(toCssIdentifier).join("-")}`;
}

function toCssIdentifier(key: string): string {
  return key
    .replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
    .replace(/([a-z])(\d)/g, "$1-$2")
    .replaceAll(".", "_");
}
