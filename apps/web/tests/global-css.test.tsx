import { designTokens, designTokensCss } from "@streetthai/ui";
import { afterEach, beforeAll, describe, expect, test } from "vitest";
import { cdp } from "vitest/browser";
import globalCss from "../src/styles.css?inline";
import { rgb } from "./screen-checks.ts";

const stackedDiacritics = "ปั๊ม ญี่ปุ่น กิ๊ฟ ฟื้น";
const soundSpellingVowels = ["a", "e", "i", "o", "u", "ʉ", "ɛ", "ɔ", "ə"];
const toneMarks = ["̀", "́", "̂", "̌"];
// Chromium on Linux rounds canvas ink bounds to whole pixels.
const inkRoundingPx = 1;
const soundSpellingSample = [
  "abcdefghijklmnopqrstuvwxyz -",
  ...soundSpellingVowels.map((vowel) =>
    toneMarks.map((mark) => `${vowel}${mark}`.normalize("NFC")).join(" "),
  ),
].join(" ");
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
  test("semantic, tab bar and tone utilities resolve to the light design tokens", () => {
    const element = mount("bg-primary text-primary-foreground border border-tone-rising");
    const tone = mount("bg-muted text-tone-rising font-semibold");
    const tab = mount("bg-tab-pill text-tab-inactive");

    expect(getComputedStyle(element).backgroundColor).toBe(rgb(designTokens.light.color.primary));
    expect(getComputedStyle(element).color).toBe(rgb(designTokens.light.color.primaryForeground));
    expect(getComputedStyle(element).borderTopColor).toBe(rgb(designTokens.light.tone.rising));
    expect(getComputedStyle(tone).backgroundColor).toBe(rgb(designTokens.light.color.muted));
    expect(getComputedStyle(tone).color).toBe(rgb(designTokens.light.tone.rising));
    expect(getComputedStyle(tone).fontWeight).toBe(designTokens.light.fontWeight.semibold);
    expect(getComputedStyle(tab).backgroundColor).toBe(rgb(designTokens.light.color.tabPill));
    expect(getComputedStyle(tab).color).toBe(rgb(designTokens.light.color.tabInactive));
  });

  test("a dark class on <html> switches utilities to the dark design tokens", () => {
    document.documentElement.classList.add("dark");
    const element = mount("bg-background text-tone-low");
    const glass = mount("bg-tab-glass");

    expect(getComputedStyle(element).backgroundColor).toBe(rgb(designTokens.dark.color.background));
    expect(getComputedStyle(element).color).toBe(rgb(designTokens.dark.tone.low));
    expect(getComputedStyle(glass).backgroundColor).toBe(rgb(designTokens.dark.color.tabGlass));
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

  test("p-safe-8 pads every edge by space 8 plus the safe-area inset", () => {
    const style = getComputedStyle(mount("p-safe-8"));
    const space = designTokens.light.space["8"];

    expect([style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft]).toEqual([
      space,
      space,
      space,
      space,
    ]);
  });

  test("the pointer is a hand over every button that works, and not over one that does not", () => {
    expect(cursor("<button>x</button>")).toBe("pointer");
    expect(cursor('<div role="button">x</div>')).toBe("pointer");
    expect(cursor("<button disabled>x</button>")).toBe("default");
    expect(cursor('<button aria-disabled="true">x</button>')).toBe("default");
  });

  test("the body uses the interface font", () => {
    expect(fontStack(getComputedStyle(document.body).fontFamily)).toBe(
      fontStack(designTokens.light.font.interface),
    );
  });
});

