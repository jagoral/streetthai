import { expect, test } from "vitest";
import { page } from "vitest/browser";

import { mountApp, useAppPage } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { buildUpCatalog } from "./build-up-library.ts";
import { boxOf, expectBeside, swipeToNext } from "./screen-checks.ts";

import { startFreeDays } from "./start-free-days.ts";

/** The app loads this at the first Save. A test doesn't wait for that. */
await import("../src/features/saved/ask-to-keep.ts");

useAppPage("saved-phone-test", [360, 740]);

test("a phrase saved while the database still loads is there after the app was closed and opened again", async () => {
  const local = new Map<string, string>();
  const app = await mountApp("/phrases/how-much", {
    local,
    device: (own) => ({ ...own, open: () => new Promise(() => {}) }),
  });
  await save.click();
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await expect.element(status).toHaveTextContent("");
  expect(await app.stored()).toEqual([]);
  await app.close();

  const next = await mountApp("/phrases/how-much", { local });
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await expect.poll(next.stored).toEqual(["how-much"]);
});

test("the first Save asks the browser to keep the saves, and a no or an error changes nothing", async () => {
  let asked = 0;
  const persist = () => {
    asked += 1;
    return Promise.reject(new TypeError("not here"));
  };
  const app = await mountApp("/phrases/how-much", { persist });
  app.clock.hold();
  await expect.element(save).toHaveAttribute("aria-pressed", "false");
  expect(asked).toBe(0);
  await save.click();
  await expect.poll(() => asked).toBe(1);
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await expect.element(status).toHaveTextContent("Saved on this device");
  await expect.poll(app.stored).toEqual(["how-much"]);
  await save.click();
  await expect.poll(app.stored).toEqual([]);
  await save.click();
  await expect.poll(app.stored).toEqual(["how-much"]);
  expect(asked).toBe(1);
});

test("a second tap takes the phrase away and says so, and a third one brings it back", async () => {
  const app = await mountApp("/phrases/how-much");
  app.clock.hold();
  await save.click();
  await expect.element(status).toHaveTextContent("Saved on this device");
  await save.click();
  await expect.element(status).toHaveTextContent("Removed from Saved");
  await expect.element(save).toHaveAttribute("aria-pressed", "false");
  await expect.poll(app.stored).toEqual([]);
  await save.click();
  await expect.element(status).toHaveTextContent("");
  await expect.poll(app.stored).toEqual(["how-much"]);
});

test.each(["/phrases/build/can#4"])(
  "on a reply of %s nothing removes the saved phrase, and the bookmark comes back with it",
  async (path) => {
    const id = "pay-by-scan";
    const app = await mountApp(path, { content: buildUpCatalog, saved: [id] });
    await expect.element(save).toHaveAttribute("aria-pressed", "true");
    const more = page.getByRole("button", { name: "More", exact: true });
    const [place, before] = [boxOf(save.element()), boxOf(more.element())];
    await page.getByRole("button", { name: /^They may say: / }).click();
    await expect.element(page.getByRole("button", { name: /^Back to .+ Saved\./ })).toBeVisible();
    await expect.element(save).not.toBeInTheDocument();
    expect(boxOf(more.element())).toEqual(before);
    const under = document.elementFromPoint(
      place.left + place.width / 2,
      place.top + place.height / 2,
    );
    expect(under?.closest("button, a")).toBeNull();
    await page.getByRole("button", { name: /^Back to / }).click();
    await expect.element(save).toHaveAttribute("aria-pressed", "true");
    expect(boxOf(save.element())).toEqual(place);
    expect(await app.stored()).toEqual([id]);
  },
);

test("Saved says nothing about being empty until the saves are read", async () => {
  const opening = Promise.withResolvers<void>();
  await mountApp("/saved", {
    saved: ["how-much"],
    device: (own) => ({
      ...own,

      open: () => opening.promise.then(() => own.open()),
    }),
  }).catch(() => undefined);
  expect(page.getByText("Nothing saved yet.").query()).toBeNull();
  opening.resolve();
  await expect.element(page.getByRole("button", { name: "Play: How much is this?" })).toBeVisible();
});

