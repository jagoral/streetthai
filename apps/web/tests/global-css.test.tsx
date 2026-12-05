import { designTokens, designTokensCss } from "@streetthai/ui";
import { afterEach, beforeAll, describe, expect, test } from "vitest";
import globalCss from "../src/styles.css?inline";

const stackedDiacritics = "ปั๊ม ญี่ปุ่น กิ๊ฟ ฟื้น";
const mounted: HTMLElement[] = [];

beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
});

afterEach(() => {
  for (const element of mounted.splice(0)) {
    element.remove();
  }
  document.documentElement.classList.remove("dark");
});

describe("Tailwind theme", () => {
  test("semantic and tone utilities resolve to the light design tokens", () => {
    const element = mount("bg-primary text-primary-foreground border border-tone-rising-border");
    const tone = mount("bg-tone-rising text-tone-rising-foreground");

    expect(getComputedStyle(element).backgroundColor).toBe(rgb(designTokens.light.color.primary));
    expect(getComputedStyle(element).color).toBe(rgb(designTokens.light.color.primaryForeground));
    expect(getComputedStyle(element).borderTopColor).toBe(
      rgb(designTokens.light.tone.rising.border),
    );
    expect(getComputedStyle(tone).backgroundColor).toBe(rgb(designTokens.light.tone.rising.bg));
    expect(getComputedStyle(tone).color).toBe(rgb(designTokens.light.tone.rising.text));
  });

  test("a dark class on <html> switches utilities to the dark design tokens", () => {
    document.documentElement.classList.add("dark");
    const element = mount("bg-background text-tone-low-foreground");

    expect(getComputedStyle(element).backgroundColor).toBe(rgb(designTokens.dark.color.background));
    expect(getComputedStyle(element).color).toBe(rgb(designTokens.dark.tone.low.text));
    expect(getComputedStyle(document.documentElement).colorScheme).toBe("dark");
  });

  test("radius, spacing and the type scale come from the design tokens", () => {
    const element = mount("rounded-lg p-4 text-ui-lg");
    const small = mount("rounded-sm");

    expect(getComputedStyle(element).borderTopLeftRadius).toBe(designTokens.light.radius.base);
    expect(getComputedStyle(small).borderTopLeftRadius).toBe("7.2px");
    expect(getComputedStyle(element).paddingTop).toBe(designTokens.light.space["4"]);
    expect(getComputedStyle(element).fontSize).toBe(designTokens.light.text.uiLg.size);
    expect(getComputedStyle(element).lineHeight).toBe(designTokens.light.text.uiLg.lineHeight);
    expect(getComputedStyle(element).fontWeight).toBe(designTokens.light.text.uiLg.weight);
  });

  test("the body uses the interface font", () => {
    expect(fontStack(getComputedStyle(document.body).fontFamily)).toBe(
      fontStack(designTokens.light.font.interface),
    );
  });
});

describe("font faces", () => {
  test.each([
    ["Geist", "400", "Speak"],
    ["Geist", "500", "Speak"],
    ["Noto Sans", "500", "sà-wàt-dee kráp"],
    ["Noto Sans Thai Looped", "400", stackedDiacritics],
  ])("%s %s is a self-hosted font face", async (family, weight, sample) => {
    const faces = await document.fonts.load(`${weight} 16px "${family}"`, sample);

    expect(faces.map((face) => [face.family.replaceAll('"', ""), face.weight])).toContainEqual([
      family,
      weight,
    ]);
  });

  test("stacked Thai diacritics fit inside the text-thai-lg line box", async () => {
    const element = mount("font-thai text-thai-lg");
    element.textContent = stackedDiacritics;
    await document.fonts.load(`400 32px "Noto Sans Thai Looped"`, stackedDiacritics);

    const context = document.createElement("canvas").getContext("2d");
    expect(context).not.toBeNull();
    if (context === null) return;
    context.font = `400 ${designTokens.light.text.thaiLg.size} "Noto Sans Thai Looped"`;
    const ink = context.measureText(stackedDiacritics);
    const lineHeight = Number.parseFloat(getComputedStyle(element).lineHeight);
    const halfLeading = (lineHeight - (ink.fontBoundingBoxAscent + ink.fontBoundingBoxDescent)) / 2;

    expect(fontStack(getComputedStyle(element).fontFamily)).toBe(
      fontStack(designTokens.light.font.thai),
    );
    expect(ink.actualBoundingBoxAscent).toBeLessThanOrEqual(
      ink.fontBoundingBoxAscent + halfLeading,
    );
    expect(ink.actualBoundingBoxDescent).toBeLessThanOrEqual(
      ink.fontBoundingBoxDescent + halfLeading,
    );
  });
});

function mount(className: string): HTMLElement {
  const element = document.createElement("div");
  element.className = className;
  element.textContent = "x";
  document.body.append(element);
  mounted.push(element);
  return element;
}

function fontStack(fontFamily: string): string {
  return fontFamily.replaceAll('"', "");
}

function rgb(hex: string): string {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16),
  );
  return `rgb(${red}, ${green}, ${blue})`;
}
