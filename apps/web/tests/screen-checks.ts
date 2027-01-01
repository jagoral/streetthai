import { politeWords, type Voice } from "@streetthai/content";
import { expect } from "vitest";
import type { FakeAudioPlayer } from "./fake-audio-player.ts";
import { page, type Locator, userEvent } from "vitest/browser";
import type { ChangeSize } from "../../../tools/vitest/size-guard.ts";

/** The size of the page in a test, in px. */
export type PageSize = readonly [width: number, height: number];

/** Swipes the open phrase away to the left, as a finger does. */
export function swipeToNext(): void {
  const track = document.querySelector('[data-slot="phrase-swipe"]');
  if (track === null) throw new Error("no phrase to swipe");
  for (const [type, clientX] of [
    ["pointerdown", 320],
    ["pointermove", 290],
    ["pointermove", 60],
    ["pointerup", 60],
  ] as const) {
    const at = { bubbles: true, isPrimary: true, pointerId: 1, clientX, clientY: 300 };
    track.dispatchEvent(new PointerEvent(type, at));
  }
}

/** Goes to a control with Tab, and checks that nothing lies over it there. */
export async function expectInSightByTab(control: Locator): Promise<void> {
  const tabs = document.querySelectorAll("a, button, input").length;
  for (let press = 0; press < tabs && document.activeElement !== control.query(); press += 1) {
    await userEvent.tab();
  }
  await expect.element(control).toHaveFocus();
  await expectOnTop(control);
}

/**
 * Checks that somebody can scroll to an element and that nothing lies over it there. It scrolls again until then,
 * because a card may still break its words into rows after the first time.
 */
export async function expectOnTopAfterScroll(control: Locator): Promise<void> {
  await expectOnTop(control, (element) =>
    element.scrollIntoView({ block: "center", behavior: "instant" }),
  );
}

/** Checks that nothing lies over any line of a control. `before` runs ahead of each look. */
export async function expectOnTop(
  control: Locator,
  before?: (element: Element) => void,
): Promise<void> {
  await expect
    .poll(() => {
      const element = control.query();
      if (element === null) return false;
      before?.(element);
      return linesOf(element).every(({ left, width, top, bottom }) =>
        [top + 4, bottom - 4].every((y) =>
          element.contains(document.elementFromPoint(left + width / 2, y)),
        ),
      );
    })
    .toBe(true);
}

/**
 * Checks that each meaning stands under the middle of its word. One wider than its word starts where the word
 * starts.
 */
export function expectUnderWords(line: Element, meanings: readonly Element[]): void {
  const words: Box[][] = [[]];
  for (const syllable of line.querySelectorAll('[data-slot="tone-syllable-text"]')) {
    words.at(-1)?.push(boxOf(syllable));
    if (syllable.childElementCount === 0) words.push([]);
  }
  expect(words).toHaveLength(meanings.length + 1);
  for (const [index, meaning] of meanings.entries()) {
    const [from, to] = [words[index]?.at(0)?.left ?? 0, words[index]?.at(-1)?.right ?? 0];
    const text = textBoxOf(meaning);
    const start = from + Math.max(0, (to - from - text.width) / 2);
    expect(Math.abs(text.left - start)).toBeLessThan(2.5);
  }
}

/** Waits until the phrase that a swipe brings stands beside the open one. */
export async function expectBeside(side: "before" | "after", meaning: string): Promise<void> {
  const pane = side === "before" ? "right-full" : "left-full";
  await expect
    .poll(() => document.querySelector(`[data-slot="phrase-swipe"] > .${pane} h1`)?.textContent)
    .toBe(meaning);
}

/** Lets the clip that plays begin to sound, so that it counts as heard once it is over. */
export async function soundBegins(audio: FakeAudioPlayer, clips = 1): Promise<void> {
  await expect.poll(() => audio.started).toHaveLength(clips);
  audio.setClipTime({ position: 0.5, length: 1 });
  await framesPassed();
}

/** Long enough for a scroll event that is already due to reach its listeners. */
export async function framesPassed(): Promise<void> {
  for (const _ of [1, 2]) await new Promise((resolve) => requestAnimationFrame(resolve));
}

/**
 * Gives the open page another size, for a test about that change. A test that only looks at several sizes mounts once
 * for each. The app hears of the change with the next frame, so a test that measures at once would still see the parts
 * that the app itself lays out for the old size.
 */
