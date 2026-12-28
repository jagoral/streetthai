import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";

useAppPage("home-sound-late", [1280, 720]);

test("the program of today waits for the end of a sound that plays when it comes, and cuts nothing off", async () => {
  let early: Element | undefined;
  const watch = new MutationObserver(() => {
    if (early !== undefined) return;
    const main = document.querySelector('main [data-settled="true"]')?.closest("main");
    const play = main?.querySelector<HTMLElement>('button[aria-label^="Play: "]');
    if (!main || !play) return;
    early = main;
    play.click();
  });
  watch.observe(document.body, { attributes: true, childList: true, subtree: true });
  const { audio } = await mountApp("/");
  await expect.poll(() => audio.started).toHaveLength(1);
  watch.disconnect();
  await import("../src/features/old-lines/day-on-home.tsx");
  await import("../src/features/old-lines/old-phrase-stage.tsx");
  await twoFrames();
  expect(early?.isConnected).toBe(true);
  audio.setClipTime({ position: 0.5, length: 1 });
  await twoFrames();
  audio.finish();
  await expect.poll(() => early?.isConnected).toBe(false);
  await expect.element(page.getByText("1 of 5 done")).toBeVisible();
  expect(audio.started).toHaveLength(1);
});

function twoFrames() {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });
}
