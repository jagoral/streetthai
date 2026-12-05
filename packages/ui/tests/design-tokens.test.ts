import { describe, expect, test } from "vitest";
import { designTokens, designTokensCss, tokenVar, tones, toneVar } from "../index.ts";

const lightPillSurround = "#FFFFFF";
const darkPillSurround = "#0F172A";
const lightBorderFloor = 3.68;
const darkBorderFloor = 3.75;

describe("designTokens", () => {
  test("light and dark themes define the same token paths", () => {
    expect(tokenPaths(designTokens.dark)).toEqual(tokenPaths(designTokens.light));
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

  test("publishedRatio rounds WCAG contrast to the two decimals ch.06 publishes", () => {
    expect(publishedRatio("#3B82F6", lightPillSurround)).toBe(3.68);
    expect(publishedRatio("#64748B", darkPillSurround)).toBe(3.75);
    expect(publishedRatio("#C2410C", lightPillSurround)).toBe(5.18);
  });

  test("space and type placeholders are identical in both themes", () => {
    for (const group of ["space", "font", "text", "leading"] as const) {
      expect(designTokens.dark[group]).toEqual(designTokens.light[group]);
    }
  });
});

describe("designTokensCss", () => {
  test("declares light values on :root and dark overrides on .dark", () => {
    expect(designTokensCss).toBe(
      ":root{" +
        "--st-color-surface:#eeebdd;" +
        "--st-color-text:#1b1717;" +
        "--st-color-muted:#6b5f57;" +
        "--st-color-accent:#ce1212;" +
        "--st-color-accent-strong:#810000;" +
        "--st-tone-mid-text:#334155;" +
        "--st-tone-mid-bg:#F1F5F9;" +
        "--st-tone-mid-border:#64748B;" +
        "--st-tone-low-text:#1D4ED8;" +
        "--st-tone-low-bg:#EFF6FF;" +
        "--st-tone-low-border:#3B82F6;" +
        "--st-tone-falling-text:#9A3412;" +
        "--st-tone-falling-bg:#FFF7ED;" +
        "--st-tone-falling-border:#C2410C;" +
        "--st-tone-high-text:#7E22CE;" +
        "--st-tone-high-bg:#FAF5FF;" +
        "--st-tone-high-border:#9333EA;" +
        "--st-tone-rising-text:#065F46;" +
        "--st-tone-rising-bg:#ECFDF5;" +
        "--st-tone-rising-border:#059669;" +
        "--st-space-xs:0.25rem;" +
        "--st-space-sm:0.5rem;" +
        "--st-space-md:1rem;" +
        "--st-space-lg:2rem;" +
        '--st-font-body:system-ui, -apple-system, "Segoe UI", sans-serif;' +
        "--st-text-body:1rem;" +
        "--st-text-title:1.75rem;" +
        "--st-leading-body:1.5;" +
        "--st-leading-tight:1.2;" +
        "}" +
        ".dark{" +
        "--st-color-surface:#1b1717;" +
        "--st-color-text:#eeebdd;" +
        "--st-color-muted:#a69e94;" +
        "--st-color-accent:#f05252;" +
        "--st-color-accent-strong:#f76767;" +
        "--st-tone-mid-text:#CBD5E1;" +
        "--st-tone-mid-bg:#1E293B;" +
        "--st-tone-low-text:#93C5FD;" +
        "--st-tone-low-bg:#1E3A5F;" +
        "--st-tone-low-border:#60A5FA;" +
        "--st-tone-falling-text:#FDBA74;" +
        "--st-tone-falling-bg:#431407;" +
        "--st-tone-falling-border:#FB923C;" +
        "--st-tone-high-text:#D8B4FE;" +
        "--st-tone-high-bg:#3B0764;" +
        "--st-tone-high-border:#C084FC;" +
        "--st-tone-rising-text:#6EE7B7;" +
        "--st-tone-rising-bg:#064E3B;" +
        "--st-tone-rising-border:#34D399;" +
        "}",
    );
  });

  test("tokenVar references a custom property that designTokensCss declares", () => {
    expect(tokenVar("color", "surface")).toBe("var(--st-color-surface)");
    expect(tokenVar("color", "accentStrong")).toBe("var(--st-color-accent-strong)");
    expect(tokenVar("space", "md")).toBe("var(--st-space-md)");
    expect(designTokensCss).toContain("--st-color-accent-strong:");
    expect(designTokensCss).toContain("--st-space-md:");
  });

  test("toneVar references a custom property that designTokensCss declares", () => {
    expect(toneVar("falling", "border")).toBe("var(--st-tone-falling-border)");
    expect(designTokensCss).toContain("--st-tone-falling-border:");
  });
});

function tokenPaths(tree: object, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [`${prefix}${key}`] : tokenPaths(value, `${prefix}${key}.`),
  );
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
