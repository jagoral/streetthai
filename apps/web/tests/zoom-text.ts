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
