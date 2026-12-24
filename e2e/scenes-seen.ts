import type { Page } from "@playwright/test";

/** Notes on every frame which Scene titles can be seen, from the next load of a page on. */
export async function recordScenes(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { scenesSeen: seen });
    const look = () => {
      for (const title of document.querySelectorAll("h2")) {
        const text = title.textContent ?? "";
        if (title.checkVisibility({ visibilityProperty: true }) && !seen.includes(text)) {
          seen.push(text);
        }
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
