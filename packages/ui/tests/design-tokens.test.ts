import { describe, expect, test } from "vitest";
import { designTokens, designTokensCss, tokenVar } from "../index.ts";

describe("designTokens", () => {
  test("defines light and dark color, space and type tokens", () => {
    expect(Object.keys(designTokens)).toEqual(
      expect.arrayContaining(["color", "colorDark", "space", "font", "text", "leading"]),
    );
  });

  test("light and dark color groups define the same token names", () => {
    expect(Object.keys(designTokens.colorDark)).toEqual(Object.keys(designTokens.color));
  });

  test("designTokensCss declares one --st custom property per token on :root", () => {
    expect(designTokensCss).toBe(
      ":root{" +
        "--st-color-surface:#eeebdd;" +
        "--st-color-text:#1b1717;" +
        "--st-color-muted:#6b5f57;" +
        "--st-color-accent:#ce1212;" +
        "--st-color-accent-strong:#810000;" +
        "--st-color-dark-surface:#1b1717;" +
        "--st-color-dark-text:#eeebdd;" +
        "--st-color-dark-muted:#a69e94;" +
        "--st-color-dark-accent:#f05252;" +
        "--st-color-dark-accent-strong:#f76767;" +
        "--st-space-xs:0.25rem;" +
        "--st-space-sm:0.5rem;" +
        "--st-space-md:1rem;" +
        "--st-space-lg:2rem;" +
        '--st-font-body:system-ui, -apple-system, "Segoe UI", sans-serif;' +
        "--st-text-body:1rem;" +
        "--st-text-title:1.75rem;" +
        "--st-leading-body:1.5;" +
        "--st-leading-tight:1.2;" +
        "}",
    );
  });

  test("tokenVar references a custom property that designTokensCss declares", () => {
    expect(tokenVar("color", "surface")).toBe("var(--st-color-surface)");
    expect(designTokensCss).toContain("--st-color-surface:");
    expect(tokenVar("space", "md")).toBe("var(--st-space-md)");
    expect(tokenVar("colorDark", "accentStrong")).toBe("var(--st-color-dark-accent-strong)");
    expect(designTokensCss).toContain("--st-color-dark-accent-strong:");
  });
});
