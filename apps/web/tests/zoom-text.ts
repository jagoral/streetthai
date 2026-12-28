import { expect } from "vitest";

/** Simulates larger text with a root `zoom`, and waits until the page is laid out with it. */
export async function zoomText(zoom: number): Promise<void> {
  document.documentElement.style.setProperty("zoom", String(zoom));
  const { body } = document;
  const width = () => body.getBoundingClientRect().width;
  await expect
    .poll(() => width() / Number.parseFloat(getComputedStyle(body).width), { interval: 4 })
    .toBeCloseTo(zoom, 2);
  await expect.poll(() => Math.round(width()), { interval: 4 }).toBe(window.innerWidth);
}

/** Takes the zoom away and waits until the next frame is drawn, because Chromium keeps the old zoom on some elements until then. */
export async function resetZoom(): Promise<void> {
  const root = document.documentElement;
  if (root.style.getPropertyValue("zoom") === "") return;
  root.style.removeProperty("zoom");
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

/**
 * Makes the text larger as a phone does whose text size is set higher: the text grows, up to 130%, and the
 * window and the space around the text stay. Call `resetText` after the test.
 */
export function growText(scale: number): void {
  document.documentElement.style.setProperty("--text-scale", String(scale));
}

/** Makes the text of the page larger than a phone does on its own, as some browsers and tools for low vision can. */
export function forceText(scale: number): void {
  document.documentElement.style.fontSize = `${scale * 100}%`;
}

export function resetText(): void {
  document.documentElement.style.removeProperty("font-size");
  document.documentElement.style.removeProperty("--text-scale");
}
