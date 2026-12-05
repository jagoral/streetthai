/**
 * The five spoken syllable tones, the single-source-of-truth enum from ch.06.
 * Tone pill colors always mean spoken syllable tone, never consonant class.
 */
export const tones = ["mid", "low", "falling", "high", "rising"] as const;

export type Tone = (typeof tones)[number];

export type ThemeName = keyof DesignTokens;

export type ThemeTokens = DesignTokens["light"];

export type TokenGroup = keyof ThemeTokens;

/**
 * Design tokens shared by `apps/web` and the NitroUI mobile app (ADR-0002), as a light and a dark theme
 * with the same keys. Values are the Paper Foundations hand-off (TOM-24): colors are the shadcn/ui
 * semantic surface/foreground pairs on the Chili & Charcoal palette (ADR-0004), tone pills follow the
 * ch.06 table, and type, spacing, radius and opacity are shared by both themes.
 * Apps style only through these tokens, never through raw color or size literals.
 */
export const designTokens = {
  light: lightTheme(),
  dark: darkTheme(),
} as const;

export type DesignTokens = typeof designTokens;

/**
 * A stylesheet with a `:root` block (light) and a `.dark` block (dark). Each block declares the token
 * values as `--st-<group>-<name>` custom properties in kebab-case (`color.cardForeground` becomes
 * `--st-color-card-foreground`, `space["0.5"]` becomes `--st-space-0_5`; `.dark` repeats only values
 * that differ), then points every shadcn/ui semantic variable at one of them: `--background`,
 * `--primary`, ..., `--chart-5`, `--overlay`, `--radius`, and per tone `--tone-<tone>` (pill surface),
 * `--tone-<tone>-foreground` (pill text) and `--tone-<tone>-border`. Semantic variables never hold a
 * raw value, so a Paper change is one edit in `designTokens`.
 */
export const designTokensCss = themeCss();

/**
 * Returns the `var(...)` reference to one token's custom property.
 */
export function tokenVar<Group extends ScalarTokenGroup>(
  group: Group,
  name: keyof ThemeTokens[Group] & string,
): string {
  return `var(${customProperty([group, name])})`;
}

type ScalarTokenGroup = {
  [Group in TokenGroup]: ThemeTokens[Group] extends Readonly<Record<string, string>>
    ? Group
    : never;
}[TokenGroup];

type ThemeShape<Tree> = {
  readonly [Key in keyof Tree]: Tree[Key] extends string ? string : ThemeShape<Tree[Key]>;
};

type TokenTree = { readonly [key: string]: string | TokenTree };

type TonePart = "text" | "bg" | "border";

type CssDeclaration = readonly [property: string, value: string];

type ColorName = keyof ThemeTokens["color"];

function lightTheme() {
  return {
    color: {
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
      input: "#d6d0c1",
      ring: "#6b5f57",
      overlay: "#1b17176b",
      chart1: "#ce1212",
      chart2: "#3b82f6",
      chart3: "#059669",
      chart4: "#9333ea",
      chart5: "#c2410c",
    },
    tone: {
      mid: { text: "#334155", bg: "#F1F5F9", border: "#64748B" },
      low: { text: "#1D4ED8", bg: "#EFF6FF", border: "#3B82F6" },
      falling: { text: "#9A3412", bg: "#FFF7ED", border: "#C2410C" },
      high: { text: "#7E22CE", bg: "#FAF5FF", border: "#9333EA" },
      rising: { text: "#065F46", bg: "#ECFDF5", border: "#059669" },
    } satisfies Record<Tone, Record<TonePart, string>>,
    ...sharedTokens(),
  } as const;
}

function darkTheme() {
  return {
    color: {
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
      input: "#5a514f",
      ring: "#a69e94",
      overlay: "#0000008c",
      chart1: "#f05252",
      chart2: "#60a5fa",
      chart3: "#34d399",
      chart4: "#c084fc",
      chart5: "#fb923c",
    },
    tone: {
      mid: { text: "#CBD5E1", bg: "#1E293B", border: "#64748B" },
      low: { text: "#93C5FD", bg: "#1E3A5F", border: "#60A5FA" },
      falling: { text: "#FDBA74", bg: "#431407", border: "#FB923C" },
      high: { text: "#D8B4FE", bg: "#3B0764", border: "#C084FC" },
      rising: { text: "#6EE7B7", bg: "#064E3B", border: "#34D399" },
    },
    ...sharedTokens(),
  } as const satisfies ThemeShape<ReturnType<typeof lightTheme>>;
}

function sharedTokens() {
  return {
    font: {
      interface: '"Geist", ui-sans-serif, system-ui, sans-serif',
      sound: '"Noto Sans", ui-sans-serif, system-ui, sans-serif',
      thai: '"Noto Sans Thai Looped", "Noto Sans", sans-serif',
    },
    fontWeight: { normal: "400", medium: "500" },
    text: {
      uiXs: { size: "13px", lineHeight: "16px", tracking: "0em", weight: "400" },
      uiSm: { size: "14px", lineHeight: "20px", tracking: "0em", weight: "400" },
      uiMd: { size: "16px", lineHeight: "22px", tracking: "0em", weight: "400" },
      uiLg: { size: "23px", lineHeight: "30px", tracking: "-0.015em", weight: "500" },
      soundSm: { size: "17px", lineHeight: "22px", tracking: "0em", weight: "500" },
      soundMd: { size: "26px", lineHeight: "34px", tracking: "0em", weight: "500" },
      soundLg: { size: "36px", lineHeight: "44px", tracking: "-0.01em", weight: "500" },
      thaiLg: { size: "32px", lineHeight: "50px", tracking: "0em", weight: "400" },
      thaiXl: { size: "48px", lineHeight: "76px", tracking: "0em", weight: "400" },
    },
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
  const light = declarations(designTokens.light);
  const lightValues = new Map(light);
  const darkOverrides = declarations(designTokens.dark).filter(
    ([property, value]) => lightValues.get(property) !== value,
  );
  const semanticVariables = semanticDeclarations();
  return `:root{${cssBody([...light, ...semanticVariables])}}.dark{${cssBody([...darkOverrides, ...semanticVariables])}}`;
}

function semanticDeclarations(): readonly CssDeclaration[] {
  const colorNames = Object.keys(designTokens.light.color).filter(isColorName);
  return [
    ...colorNames.map((name) => semantic(toKebabCase(name), ["color", name])),
    semantic("radius", ["radius", "base"]),
    ...tones.flatMap((tone) => [
      semantic(`tone-${tone}`, ["tone", tone, "bg"]),
      semantic(`tone-${tone}-foreground`, ["tone", tone, "text"]),
      semantic(`tone-${tone}-border`, ["tone", tone, "border"]),
    ]),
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
  return `--st-${path.map(toKebabCase).join("-")}`;
}

function toKebabCase(key: string): string {
  return key
    .replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
    .replace(/([a-z])(\d)/g, "$1-$2")
    .replace(".", "_");
}