describe("font faces", () => {
  test.each([
    ["Schibsted Grotesk", "400", "Speak"],
    ["Schibsted Grotesk", "500", "Speak"],
    ["Schibsted Grotesk", "600", "Speak"],
    ["Noto Sans", "600", "sà-wàt-dee kráp"],
    ["Noto Sans Thai Looped", "400", stackedDiacritics],
  ])("%s %s is a self-hosted font face", async (family, weight, sample) => {
    const faces = await document.fonts.load(`${weight} 16px "${family}"`, sample);

    expect(faces.map((face) => [face.family.replaceAll('"', ""), face.weight])).toContainEqual([
      family,
      weight,
    ]);
  });

  test("every Sound Spelling letter and tone mark renders from self-hosted Noto Sans 600", async () => {
    const element = mount("font-sound text-sound-lg");
    element.id = "sound-spelling-sample";
    element.textContent = soundSpellingSample;
    await document.fonts.load(`600 36px "Noto Sans"`, soundSpellingSample);

    const fonts = await renderedFonts(element.id);

    expect(fonts).toEqual([{ familyName: "Noto Sans SemiBold", isCustomFont: true }]);
  });

  test.each([
    ["text-thai-lg", designTokens.light.text.thaiLg.size],
    ["text-thai-xl", designTokens.light.text.thaiXl.size],
  ])("stacked Thai diacritics fit inside the %s line box", async (textClass, size) => {
    const element = mount(`font-thai ${textClass}`);
    element.textContent = stackedDiacritics;
    await document.fonts.load(`400 ${size} "Noto Sans Thai Looped"`, stackedDiacritics);

    const context = document.createElement("canvas").getContext("2d");
    expect(context).not.toBeNull();
    if (context === null) return;
    context.font = `400 ${size} "Noto Sans Thai Looped"`;
    const ink = context.measureText(stackedDiacritics);
    const lineHeight = Number.parseFloat(getComputedStyle(element).lineHeight);
    const halfLeading = (lineHeight - (ink.fontBoundingBoxAscent + ink.fontBoundingBoxDescent)) / 2;

    expect(getComputedStyle(element).fontSize).toBe(size);
    expect(fontStack(getComputedStyle(element).fontFamily)).toBe(
      fontStack(designTokens.light.font.thai),
    );
    expect(ink.actualBoundingBoxAscent).toBeLessThanOrEqual(
      ink.fontBoundingBoxAscent + halfLeading + inkRoundingPx,
    );
    expect(ink.actualBoundingBoxDescent).toBeLessThanOrEqual(
      ink.fontBoundingBoxDescent + halfLeading + inkRoundingPx,
    );
  });
});

interface RenderedFont {
  familyName: string;
  isCustomFont: boolean;
}

async function renderedFonts(elementId: string): Promise<RenderedFont[]> {
  const session = cdp();
  await session.send("DOM.enable");
  await session.send("CSS.enable");
  const { root } = await session.send("DOM.getDocument", { depth: -1, pierce: true });
  const node = findNodeById(root, elementId);
  expect(node).toBeDefined();
  if (node === undefined) return [];
  const { fonts } = await session.send("CSS.getPlatformFontsForNode", { nodeId: node.nodeId });
  return fonts.map(({ familyName, isCustomFont }) => ({ familyName, isCustomFont }));
}

interface DomNode {
  nodeId: number;
  attributes?: string[];
  children?: DomNode[];
  contentDocument?: DomNode;
}

function findNodeById(node: DomNode, elementId: string): DomNode | undefined {
  const attributes = node.attributes ?? [];
  if (
    attributes.some(
      (value, index) => index % 2 === 0 && value === "id" && attributes[index + 1] === elementId,
    )
  ) {
    return node;
  }
  for (const child of [
    ...(node.children ?? []),
    ...(node.contentDocument ? [node.contentDocument] : []),
  ]) {
    const found = findNodeById(child, elementId);
    if (found !== undefined) return found;
  }
  return undefined;
}

function mount(className: string): HTMLElement {
  const element = document.createElement("div");
  element.className = className;
  element.textContent = "x";
  document.body.append(element);
  mounted.push(element);
  return element;
}

function cursor(html: string): string | undefined {
  const box = mount("");
  box.innerHTML = html;
  const [control] = box.children;
  return control === undefined ? undefined : getComputedStyle(control).cursor;
}

function fontStack(fontFamily: string): string {
  return fontFamily.replaceAll('"', "");
}