export const changeSize: ChangeSize = async (width, height) => {
  await page.changeOpenSize(width, height);
  await framesPassed();
};

/**
 * Loads every font of the page. A browser asks for a font only when text needs it, so
 * `document.fonts.ready` can answer before that, and a test would measure the fallback font.
 */
export async function loadFonts(): Promise<void> {
  await Promise.all([...document.fonts].map((face) => face.load()));
}

/** Everything stays on the screen, and in its own box, except a word of a large line, whose meaning and tint reach out of it. */
/** No word or price goes on in the next line, except an address, which may be longer than a line. */
export function expectWordsWhole(container: Element): void {
  const broken: string[] = [];
  const texts = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  while (texts.nextNode() !== null) {
    const { currentNode: node } = texts;
    if (node.parentElement?.closest(".sr-only") != null) continue;
    for (const { 0: word, index } of (node.textContent ?? "").matchAll(/[^\s\u00a0-]+/g)) {
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + word.length);
      const lines = new Set([...range.getClientRects()].map(({ top }) => Math.round(top)));
      if (lines.size > 1 && !word.includes("@")) broken.push(word);
    }
  }
  expect(broken).toEqual([]);
}

export function expectNoHorizontalOverflow(container: Element): void {
  expectStill(container);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  const tooWide: string[] = [];
  for (const element of [container, ...container.querySelectorAll("*")]) {
    if (element instanceof SVGElement && !(element instanceof SVGSVGElement)) continue;
    if (element.closest(unseen) !== null) continue;
    const { scrollWidth, clientWidth, tagName, className } = element;
    const { right } = element.getBoundingClientRect();
    const isTooFull = !element.matches(wordOfLine) && scrollWidth > (clientWidth || scrollWidth);
    if (isTooFull || right > window.innerWidth) {
      tooWide.push(`${tagName} ${className}: ${scrollWidth} in ${clientWidth}, ends at ${right}`);
    }
  }
  expect(tooWide).toEqual([]);
}

/** The box as plain numbers, because `toEqual` sees no difference between two `DOMRect`s. */
export function boxOf(element: Element): Box {
  const { x, y, top, right, bottom, left, width, height } = element.getBoundingClientRect();
  return { x, y, top, right, bottom, left, width, height };
}

export type Box = Omit<DOMRect, "toJSON">;

/** Every letter that can be seen stands inside the page, and the page does not scroll sideways. */
export function expectTextInside(main: Element): void {
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  const outside: string[] = [];
  const texts = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  while (texts.nextNode() !== null) {
    const { currentNode } = texts;
    if (currentNode.parentElement?.closest(".sr-only")) continue;
    const range = document.createRange();
    range.selectNodeContents(currentNode);
    const { left, right } = range.getBoundingClientRect();
    if (left < 0 || right > window.innerWidth)
      outside.push(`${currentNode.textContent}: ${left} to ${right}`);
  }
  expect(outside).toEqual([]);
}

/**
 * Refuses to measure what still moves or grows, so a test that forgot to `settle` always fails, and not only on a
 * slow machine. With less motion an animation ends within its first millisecond, so it does not count.
 */
function expectStill(container: Element): void {
  const moving = document.getAnimations().flatMap(({ effect, playState }) => {
    if (playState !== "running" || !(effect instanceof KeyframeEffect)) return [];
    const { target } = effect;
    const { endTime } = effect.getComputedTiming();
    const isShort = typeof endTime === "number" && endTime > 1 && endTime < Infinity;
    if (!isShort || !(target?.contains(container) || container.contains(target))) return [];
    const changes = effect
      .getKeyframes()
      .flatMap(Object.keys)
      .filter((name) => placing.has(name));
    return changes.length === 0 ? [] : [`${target?.outerHTML.slice(0, 80)}: ${changes.join(", ")}`];
  });
  expect(moving, "still moves, so wait with `settle` before you measure it").toEqual([]);
}

/** Every link and button that the layout shows is large enough for a finger. */
export function expectTargets(container: Element): void {
  expectStill(container);
  for (const target of container.querySelectorAll("a, button")) {
    if (!target.checkVisibility() || target.matches(unseen)) continue;
    const { width, height } = boxOf(target);
    const name = target.getAttribute("aria-label") ?? target.textContent;
    expect(Math.min(width, height), `${name}`).toBeGreaterThanOrEqual(44);
  }
}

