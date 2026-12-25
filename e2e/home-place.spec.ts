import library from "../src/content/index.json" with { type: "json" };
import { expect, test } from "./network-guard.ts";
import { recordScenes, scenesSeen } from "./scenes-seen.ts";

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

test("Start and Play on Home lead to a clip, and Home goes on after the last opened phrase, also after a reload, and never shows the first Scene first", async ({
  page,
}) => {
  const { topicId, scenes, titleOf } = firstTopic();
  const [first, second] = scenes;
  if (first === undefined || second === undefined) throw new Error("Home needs two Scenes");
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  const scene = page.getByRole("heading", { level: 2 });
  await expect(scene).toHaveText(first.title);
  await page.getByRole("link", { name: `Start: ${titleOf(first.phrases[0])}` }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: titleOf(first.phrases[0]) }),
  ).toBeVisible();
  const clip = page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function playAndTell(this: HTMLMediaElement) {
          resolve();
          return play.call(this);
        };
      }),
  );
  await page.getByRole("button", { name: "Play your line" }).click();
  await clip;
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.goBack();
  await expect(
    page.getByRole("link", { name: `Start: ${titleOf(first.phrases[1])}` }),
  ).toBeVisible();

  const places = {
    opened: { [topicId]: second.phrases[0] },
    topicId,
    freeTopicId: topicId,
  };
  await page.evaluate(
    (kept) => localStorage.setItem("streetthai.places.v1", kept),
    JSON.stringify(places),
  );
  await recordScenes(page);
  await page.reload();
  await expect(
    page.getByRole("link", { name: `Start: ${titleOf(second.phrases[1])}` }),
  ).toBeVisible();
  await expect.poll(() => scenesSeen(page)).toEqual([second.title]);
});

/** The Topic that Home starts with, from the library this build holds. */
function firstTopic() {
  const [pack] = library;
  if (pack?.topic === undefined) throw new Error("the library starts without a Topic");
  const meanings = new Map(pack.phrases.map(({ id, meaning }) => [id, meaning]));
  return {
    topicId: pack.id,
    scenes: pack.topic.scenes,
    titleOf: (id = "") => (meanings.get(id) ?? id).replace(/\.$/, ""),
  };
}
