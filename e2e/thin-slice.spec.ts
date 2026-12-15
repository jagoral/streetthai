import type { Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { expect, test } from "./network-guard.ts";

test.use({ serviceWorkers: "block" });

test("a learner goes from Home to Phrases, opens a card and Play starts its clip", async ({
  page,
}) => {
  const clipUrl = "/e2e/thin-slice-clip.mp3";
  const patchedChunks = await serveCardClip(page, clipUrl);
  await page.addInitScript(() => {
    const started: StartedClip[] = [];
    Object.assign(window, { startedClips: started });
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function playAndRecord(this: HTMLMediaElement) {
      const entry = { src: this.src, outcome: "pending" };
      started.push(entry);
      const playing = play.call(this);
      playing.then(
        () => (entry.outcome = "playing"),
        (error: unknown) => (entry.outcome = String(error)),
      );
      return playing;
    };
  });

  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.getByRole("main").getByRole("link", { name: "Phrases" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Phrases" })).toBeVisible();
  await page.getByRole("link", { name: card.meaning }).click();
  await expect(page.getByRole("heading", { level: 1, name: card.meaning })).toBeVisible();
  await page.getByRole("button", { name: "Play your line" }).click();

  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, "startedClips")))
    .toEqual([{ src: new URL(clipUrl, page.url()).href, outcome: "playing" }]);
  expect(patchedChunks()).toBe(1);
});

const card = { id: "drop-off", meaning: "Please leave it at the lobby." } as const;

interface StartedClip {
  src: string;
  outcome: string;
}

async function serveCardClip(page: Page, clipUrl: string): Promise<() => number> {
  const clip = await readFile(new URL("../src/content/fixtures/fixture-clip.mp3", import.meta.url));
  await page.route(`**${clipUrl}`, (route) =>
    route.fulfill({ status: 200, contentType: "audio/mpeg", body: clip }),
  );
  const cardLines = new RegExp(`(id:(["'\`])${card.id}\\2[^]*?lines:\\{male:\\{)`);
  let patched = 0;
  await page.route("**/assets/*.js", async (route) => {
    const response = await route.fetch();
    const script = await response.text();
    if (!cardLines.test(script)) {
      await route.fulfill({ response });
      return;
    }
    patched += 1;
    await route.fulfill({
      response,
      body: script.replace(cardLines, `$1clip:{url:${JSON.stringify(clipUrl)},source:"preview"},`),
    });
  });
  return () => patched;
}