export function expectNoOverlap(elements: readonly Element[]): void {
  expect(elements.length).toBeGreaterThan(1);
  for (const [index, element] of elements.entries()) {
    expectStill(element);
    const box = boxOf(element);
    for (const other of elements.slice(index + 1)) {
      const next = boxOf(other);
      const apart =
        box.right <= next.left ||
        next.right <= box.left ||
        box.bottom <= next.top ||
        next.bottom <= box.top;
      expect(apart, `${element.outerHTML} and ${other.outerHTML}`).toBe(true);
    }
  }
}

/** WCAG AA on the colours the browser paints: 4.5, or 3 for what `largeText` selects. */
export function expectReadable(container: Element, largeText = ":not(*)"): void {
  const texts = [...container.querySelectorAll("*")].filter((element) =>
    [...element.childNodes].some((node) => node instanceof Text && node.data.trim() !== ""),
  );
  expect(texts.length).toBeGreaterThan(1);
  for (const text of texts) {
    const surface = surfacesUnder(text);
    const contrast = contrastOn(surface, getComputedStyle(text).color);
    expect(contrast, `${text.textContent}`).toBeGreaterThanOrEqual(
      text.matches(largeText) ? 3 : 4.5,
    );
  }
}

/** How much the line around a control stands out from the page beside it. */
export function edgeContrast(control: Element): number {
  const colour = /^(?:rgb|color|oklab|oklch)a?\([^)]*\)/.exec(
    getComputedStyle(control).boxShadow,
  )?.[0];
  return colour === undefined ? 0 : contrastOn(surfacesUnder(control.parentElement), colour);
}

/** How much the ring of the focus stands out from the page around the control, or 0 when there is none. */
export function ringContrast(control: Element): number {
  const { boxShadow, outlineStyle, outlineColor } = getComputedStyle(control);
  const around = surfacesUnder(control.parentElement);
  if (outlineStyle !== "none") return contrastOn(around, outlineColor);
  const rings = [
    ...boxShadow.matchAll(/((?:rgb|color|oklab|oklch)a?\([^)]*\)) 0px 0px 0px (\d+)px/g),
  ];
  const ring = rings.find(([, , width]) => Number(width) > 0)?.[1];
  return ring === undefined ? 0 : contrastOn(around, ring);
}

/** The texts in a control that have a line under them, each with a line of its own. */
export function underlinedIn(control: Element): (string | null)[] {
  return [control, ...control.querySelectorAll("*")]
    .filter((part) => getComputedStyle(part).textDecorationLine.includes("underline"))
    .map((part) => part.textContent);
}

/**
 * Waits until an element and everything in it has finished moving into place. Fades that follow the
 * scroll position never finish, so they do not count.
 */
export async function settle(element: Element): Promise<void> {
  const isMoving = () =>
    (element.closest(starting) ?? element.querySelector(starting)) !== null ||
    element
      .getAnimations({ subtree: true })
      .some(({ timeline }) => timeline instanceof DocumentTimeline) ||
    !["none", "0px"].includes(getComputedStyle(element).translate);
  await expect.poll(isMoving, { interval: 4 }).toBe(false);
}

/**
 * Presses a button or a link without the wait of a real click, which stands still for some frames first. For steps
 * that a test repeats: each control has a real click somewhere in its file. As a real click does, it fails on one
 * that something covers. It is quick, so wait for the next page itself after it, not only for its address.
 */
export async function pressButton(button: Locator): Promise<void> {
  await expect.element(button).toBeEnabled();
  const element = button.element();
  if (!(element instanceof HTMLElement)) throw new Error("only a button or a link can be pressed");
  element.scrollIntoView({ block: "nearest" });
  const isOnTop = () => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  };
  await expect.poll(isOnTop, { interval: 4, message: "something covers the button" }).toBe(true);
  element.focus();
  element.click();
}

/** Chooses a polite word in the sheet that More opens. The sheet stays open, and the line plays with that word. */
export async function choosePoliteWord(voice: Voice): Promise<void> {
  await page.getByRole("button", { name: /^Polite word / }).click();
  const word = page
    .getByRole("dialog", { name: "Polite word" })
    .getByRole("radio", { name: politeWords[voice].thai });
  await word.click();
  await expect.element(word).toBeChecked();
}

