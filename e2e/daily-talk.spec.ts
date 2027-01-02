import type { Page } from "@playwright/test";
import { collectConsoleProblems } from "./console-problems.ts";
import { expect, test } from "./network-guard.ts";

test.use({ viewport: { width: 390, height: 844 } });

test("a whole evening is held without a signal, from Start on Today to its picture in My days", async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("streetthai.talks-done.v1", '["evening:1","evening:2","evening:3"]');
    let seed = 4;
    Math.random = () => {
      seed = (seed * 16_807) % 2_147_483_647;
      return seed / 2_147_483_647;
    };
    const { play } = HTMLMediaElement.prototype;
    let heard = 0;
    HTMLMediaElement.prototype.play = function listen() {
      this.addEventListener("ended", () => (heard += 1), { once: true });
      return play.call(this);
    };
    Object.assign(window, { clipsHeard: () => heard });
  });
  const problems = collectConsoleProblems(page);
  const failed: string[] = [];
  page.on("requestfailed", (request) => failed.push(new URL(request.url()).pathname));
  await page.clock.install();
  await page.goto("/new");
  const start = page.getByRole("button", { name: "Start, 3 minutes" });
  await expect(start).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  await start.click();

  const taps = await talkToTheEnd(page);

  await expect(page.getByText("Done for now. Next time:")).toBeVisible();
  expect(taps.filter((name) => name === "Speak").length, "turns spoken").toBeGreaterThan(3);
  const done = await page.evaluate(() => localStorage.getItem("streetthai.talks-done.v1"));
  expect(JSON.parse(done ?? "[]")).toContain("evening:4");
  const told = page.getByRole("link", { name: /Now in My days$/ });
  const answer = ((await told.textContent()) ?? "").replace("Now in My days", "");
  expect(answer.length).toBeGreaterThan(1);
  await page.getByRole("link", { name: "My days", exact: true }).click();
  await expect(page.getByRole("heading", { name: "My days", level: 1 })).toBeVisible();
  await expect(page.getByRole("main").getByText(answer, { exact: true })).toBeVisible();
  await expect(page.locator('main [data-slot="day-picture"]')).toBeVisible();
  expect(failed).toEqual([]);
  expect(problems).toEqual([]);
});

/**
 * Speaks where it is the Learner's turn, listens to the line that they then hear, and elsewhere taps what stands first.
 * It answers with the names of the taps.
 */
async function talkToTheEnd(page: Page): Promise<readonly string[]> {
  const foot = page.locator('[data-slot="talk-foot"]:not([inert])').getByRole("button");
  const pictures = page.locator('main:not(:has([data-slot="talk-foot"])) li').getByRole("button");
  const speak = foot.and(page.getByRole("button", { name: "Speak" }));
  const oneMore = page.getByRole("button", { name: "One more talk now" });
  const way = oneMore.or(speak).or(foot.first()).or(pictures.first()).first();
  const clipsHeard = () => page.evaluate<number>("clipsHeard()");
  const taps: string[] = [];
  for (;;) {
    await expect(way).toBeVisible();
    if (await oneMore.isVisible()) return taps;
    if (await speak.isVisible()) {
      taps.push("Speak");
      await speak.hover();
      await page.mouse.down();
      await page.clock.fastForward(timeOfALongLine);
      const before = await clipsHeard();
      await page.mouse.up();
      await expect.poll(clipsHeard, "the line of the turn sounds").toBeGreaterThan(before);
    } else {
      taps.push((await way.textContent()) ?? "");
      await way.click();
    }
  }
}

const timeOfALongLine = 4000;
