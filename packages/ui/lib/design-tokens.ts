/**
 * The five spoken syllable tones, the single-source-of-truth enum from ch.06.
 * Tone pill colors always mean spoken syllable tone, never consonant class.
 */
export const tones = ["mid", "low", "falling", "high", "rising"] as const;

export type Tone = (typeof tones)[number];

export const toneParts = ["text", "bg", "border"] as const;

export type TonePart = (typeof toneParts)[number];

export type ThemeName = keyof DesignTokens;

export type ThemeTokens = DesignTokens["light"];

export type TokenGroup = keyof ThemeTokens;

export type FlatTokenGroup = {
  [Group in TokenGroup]: ThemeTokens[Group] extends Readonly<Record<string, string>>
    ? Group
    : never;
}[TokenGroup];

/**
 * Design tokens shared by `apps/web` and the NitroUI mobile app (ADR-0002), as a light and a dark theme
 * with the same keys. Colors follow the Chili & Charcoal brand palette (ADR-0004) and tone pills follow
 * the ch.06 table; space and type stay placeholders until the Design Prototype hand-off replaces them.
 * Apps style only through these tokens, never through raw color or size literals.
 */
export const designTokens = {
  light: lightTheme(),
  dark: darkTheme(),
} as const;

export type DesignTokens = typeof designTokens;

/**
 * A stylesheet that declares every light token on `:root` and every dark value that differs on `.dark`,
 * as `--st-<group>-<name>` custom properties with camelCase keys written in kebab-case
 * (`color.accentStrong` becomes `--st-color-accent-strong`, `tone.falling.border` becomes `--st-tone-falling-border`).
 */
export const designTokensCss = themeCss();

/**
 * Returns the `var(...)` reference to one token's custom property.
 */
export function tokenVar<Group extends FlatTokenGroup>(
  group: Group,
  name: keyof ThemeTokens[Group] & string,
): string {
  return `var(${customProperty([group, name])})`;
}

/**
 * Returns the `var(...)` reference to one tone pill color's custom property.
 */
export function toneVar(tone: Tone, part: TonePart): string {
  return `var(${customProperty(["tone", tone, part])})`;
}

type ThemeShape<Tree> = {
  readonly [Key in keyof Tree]: Tree[Key] extends string ? string : ThemeShape<Tree[Key]>;
};

type TokenTree = { readonly [key: string]: string | TokenTree };

function lightTheme() {
  return {
    color: {
      surface: "#eeebdd",
      text: "#1b1717",
      muted: "#6b5f57",
      accent: "#ce1212",
      accentStrong: "#810000",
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
      surface: "#1b1717",
      text: "#eeebdd",
      muted: "#a69e94",
      accent: "#f05252",
      accentStrong: "#f76767",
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
    space: {
      xs: "0.25rem",
      sm: "0.5rem",
      md: "1rem",
      lg: "2rem",
    },
    font: {
      body: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    },
    text: {
      body: "1rem",
      title: "1.75rem",
    },
    leading: {
      body: "1.5",
      tight: "1.2",
    },
  } as const;
}

function themeCss(): string {
  const light = declarations(lightTheme());
  const lightValues = new Map(light);
  const darkOverrides = declarations(darkTheme()).filter(
    ([property, value]) => lightValues.get(property) !== value,
  );
  return `:root{${cssBody(light)}}.dark{${cssBody(darkOverrides)}}`;
}

function declarations(
  tree: TokenTree,
  path: readonly string[] = [],
): ReadonlyArray<readonly [string, string]> {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string"
      ? [[customProperty([...path, key]), value] as const]
      : declarations(value, [...path, key]),
  );
}

function cssBody(entries: ReadonlyArray<readonly [string, string]>): string {
  return entries.map(([property, value]) => `${property}:${value};`).join("");
}

function customProperty(path: readonly string[]): string {
  return `--st-${path.map(toKebabCase).join("-")}`;
}

function toKebabCase(key: string): string {
  return key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}
