import { expect, type Locator, type Page } from "@playwright/test";

/** Taps once somebody can have seen the screen, because an earlier tap counts for nobody. */
export async function tap(button: Locator): Promise<void> {
  await expect(button).toBeVisible();
  await button.page().clock.fastForward(timeToSee);
  await button.click();
}

/** Holds "Speak" as long as the longest line takes. Every voice is quiet by `beforeLettingGo`. */
export async function say(page: Page, beforeLettingGo?: () => Promise<void>): Promise<void> {
  await page.getByRole("button", { name: "Speak" }).hover();
  await page.clock.fastForward(timeToSee);
  await page.mouse.down();
  await page.clock.fastForward(timeOfALongLine);
  await beforeLettingGo?.();
  await page.mouse.up();
}

/**
 * Waits on *Today*, or in the first visit, until the phone has every recording of the next talks. Without a signal the talk is planned with
 * what the phone has, so it gets shorter when the signal goes before that. A network that rests proves nothing here,
 * because recordings wait for their turn in the app, and each is stored after it came.
 */
export async function waitForTalksOnPhone(page: Page): Promise<void> {
  const saysHowMany = page.locator("[data-recordings-ahead]");
  await expect(async () => {
    const needed = Number(await saysHowMany.getAttribute("data-recordings-ahead"));
    expect(needed, "recordings that the next talks need").toBeGreaterThan(0);
    expect(await page.evaluate(neededOnPhone), "those on the phone").toBe(needed);
  }).toPass();
}

interface KeptFile {
  readonly isNeeded?: boolean;
}

async function neededOnPhone(): Promise<number> {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const opening = indexedDB.open("streetthai-clips");
    opening.addEventListener("success", () => resolve(opening.result));
    opening.addEventListener("error", () => reject(opening.error));
  });
  const files = await new Promise<readonly KeptFile[]>((resolve, reject) => {
    const asking = database.transaction("files").objectStore("files").getAll();
    asking.addEventListener("success", () => resolve(asking.result));
    asking.addEventListener("error", () => reject(asking.error));
  });
  database.close();
  return files.filter(({ isNeeded }) => isNeeded).length;
}

const timeToSee = 400;
const timeOfALongLine = 4000;
