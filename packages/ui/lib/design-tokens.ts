/**
 * Design tokens shared by `apps/web` and the NitroUI mobile app (ADR-0002).
 * Colors follow the Chili & Charcoal brand palette (ADR-0004); space and type stay placeholders
 * until the Design Prototype hand-off replaces their values.
 * Apps style only through these tokens, never through raw color or size literals.
 */
export const designTokens = {
  color: {
    surface: "#eeebdd",
    text: "#1b1717",
    muted: "#6b5f57",
    accent: "#ce1212",
    accentStrong: "#810000",
  },
  colorDark: {
    surface: "#1b1717",
    text: "#eeebdd",
    muted: "#a69e94",
    accent: "#f05252",
    accentStrong: "#f76767",
  },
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

export type DesignTokens = typeof designTokens;

export type TokenGroup = keyof DesignTokens;

/**
 * A `:root` stylesheet that declares every token as a `--st-<group>-<name>` custom property,
 * with camelCase keys written in kebab-case (`colorDark.accentStrong` becomes `--st-color-dark-accent-strong`).
 */
export const designTokensCss = `:root{${Object.entries(designTokens)
  .flatMap(([group, values]) =>
    Object.entries(values).map(([name, value]) => `${customProperty(group, name)}:${value};`),
  )
  .join("")}}`;

/**
 * Returns the `var(...)` reference to one token's custom property.
 */
export function tokenVar<Group extends TokenGroup>(
  group: Group,
  name: keyof DesignTokens[Group] & string,
): string {
  return `var(${customProperty(group, name)})`;
}

function customProperty(group: string, name: string): string {
  return `--st-${toKebabCase(group)}-${toKebabCase(name)}`;
}

function toKebabCase(key: string): string {
  return key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}