test("Save again while the ink drains turns it around without a ball", async () => {
  await mountApp("/phrases/how-much", { saved: ["how-much"] });
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  const bookmark = document.querySelector('[data-slot="bookmark"]');
  await save.click();
  const ink = document.querySelector('[data-slot="bookmark-ink"]');
  await expect.poll(() => bookmark?.getAttribute("data-empty")).toBe("true");
  ink?.dispatchEvent(new TransitionEvent("transitionstart", { bubbles: true }));
  await expect.poll(() => bookmark?.getAttribute("data-empty")).toBe("false");
  await save.click();
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  expect(document.querySelector('[data-slot="bookmark-ball"]')).toBeNull();
});

test("a swipe in Saved opens the next open phrase, still inside Saved", async () => {
  const app = await mountApp("/phrases/pay-cash?list=saved", {
    saved: ["how-much", "less-spicy", "pay-cash"],
  });
  await expectBeside("after", "How much is this?");
  swipeToNext();
  await expect.element(heading("How much is this?")).toBeVisible();
  expect(app.address()).toBe("/phrases/how-much?list=saved");
});

test("the address of a locked phrase leads to the Pass page, still inside Saved", async () => {
  const app = await mountApp("/phrases/less-spicy?list=saved", { saved: ["less-spicy"] });
  await expect.element(save).toBeVisible();
  expect(app.address()).toBe("/plans?phrase=less-spicy&list=saved");
});

test("the bookmark rests while a payment runs", async () => {
  const app = await mountApp("/plans?phrase=less-spicy&list=saved", {
    saved: ["less-spicy"],
    signedInAs: learner,
  });
  await expect.element(save).toHaveAttribute("aria-disabled", "false");
  await startFreeDays();
  await expect.poll(() => app.paddle.opened).toHaveLength(1);
  app.clock.hold();
  app.paddle.emit("checkout.completed");
  await expect.element(save).toHaveAttribute("aria-disabled", "true");
  save.element().dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  expect(await app.stored()).toEqual(["less-spicy"]);
});

test("with a Pass every saved phrase plays in place", async () => {
  const { audio } = await mountApp("/saved", {
    saved: ["how-much", "less-spicy"],
    signedInAs: learner,
    serve: (server) => server.passUntil(daysAfter(30)),
  });
  await page.getByRole("button", { name: "Play: A bit less spicy, please." }).click();
  await expect.poll(() => audio.started).toHaveLength(1);
  await expect.element(page.getByText("AI voice")).toBeVisible();
});

test("with reduced motion the ink fades at once, without a ball, and a saved phrase opens without motion", async () => {
  await mountApp("/phrases/how-much", { saved: ["how-much"] });
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  expect(document.querySelector('[data-slot="bookmark"]')).toHaveAttribute("data-moves", "false");
  const ink = document.querySelector('[data-slot="bookmark-ink"]');
  if (ink === null) throw new Error("the bookmark has no ink");
  await save.click();
  await expect
    .poll(() => document.querySelector('[data-slot="bookmark"]')?.getAttribute("data-empty"))
    .toBe("true");
  await save.click();
  const { transitionProperty, transitionDuration, transitionDelay } = getComputedStyle(ink);
  expect([transitionProperty, transitionDuration, transitionDelay]).toEqual([
    "opacity",
    "0.12s",
    "0s",
  ]);
  const balls = [...document.querySelectorAll('[data-slot="bookmark-ball"]')];
  expect(balls.filter((ball) => getComputedStyle(ball).opacity !== "0")).toEqual([]);
  expect(balls.flatMap((ball) => ball.getAnimations())).toEqual([]);
});

const save = page.getByRole("button", { name: "Save phrase", exact: true });
const status = page.getByRole("status");

function heading(name: string) {
  return page.getByRole("heading", { name, exact: true });
}

/** The same device, whose Memory Bank refuses every write while the disk is full. */
