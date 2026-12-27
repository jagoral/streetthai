import type { SavedPhrase } from "@streetthai/db";
import { designTokens } from "@streetthai/ui";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { DbConnection } from "../src/db/use-street-thai-db.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { day0, daysAfter, learner, type FakeBillingServer } from "./billing-harness.ts";
import { buildUpCatalog } from "./build-up-library.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  framesPassed,
  rgb,
  settle,
  expectBeside,
  swipeToNext,
} from "./screen-checks.ts";

useAppPage("saved-phone-test", [360, 740]);

test("Save keeps the phrase on the device, and the first one says where, once per device", async () => {
  const local = new Map<string, string>();
  const app = await mountApp("/phrases/how-much", { local });
  const release = app.clock.hold();
  await expect.element(save).toHaveAttribute("aria-pressed", "false");
  await save.click();
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await expect.element(status).toHaveTextContent("Saved on this device");
  expect(await app.stored()).toEqual(["how-much"]);
  expect(boxOf(status.element()).right).toBeLessThanOrEqual(boxOf(save.element()).left);
  const shownAt = app.clock.now().getTime();
  release();
  await expect.element(status).toHaveTextContent("");
  expect(app.clock.now().getTime() - shownAt).toBe(4_000);

  app.clock.hold();
  await app.router.navigate({ to: "/phrases/$id", params: { id: "pay-cash" } });
  await expect.element(heading("I'll pay in cash")).toBeVisible();
  await save.click();
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await expect.poll(app.stored).toEqual(["pay-cash", "how-much"]);
  await expect.element(status).toHaveTextContent("");
  expect(local.get("streetthai.first-save.v1")).toBe("told");
});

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

