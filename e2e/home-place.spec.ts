import library from "../src/content/index.json" with { type: "json" };
import { expect, test } from "./network-guard.ts";
import { recordScenes, scenesSeen } from "./scenes-seen.ts";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

test("Start and Play on Home lead to a clip, and Home goes on after the last phrase that was heard, also after a reload, and never shows the first Scene first, and an old phrase stays open after a reload", async ({
  page,
}) => {
  const { scenes, titleOf } = firstTopic();
  const [first, second] = scenes;
  if (first === undefined || second === undefined) throw new Error("Home needs two Scenes");
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Today");
  await expect(page.getByText(`Learn “${first.title}”`)).toBeVisible();
  await page.getByRole("link", { name: `Start: ${titleOf(first.phrases[0])}` }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: titleOf(first.phrases[0]) }),
  ).toBeVisible();
  const heard = page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function playAndTell(this: HTMLMediaElement) {
          this.addEventListener("ended", () => resolve(), { once: true });
          return play.call(this);
        };
      }),
  );
  await page.getByRole("button", { name: "Play your line" }).click();
  await heard;
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.goBack();
  await expect(
    page.getByRole("link", { name: `Continue: ${titleOf(first.phrases[1])}` }),
  ).toBeVisible();

  const opened = [...first.phrases, ...second.phrases.slice(0, 1)];
  await page.evaluate((ids) => {
    const { last } = JSON.parse(localStorage.getItem("streetthai.met-days.v1") ?? "{}");
    const lines = ids.map((id) => [id, { days: 1, last }]);
    localStorage.setItem("streetthai.places.v2", JSON.stringify({ opened: ids, recent: ids }));
    localStorage.setItem("streetthai.met-days.v1", JSON.stringify({ last, lines }));
  }, opened);
  await recordScenes(page);
  await page.reload();
  await expect(
    page.getByRole("link", { name: `Continue: ${titleOf(second.phrases[1])}` }),
  ).toBeVisible();
  await expect.poll(() => scenesSeen(page)).toEqual([second.title]);

  await page.evaluate((ids) => {
    const last = "2026-01-02";
    const lines = ids.map((id) => [id, { days: 1, last }]);
    localStorage.setItem("streetthai.met-days.v1", JSON.stringify({ last, lines }));
  }, opened);
  await page.reload();
  await page.getByRole("link", { name: "Continue: Phrases from earlier days" }).click();
  const old = page.getByRole("heading", { name: titleOf(first.phrases[0]) });
  await expect(old).toBeVisible();
  await page.reload();
  await expect(old).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/earlier");
});

/** The Topic that Home starts with, from the library this build holds. */
function firstTopic() {
  const [pack] = library;
  if (pack?.topic === undefined) throw new Error("the library starts without a Topic");
  const meanings = new Map(pack.phrases.map(({ id, meaning }) => [id, meaning]));
  return {
    scenes: pack.topic.scenes,
    titleOf: (id = "") => (meanings.get(id) ?? id).replace(/\.$/, ""),
  };
}
