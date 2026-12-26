import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { buildUpCatalog as content } from "./build-up-library.ts";
import { expectNoHorizontalOverflow, expectReadable } from "./screen-checks.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

useAppPage("step-by-step-test", [390, 844]);

afterEach(resetZoom);

const way = page.getByRole("link", {
  name: "Learn it in 4 steps",
  exact: true,
});
const built = page.getByRole("heading", { level: 1, name: "Can I pay by scanning a QR code?" });
test("a phrase offers its own Build-up, and Back leads there again", async () => {
  const app = await mountApp("/phrases/pay-by-scan", { content });
  await way.click();
  await expect.element(page.getByRole("heading", { level: 1, name: "Can" })).toBeVisible();
  await page.getByRole("button", { name: "Next, without playing" }).click();
  await expect.poll(app.address).toBe("/phrases/build/can?from=phrase#2");
  await page.getByRole("link", { name: "Back to Can I pay by scanning a QR code?" }).click();
  await expect.element(built).toBeVisible();
  await expect.element(way).toHaveFocus();
  expect(app.address()).toBe("/phrases/pay-by-scan");
});

test("Back from the phrase then leads to the row of the phrase, not to that of its Build-up", async () => {
  await mountApp("/topics/first-days", { content });
  const row = page.getByRole("link", { name: /^Open: Can I pay by scanning a QR code\?/ });
  await expect.element(row).toBeInTheDocument();
  row.element().focus();
  await userEvent.keyboard("{Enter}");
  await way.click();
  await page.getByRole("link", { name: "Back to Can I pay by scanning a QR code?" }).click();
  await expect.element(way).toHaveFocus();
  await page.getByRole("link", { name: /^Back to / }).click();
  await expect.element(row).toHaveFocus();
});

test("the offer does not change where Next phrase leads", async () => {
  const app = await mountApp("/phrases/pay-by-scan", { content });
  await expect.element(way).toBeVisible();
  await page.getByRole("link", { name: "Next phrase" }).click();
  await expect.poll(app.address).toBe("/phrases/pay-cash");
  await expect.element(way).not.toBeInTheDocument();
});

test.each(["?list=saved", "?list=words"])(
  "a phrase opened with %s has no such offer",
  async (search) => {
    await mountApp(`/phrases/pay-by-scan${search}`, { content, saved: ["pay-by-scan"] });
    await expect.element(built).toBeVisible();
    expect(document.querySelector('[data-slot="step-by-step"]')).toBeNull();
  },
);

test("once its last step was seen it has a tick, also after a visit from the Topic", async () => {
  const app = await mountApp("/phrases/build/can#3", { content });
  await expect.element(page.getByRole("heading", { level: 1, name: "Can I pay?" })).toBeVisible();
  await app.router.navigate({ to: "/phrases/$id", params: { id: "pay-by-scan" } });
  await expect.element(way).toBeVisible();
  await app.router.navigate({ to: "/phrases/build/$id", params: { id: "can" }, hash: "4" });
  await expect.element(page.getByText(/^The sentence is complete/)).toBeVisible();
  await app.router.navigate({ to: "/phrases/$id", params: { id: "pay-by-scan" } });
  await expect.element(page.getByRole("link", { name: "Learn it in 4 steps, done" })).toBeVisible();
});

test("a phrase with a Fuller Version and a Build-up shows both, clear of each other", async () => {
  const fuller = content.phrases.find(({ id }) => id === "pay-cash");
  const both = {
    ...content,
    fullerVersion: (id: string) => (id === "pay-by-scan" ? fuller : undefined),
  };
  await mountApp("/phrases/pay-by-scan", { content: both });
  const also = page.getByRole("link", { name: /^You can also say/ });
  await expect.element(also).toBeVisible();
  const [step, version] = [way, also].map((link) => link.element().getBoundingClientRect());
  expect(step?.bottom).toBeLessThanOrEqual(version?.top ?? 0);
});

test.each([
  [320, 568, 1],
  [360, 640, 1],
  [390, 844, 1],
  [360, 740, 2],
])(
  "at %i x %i and zoom %i the offer can be read, and takes no size from the strokes",
  async (width, height, zoom) => {
    await page.viewport(width, height);
    const app = await mountApp("/phrases/pay-by-scan", { content });
    await expect.element(way).toBeInTheDocument();
    if (zoom > 1) await zoomText(zoom);
    expectNoHorizontalOverflow(way.element());
    expectReadable(page.getByRole("main").element());
    const title = way.element().parentElement?.querySelector("p");
    if (!title) throw new Error("the card has no line over its title");
    const [over, own] = [title.lastElementChild ?? title, way.element()].map((element) =>
      element.getBoundingClientRect(),
    );
    if (over === undefined || own === undefined) throw new Error("nothing was measured");
    expect(
      own.left >= over.right + 8 || own.top >= over.bottom,
      "they do not cover each other",
    ).toBe(true);
    const size = heightOfStrokes();
    if (zoom > 1) return;
    await app.router.navigate({
      to: "/phrases/$id",
      params: { id: "pay-by-scan" },
      search: { list: "words" },
    });
    await expect.element(way).not.toBeInTheDocument();
    expect(size).toBe(heightOfStrokes());
  },
);

function heightOfStrokes(): number | undefined {
  const card = built.element().closest("[data-heading]");
  return card?.querySelector('[data-slot="tone-syllables"]')?.getBoundingClientRect().height;
}
