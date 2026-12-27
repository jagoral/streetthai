import library from "../src/content/index.json" with { type: "json" };
import { expect, test } from "./network-guard.ts";

test.use({ serviceWorkers: "block" });

for (const { device, viewport, part } of [
  { device: "a phone", viewport: { width: 390, height: 844 }, part: "day-on-home" },
  { device: "a laptop", viewport: { width: 1440, height: 900 }, part: "day-on-home" },
  { device: "a laptop", viewport: { width: 1440, height: 900 }, part: "old-phrase-stage" },
]) {
  test(`Home on ${device} goes on with the new phrases where ${part} does not load`, async ({
    page,
  }) => {
    const { opened, next } = begun();
    await page.setViewportSize(viewport);
    await page.addInitScript((ids) => {
      const last = "2026-01-02";
      const lines = ids.map((id) => [id, { days: 1, last }]);
      localStorage.setItem("streetthai.places.v2", JSON.stringify({ opened: ids, recent: ids }));
      localStorage.setItem("streetthai.met-days.v1", JSON.stringify({ last, lines }));
    }, opened);
    const failed: string[] = [];
    await page.route(`**/assets/${part}-*.js`, async (route) => {
      failed.push(route.request().url());
      await route.abort();
    });
    await page.goto("/");
    const main = page.getByRole("main");
    await expect(
      device === "a phone"
        ? main.getByRole("link", { name: `Continue: ${next}` })
        : main.getByRole("heading", { level: 2, name: next }),
    ).toBeVisible();
    await expect(main.getByText("Phrases from earlier days")).toHaveCount(0);
    expect(failed).not.toEqual([]);
  });
}

/** Somebody who has met the first two phrases of the library on an earlier day. */
function begun() {
  const [pack] = library;
  const [first, second, third] = pack?.topic?.scenes[0]?.phrases ?? [];
  const next = pack?.phrases.find(({ id }) => id === third)?.meaning.replace(/\.$/, "");
  if (first === undefined || second === undefined || next === undefined) {
    throw new Error("the first Scene needs three phrases");
  }
  return { opened: [first, second], next };
}