test.each(["/phrases/how-much?list=saved", "/phrases/build/can#4"])(
  "on a reply of %s nothing removes the saved phrase, and the bookmark comes back with it",
  async (path) => {
    const id = path.includes("build") ? "pay-by-scan" : "how-much";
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

test("another phrase takes the message away", async () => {
  const app = await mountApp("/phrases/how-much");
  app.clock.hold();
  await save.click();
  await expect.element(status).toHaveTextContent("Saved on this device");
  await app.router.navigate({ to: "/phrases/$id", params: { id: "pay-cash" } });
  await expect.element(heading("I'll pay in cash")).toBeVisible();
  await expect.element(status).toHaveTextContent("");
});

test("Save never stops a phrase that plays, and makes no sound", async () => {
  const app = await mountApp("/phrases/how-much");
  await page.getByRole("button", { name: "Play your line" }).click();
  await expect.poll(() => app.audio.started).toHaveLength(1);
  const { heard } = app.clickSounds;
  const before = heard.length;
  await save.click();
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await expect
    .element(page.getByRole("button", { name: "Play your line" }))
    .toHaveAttribute("aria-pressed", "true");
  expect(heard).toHaveLength(before);
});

test("a device that refuses empties the bookmark and says so, and the same tap works later", async () => {
  const disk = { isFull: true };
  const app = await mountApp("/phrases/how-much", { device: (own) => refusing(own, disk) });
  const release = app.clock.hold();
  await save.click();
  await expect.element(status).toHaveTextContent("Couldn't save. Try again.");
  await expect.element(save).toHaveAttribute("aria-pressed", "false");
  expect(boxOf(status.element()).left).toBeGreaterThanOrEqual(
    boxOf(page.getByRole("link", { name: "Back to First days" }).element()).right,
  );
  release();
  await expect.element(status).toHaveTextContent("");

  disk.isFull = false;
  await save.click();
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await expect.poll(app.stored).toEqual(["how-much"]);

  disk.isFull = true;
  app.clock.hold();
  await save.click();
  await expect.element(status).toHaveTextContent("Couldn't remove. Try again.");
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
});

test("Phrases has a Saved row from the first save on, and it leads to the last saved one first", async () => {
  const app = await mountApp("/phrases", { saved: ["how-much", "less-spicy"] });
  await savedRow("Saved, 2 phrases").click();
  await expect.element(heading("Saved")).toBeVisible();
  expect(app.address()).toBe("/saved");
  await expect
    .poll(() => rows().map((row) => row.textContent))
    .toEqual([
      expect.stringContaining("A bit less spicy, please"),
      expect.stringContaining("How much is this?"),
    ]);
  await expect.element(page.getByText(notice)).toBeVisible();
  expect(document.querySelector("nav a")).not.toBeVisible();
});

test("Phrases has no Saved row before the first save", async () => {
  await mountApp("/phrases");
  await expect.element(heading("Phrases")).toBeVisible();
  await expect.element(page.getByRole("link", { name: "First days, 15 phrases" })).toBeVisible();
  expect(page.getByRole("link", { name: /^Saved/ }).query()).toBeNull();
});

test("Back from a phrase opens its Topic at the old place, and after the first save Phrases from the top", async () => {
  await page.viewport(360, 420);
  const app = await mountApp("/phrases", { signedInAs: learner, serve: withPass });
  const topic = page.getByRole("link", { name: "Home and deliveries, 8 phrases" });
  await expect.element(topic).toBeInTheDocument();
  await scrollPage(200);
  topic.element().dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  const openRow = page.getByRole("link", { name: /^Open: / }).last();
  await expect.element(page.getByRole("button", { name: /^Play: / }).last()).toBeInTheDocument();
  await scrollPage(document.documentElement.scrollHeight);
  const isDown = window.scrollY > 300;
  const before = Math.round(openRow.element().getBoundingClientRect().top);
  openRow.element().dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  await expect.element(save).toBeVisible();
  await save.click();
  await expect.poll(app.stored).toHaveLength(1);

  await page.getByRole("link", { name: "Back to Home and deliveries" }).click();
  await expect.element(heading("Home and deliveries")).toBeInTheDocument();
  expect(isDown).toBe(true);
  await expect.poll(() => Math.round(openRow.element().getBoundingClientRect().top)).toBe(before);
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.element(savedRow("Saved, 1 phrase")).toBeVisible();
  expect(window.scrollY).toBe(0);
});

test("a new visit to a Topic or Saved forgets how far an earlier one was scrolled", async () => {
  const saved = ["less-sweet", "takeaway", "delicious", "pay-cash", "no-chili", "how-much"];
  const app = await mountApp("/topics/first-days", { saved });
  const visit = async (list: "/topics/first-days" | "/saved", first: string, back: string) => {
    await expect.element(page.getByRole("link", { name: `Open: ${first}` })).toBeVisible();
    await scrollPage(150);
    await app.router.navigate({ to: "/phrases/$id", params: { id: "check-bill" } });
    await expect.poll(() => window.scrollY).toBe(0);
    await framesPassed();
    await app.router.navigate({ href: list });
    const row = page.getByRole("link", { name: `Open: ${first}` });
    await expect.element(row).toBeVisible();
    expect(window.scrollY).toBe(0);
    row.element().dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    await page.getByRole("link", { name: back }).click();
    await expect.element(page.getByRole("link", { name: `Open: ${first}` })).toBeVisible();
    expect(window.scrollY).toBe(0);
  };
  await visit("/topics/first-days", "Not spicy, please.", "Back to First days");
  await app.router.navigate({ to: "/saved" });
  await visit("/saved", "How much is this?", "Back to Saved");
});

test("a device that cannot read its saves shows Phrases instead of an empty Saved", async () => {
  const app = await mountApp("/saved", {
    device: (own) => ({ ...own, open: () => openWithoutSaves(own) }),
  });
  await expect.element(heading("Phrases")).toBeVisible();
  expect(app.address()).toBe("/phrases");
});

test("nothing saved shows the mark and how to save, without the line about browser data", async () => {
  await mountApp("/saved");
  await expect.element(page.getByText("Nothing saved yet.")).toBeVisible();
  await expect
    .element(page.getByText("Tap the bookmark on a phrase to keep it here."))
    .toBeVisible();
  expect(page.getByText(notice).query()).toBeNull();
  expect(page.getByText("AI voice").query()).toBeNull();
});

test("Saved says nothing about being empty until the saves are read", async () => {
  const opening = Promise.withResolvers<void>();
  await mountApp("/saved", {
    saved: ["how-much"],
    device: (own) => ({
      ...own,
      current: () => undefined,
      open: () => opening.promise.then(() => own.open()),
    }),
  }).catch(() => undefined);
  expect(page.getByText("Nothing saved yet.").query()).toBeNull();
  opening.resolve();
  await expect.element(page.getByRole("button", { name: "Play: How much is this?" })).toBeVisible();
});

test("the address of the replies opens the phrase with the first one large, and stays inside Saved", async () => {
  const app = await mountApp("/phrases/pay-cash/replies?list=saved", {
    saved: ["how-much", "pay-cash"],
  });
  const reply = page.getByRole("button", { name: /^They may say: / });
  await expect.element(reply).toHaveAttribute("aria-current", "true");
  expect(app.audio.started).toEqual([]);
  await expect.element(save).not.toBeInTheDocument();
  await page.getByRole("link", { name: "Next phrase", exact: true }).click();
  await expect.element(heading("How much is this?")).toBeVisible();
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  expect(app.address()).toBe("/phrases/how-much?list=saved");
  await expect.element(reply).not.toHaveAttribute("aria-current");
  await page.getByRole("link", { name: "Back to Saved" }).click();
  await expect.element(heading("Saved")).toBeVisible();
});

test("in Saved the neighbours pass over a locked phrase, and a removed one keeps its place", async () => {
  const app = await mountApp("/phrases/pay-cash?list=saved", {
    saved: ["how-much", "less-spicy", "pay-cash", "delicious"],
  });
  await expectBeside("before", "It was really delicious");
  await expectBeside("after", "How much is this?");
  await save.click();
  await expect.element(save).toHaveAttribute("aria-pressed", "false");
  await expect.poll(app.stored).toEqual(["delicious", "less-spicy", "how-much"]);
  await expectBeside("before", "It was really delicious");
  await expectBeside("after", "How much is this?");
  await save.click();
  await expect.poll(app.stored).toEqual(["delicious", "pay-cash", "less-spicy", "how-much"]);
});

test("a phrase that was removed and saved again later goes first", async () => {
  const app = await mountApp("/phrases/how-much?list=saved", { saved: ["how-much", "pay-cash"] });
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await save.click();
  await expect.poll(app.stored).toEqual(["pay-cash"]);
  await app.router.navigate({ to: "/phrases/$id", params: { id: "pay-cash" } });
  await expect.element(heading("I'll pay in cash")).toBeVisible();
  await app.router.navigate({ to: "/phrases/$id", params: { id: "how-much" } });
  await expect.element(heading("How much is this?")).toBeVisible();
  await save.click();
  await expect.poll(app.stored).toEqual(["how-much", "pay-cash"]);
});

test("leaving a removed phrase ends the visit: opened again from its Topic, a new save goes first", async () => {
  const app = await mountApp("/phrases/how-much", { saved: ["how-much", "pay-cash"] });
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await save.click();
  await expect.poll(app.stored).toEqual(["pay-cash"]);
  await page.getByRole("link", { name: "Back to First days" }).click();
  await page.getByRole("button", { name: "Play: How much is this?" }).last().click();
  await page.getByRole("link", { name: "Open: How much is this?" }).click();
  await save.click();
  await expect.poll(app.stored).toEqual(["how-much", "pay-cash"]);
});

test("a locked row opens the Pass page with the bookmark, which removes and undoes, and Close goes back", async () => {
  const app = await mountApp("/saved", { saved: ["how-much", "less-spicy"] });
  const locked = page.getByRole("link", {
    name: "A bit less spicy, please. Locked. Opens the Thailand Pass.",
  });
  await expect.element(locked).toHaveTextContent("A bit less spicy, pleaseWith the Thailand Pass");
  await locked.click();
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await save.click();
  await expect.poll(app.stored).toEqual(["how-much"]);
  await expect.element(save).toHaveAttribute("aria-pressed", "false");
  await save.click();
  await expect.poll(app.stored).toEqual(["less-spicy", "how-much"]);
  await page.getByRole("button", { name: "Close" }).click();
  await expect.element(heading("Saved")).toBeVisible();
  await expect.element(locked).toHaveFocus();
});

test("after a locked phrase was removed the focus goes to the arrow", async () => {
  const app = await mountApp("/saved", { saved: ["how-much", "less-spicy"] });
  await page.getByRole("link", { name: /^A bit less spicy, please/ }).click();
  await save.click();
  await expect.poll(app.stored).toEqual(["how-much"]);
  await page.getByRole("button", { name: "Close" }).click();
  await expect.element(page.getByRole("link", { name: "Back to Phrases" })).toHaveFocus();
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.element(savedRow("Saved, 1 phrase")).toBeVisible();
});

test("a first save that is still being written when the Learner leaves tells where saves live next time", async () => {
  const writing = Promise.withResolvers<void>();
  const app = await mountApp("/phrases/how-much", {
    device: (own) => ({ ...own, open: () => writing.promise.then(() => own.open()) }),
  });
  app.clock.hold();
  await save.click();
  await app.router.navigate({ to: "/phrases/$id", params: { id: "pay-cash" } });
  await expect.element(heading("I'll pay in cash")).toBeVisible();
  writing.resolve();
  await expect.poll(app.stored).toEqual(["how-much"]);
  await save.click();
  await expect.element(status).toHaveTextContent("Saved on this device");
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

test("a locked phrase opened from Phrases has no bookmark, and Close of a fresh page follows the list", async () => {
  const app = await mountApp("/plans?phrase=less-spicy", { saved: ["less-spicy"] });
  await expect.element(page.getByRole("button", { name: "Close" })).toBeVisible();
  expect(save.query()).toBeNull();
  await app.router.navigate({ href: "/plans?phrase=less-spicy&list=saved", replace: true });
  await expect.element(save).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();
  await expect.poll(app.address).toBe("/saved");
});

test("buying the Pass from a locked phrase of Saved opens that phrase, still inside Saved", async () => {
  const app = await mountApp("/plans?phrase=less-spicy&list=saved", {
    saved: ["how-much", "less-spicy"],
    signedInAs: learner,
    serve: (server) => server.free(),
  });
  await page.getByRole("checkbox").click();
  await page.getByRole("button", { name: /^Get the Pass/ }).click();
  await expect.poll(() => app.paddle.opened).toHaveLength(1);
  app.server.passUntil(daysAfter(90));
  app.paddle.emit("checkout.completed", "checkout.closed");
  await page.getByRole("button", { name: "Done" }).click();
  await expect.element(page.getByRole("link", { name: "Back to Saved" })).toBeVisible();
  expect(app.address()).toBe("/phrases/less-spicy?list=saved");
});

test("the way back to Saved finds the row that opened the phrase", async () => {
  await mountApp("/saved", { saved: ["how-much", "less-sweet"] });
  const arrow = page.getByRole("link", { name: "Open: How much is this?" });
  await page.getByRole("button", { name: "Play: How much is this?" }).click();
  await arrow.click();
  await page.getByRole("link", { name: "Back to Saved" }).click();
  await expect.element(arrow).toHaveFocus();
  expect(getComputedStyle(arrow.element()).opacity).toBe("1");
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

test("in Saved Next phrase goes on inside the list, and Done leads back to the row that was open last", async () => {
  const app = await mountApp("/phrases/pay-cash?list=saved", {
    saved: ["how-much", "less-spicy", "pay-cash"],
  });
  await page.getByRole("link", { name: "Next phrase", exact: true }).click();
  await expect.element(heading("How much is this?")).toBeVisible();
  expect(app.address()).toBe("/phrases/how-much?list=saved");
  await page.getByRole("link", { name: "Done", exact: true }).click();
  await expect.element(heading("Saved")).toBeVisible();
  await expect.element(page.getByRole("link", { name: "Open: How much is this?" })).toHaveFocus();
});

test("a press on Save while a swipe takes the phrase away leaves that phrase saved", async () => {
  await mountApp("/phrases/pay-cash?list=saved", { saved: ["how-much", "pay-cash"] });
  await expectBeside("after", "How much is this?");
  const bookmark = save.element();
  swipeToNext();
  bookmark.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await expect.element(heading("How much is this?")).toBeVisible();
  await page.getByRole("link", { name: "Back to Saved" }).click();
  await expect.element(page.getByRole("link", { name: "Open: How much is this?" })).toBeVisible();
  await expect.element(page.getByRole("link", { name: "Open: I'll pay in cash." })).toBeVisible();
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
  await page.getByRole("checkbox").click();
  await page.getByRole("button", { name: /^Get the Pass/ }).click();
  await expect.poll(() => app.paddle.opened).toHaveLength(1);
  app.clock.hold();
  app.paddle.emit("checkout.completed");
  await expect.element(save).toHaveAttribute("aria-disabled", "true");
  save.element().dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  expect(await app.stored()).toEqual(["less-spicy"]);
});

test("while the access is unknown a saved Pass phrase shows its meaning only", async () => {
  await mountApp("/saved", {
    saved: ["how-much", "less-spicy"],
    signedInAs: learner,
    neverAnswers: true,
  });
  await expect.element(page.getByRole("button", { name: "Play: How much is this?" })).toBeVisible();
  const row = document.querySelector('[data-slot="unknown-row"]');
  expect(row?.textContent).toBe("A bit less spicy, please");
  expect(row?.querySelector("a, svg")).toBeNull();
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

test("Preview Audio is hidden when every saved phrase is locked", async () => {
  await mountApp("/saved", { saved: ["less-spicy"] });
  await expect.element(page.getByText("With the Thailand Pass")).toBeVisible();
  expect(page.getByText("AI voice").query()).toBeNull();
});

test("the long meanings of a full Saved fit a 360 px phone, readable and large enough to tap, in both themes", async () => {
  await mountApp("/saved", { saved: ["order-holy-basil", "aircon-technician", "pay-by-scan"] });
  await expect.element(page.getByText(notice)).toBeVisible();
  const main = page.getByRole("main").element();
  await settle(main);
  expectNoHorizontalOverflow(main);
  expectTargets(main);
  expectReadable(main);
  document.documentElement.classList.add("dark");
  await settle(main);
  expectReadable(main);
  expect(getComputedStyle(main).backgroundColor).toBe(rgb(designTokens.dark.color.background));
});

test("Save is 44 px, beside More, and the keyboard turns it on and off", async () => {
  await mountApp("/phrases/how-much");
  await expect.element(save).toBeVisible();
  const { width, height, right } = boxOf(save.element());
  expect([width, height]).toEqual([44, 44]);
  expect(boxOf(page.getByRole("button", { name: "More" }).element()).left).toBe(right);
  save.element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await userEvent.keyboard(" ");
  await expect.element(save).toHaveAttribute("aria-pressed", "false");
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
const notice =
  "Saved on this device only. Clearing your browser data removes them, and Safari can remove them after seven days without a visit. When you sign in, you can have them in your account too.";

function heading(name: string) {
  return page.getByRole("heading", { name, exact: true });
}

function savedRow(name: string) {
  return page.getByRole("link", { name, exact: true });
}

function rows(): readonly Element[] {
  return [...document.querySelectorAll("main li")];
}

interface FullDisk {
  isFull: boolean;
}

/** The same device, whose Memory Bank refuses every write while the disk is full. */
function refusing(own: DbConnection, disk: FullDisk): DbConnection {
  const open = async () => {
    const { db, politeParticles } = await own.open();
    const { memoryBank } = db;
    return {
      politeParticles,
      db: {
        ...db,
        memoryBank: {
          ...memoryBank,
          save: (id: string) => unlessFull(disk, () => memoryBank.save(id, day0)),
          restore: (phrases: readonly SavedPhrase[]) =>
            unlessFull(disk, () => memoryBank.restore(phrases)),
          remove: (ids: readonly string[]) => unlessFull(disk, () => memoryBank.remove(ids)),
        },
      },
    };
  };
  return { open, current: () => own.current(), learner: own.learner };
}

function unlessFull<Result>(disk: FullDisk, write: () => Promise<Result>): Promise<Result> {
  return disk.isFull ? Promise.reject(new Error("the disk is full")) : write();
}

/** The device's storage, with a Memory Bank that could not open. */
async function openWithoutSaves(own: DbConnection) {
  const { db, politeParticles } = await own.open();
  const memoryBank = { ...db.memoryBank, preload: async () => {}, phrases: () => undefined };
  return { politeParticles, db: { ...db, memoryBank } };
}

async function scrollPage(to: number): Promise<void> {
  const { promise: scrolled, resolve } = Promise.withResolvers<Event>();
  window.addEventListener("scroll", resolve, { once: true });
  window.scrollTo(0, to);
  await scrolled;
}

function withPass(server: FakeBillingServer): void {
  server.passUntil(daysAfter(30));
}
