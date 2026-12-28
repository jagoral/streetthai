import type { Page } from "@playwright/test";

/** Notes on every frame which Scenes the steps of today name, from the next load of a page on. */
export async function recordScenes(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { scenesSeen: seen });
    const look = () => {
      for (const step of document.querySelectorAll('[data-slot="day-steps"] li')) {
        const title = /Learn “(.+)”/.exec(step.textContent ?? "")?.[1];
        if (title === undefined || seen.includes(title)) continue;
        if (step.checkVisibility({ visibilityProperty: true })) seen.push(title);
      }
      requestAnimationFrame(look);
    };
    look();
  });
}

/** The titles that were seen, the first one first. Poll it: a frame may still be on its way. */
export function scenesSeen(page: Page): Promise<readonly string[]> {
  return page.evaluate(() => Reflect.get(window, "scenesSeen"));
}
