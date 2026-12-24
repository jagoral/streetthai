import { readFile } from "node:fs/promises";
import firstDays from "../src/content/packs/first-days.json" with { type: "json" };
import { expect, test } from "./network-guard.ts";

test.use({ serviceWorkers: "block" });

test("a learner goes from Home to Phrases, hears a phrase of the open Topic with a click, stops it on its row and Play starts it again", async ({
  page,
}) => {
  const card = firstDays.phrases.find(({ id }) => id === "pay-by-scan");
  if (card === undefined) throw new Error("the committed pack lacks the first phrase of the list");
  const title = card.meaning.replace(/\.$/, "");
  const clipUrl = card.lines.male.clip.url;
  const clip = await readFile(new URL("../src/content/fixtures/fixture-clip.mp3", import.meta.url));
  await page.route(clipUrl, (route) =>
    route.fulfill({ status: 200, contentType: "audio/mpeg", body: clip }),
  );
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

  const startedClips = () => page.evaluate(() => Reflect.get(window, "startedClips"));

  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Phrases" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Phrases" })).toBeVisible();
  await page.getByRole("link", { name: /^First days, / }).click();
  await page.getByRole("link", { name: title, exact: true }).click();
  await expect(page.getByRole("heading", { level: 2, name: card.meaning })).toBeVisible();
  await expect.poll(startedClips).toEqual([{ src: clipUrl, outcome: "playing" }]);
  await page.getByRole("link", { name: `${title}, open` }).click();
  await page.getByRole("button", { name: `Play: ${card.meaning}`, pressed: false }).click();

  await expect.poll(startedClips).toEqual([
    { src: clipUrl, outcome: "playing" },
    { src: clipUrl, outcome: "playing" },
  ]);
});

interface StartedClip {
  src: string;
  outcome: string;
}