/** Changes the voice of whoever answers in the menu of a desktop, and closes the menu. */
export async function changeTheirVoice(to: "Male" | "Female"): Promise<void> {
  await page.getByRole("button", { name: "More" }).click();
  const row = page.getByRole("button", { name: /^Their voice / });
  await row.click();
  await expect.element(row).toHaveTextContent(`Their voice ${to}`);
  await userEvent.keyboard("{Escape}");
  await expect.element(row).not.toBeInTheDocument();
}

export function focusIsInside(): boolean {
  return document.activeElement?.closest('[role="dialog"]') instanceof Element;
}

/** A design token's hex as the browser computes it, with its alpha when it has one. */
export function rgb(hex: string): string {
  const [red, green, blue, alpha] = [1, 3, 5, 7].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16),
  );
  return alpha === undefined || Number.isNaN(alpha)
    ? `rgb(${red}, ${green}, ${blue})`
    : `rgba(${red}, ${green}, ${blue}, ${cssAlpha(alpha)})`;
}

const wordOfLine = '[data-slot="stage-words"], [data-slot="stage-words"] *';
const starting = "[data-starting-style]";
const placing = new Set(["scale", "translate", "transform", "rotate", "width", "height"]);
const transparent = "rgba(0, 0, 0, 0)";
const painted = new Map<string, readonly number[]>();

function contrastOn(surface: readonly string[], colour: string): number {
  const back = luminance(paint(surface));
  const front = luminance(paint([...surface, colour]));
  return (Math.max(back, front) + 0.05) / (Math.min(back, front) + 0.05);
}

function surfacesUnder(element: Element | null): string[] {
  if (element === null) return [];
  return [...surfacesUnder(element.parentElement), getComputedStyle(element).backgroundColor];
}

/** Each set of layers is painted once: reading a canvas back is slow, and a screen has few colours. */
function paint(layers: readonly string[]): readonly number[] {
  const key = layers.filter((layer) => layer !== transparent).join("|");
  const known = painted.get(key);
  if (known !== undefined) return known;
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (context === null) throw new Error("no canvas");
  for (const layer of layers) {
    context.fillStyle = layer;
    context.fillRect(0, 0, 1, 1);
  }
  const colour = Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3));
  painted.set(key, colour);
  return colour;
}

function luminance(channels: readonly number[]): number {
  const [red = 0, green = 0, blue = 0] = channels.map((channel) => {
    const share = channel / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function cssAlpha(byte: number): number {
  const twoDecimals = Math.round((byte / 255) * 100) / 100;
  return Math.round(twoDecimals * 255) === byte
    ? twoDecimals
    : Math.round((byte / 255) * 1000) / 1000;
}

/** What only a screen reader finds. With the focus, as a skip link, it is in sight. */
const unseen = ".sr-only:not(:focus)";

/** What the hidden line for screen readers says after a clip. */
export function saidAfterSound(): string | null | undefined {
  return document.querySelector('[data-slot="said-after-sound"]')?.textContent;
}

/** Presses a key where the focus is, at this very moment: before the page can draw or run an effect again. */
export function pressAtOnce(key: string): void {
  const press = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  (document.activeElement ?? document.body).dispatchEvent(press);
}

/** Expects words that hang freely over a page to be whole on the screen and to cover no text and no button. */
export function expectCoversNothing(words: Element): void {
  const { left, right, top, bottom } = textBoxOf(words);
  expect(left).toBeGreaterThanOrEqual(0);
  expect(right).toBeLessThanOrEqual(window.innerWidth);
  expect(bottom).toBeLessThanOrEqual(window.innerHeight);
  const others = [...document.querySelectorAll("h1, p, button")].filter(
    (other) => other !== words && other.closest(".sr-only") === null,
  );
  const covered = others.filter((other) => {
    const box = other instanceof HTMLButtonElement ? boxOf(other) : textBoxOf(other);
    return box.left < right && box.right > left && box.top < bottom && box.bottom > top;
  });
  expect(others.length).toBeGreaterThan(4);
  expect(covered.map(({ textContent }) => textContent)).toEqual([]);
}

export function textBoxOf(element: Element): DOMRect {
  const text = document.createRange();
  text.selectNodeContents(element);
  return text.getBoundingClientRect();
}

/** One box for each line of an element. A link in a text can begin at the end of a line and go on in the next one. */
function linesOf(element: Element): readonly DOMRect[] {
  return [...element.getClientRects()].filter(({ width, height }) => width > 0 && height > 0);
}
