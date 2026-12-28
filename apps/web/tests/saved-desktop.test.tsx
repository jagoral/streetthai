import { expect, onTestFinished, test } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";
import { watchPointerFocus } from "../src/lib/pointer-focus.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { buildUpCatalog } from "./build-up-library.ts";
import { boxOf, expectNoOverlap, expectReadable, settle } from "./screen-checks.ts";
import { startFreeDays } from "./start-free-days.ts";

useAppPage("saved-desktop-test", [1280, 800]);

test("Save is as wide on as off, right of Show to a local, and its message stands under it", async () => {
  const app = await mountApp("/phrases/how-much");
  app.clock.hold();
  await expect.element(save).toHaveTextContent("Save");
  const off = boxOf(save.element());
  const local = boxOf(page.getByRole("button", { name: "Show to a local" }).element());
  expect([off.width, off.height, off.left - local.right]).toEqual([102, 44, 8]);
  const title = boxOf(heading("How much is this?").element());
  await save.click();
  await expect.element(save).toHaveTextContent("Saved");
  await expect.element(status).toHaveTextContent("Saved on this device");
  expect(boxOf(save.element())).toEqual(off);
  expect(boxOf(heading("How much is this?").element())).toEqual(title);
  const message = boxOf(status.element());
  expect(Math.abs(message.left - off.left - frameInset)).toBeLessThanOrEqual(textWidthGive);
  expect(message.top - off.bottom).toBeCloseTo(0, 0);
});

test("the ring around the way back stays clear of the title", async () => {
  await mountApp("/saved");
  const back = page.getByRole("link", { name: "Back to Phrases" });
  await expect.element(back).toBeVisible();
  const link = back.element();
  if (link instanceof HTMLElement) link.focus({ focusVisible: true });
  const { outlineOffset, outlineWidth } = getComputedStyle(link);
  const ring = Number.parseFloat(outlineOffset) + Number.parseFloat(outlineWidth);
  const title = boxOf(heading("Saved").element());
  expect(title.left - boxOf(link).right - ring).toBeGreaterThanOrEqual(4);
});

test.each([1024, 1280, 1440, 1920])(
  "at %i px the longest message is whole, covers nothing and moves nothing, also beside a reply",
  async (width) => {
    await page.viewport(width, 800);
    const app = await mountApp("/phrases/how-much/replies", { savedPlace: "inAccount" });
    app.clock.hold();
    await expect.element(heading("One hundred baht")).toBeVisible();
    const title = boxOf(heading("One hundred baht").element());
    await userEvent.keyboard("1");
    await save.click();
    await expect.element(status).toHaveTextContent("Saved. It goes to your account too.");
    await expect.poll(app.stored).toEqual(["how-much"]);
    expect(boxOf(save.element()).width).toBe(width < 1200 ? 44 : 102);
    await userEvent.keyboard("1");
    await expect.element(heading("One hundred baht")).toBeVisible();
    expect(boxOf(heading("One hundred baht").element())).toEqual(title);
    const label = page.getByText("They may say", { exact: true }).first().element().parentElement;
    expectNoOverlap([status.element(), ...(label?.children ?? [])]);
    expect(boxOf(status.element()).right).toBeLessThanOrEqual(width);
  },
);

test.each([1280, 1440, 1920])("at %i px the message stands under Save", async (width) => {
  await page.viewport(width, 800);
  const app = await mountApp("/phrases/how-much");
  app.clock.hold();
  await save.click();
  await expect.element(status).toHaveTextContent("Saved on this device");
  const inset = boxOf(status.element()).left - boxOf(save.element()).left;
  expect(Math.abs(inset - frameInset)).toBeLessThanOrEqual(textWidthGive);
});

test.each(["/phrases/how-much", "/phrases/build/can#4"])(
  "on a reply of %s nothing removes the saved phrase, and the focus on Save goes on",
  async (path) => {
    const id = path.includes("build") ? "pay-by-scan" : "how-much";
    const app = await mountApp(path, { content: buildUpCatalog, saved: [id] });
    await expect.element(save).toHaveAttribute("aria-pressed", "true");
    const local = page.getByRole("button", { name: "Show to a local" });
    const [place, before] = [boxOf(save.element()), boxOf(local.element())];
    save.element().focus();
    await userEvent.keyboard("1");
    await expect.element(page.getByText("They may say").first()).toBeVisible();
    await expect.element(save).not.toBeInTheDocument();
    expect(document.activeElement).not.toBe(document.body);
    const address = app.address();
    await userEvent.keyboard(" ");
    expect(app.address()).toBe(address);
    await expect.element(page.getByRole("button", { name: /^You say: .+ Saved\.$/ })).toBeVisible();
    expect(boxOf(local.element())).toEqual(before);
    await userEvent.keyboard("1");
    await expect.element(save).toHaveAttribute("aria-pressed", "true");
    expect(boxOf(save.element())).toEqual(place);
    await userEvent.keyboard(" ");
    expect(app.address()).toBe(address);
    expect(await app.stored()).toEqual([id]);
  },
);

test.each([720, 800])(
  "in a Build-up %i px high the message leaves the sentence at the end in its place",
  async (height) => {
    await page.viewport(1280, height);
    const app = await mountApp("/phrases/build/can#4", {
      content: buildUpCatalog,
      saved: ["pay-by-scan"],
    });
    app.clock.hold();
    const ends = page.getByText(/^After a verb, /);
    await expect.element(ends).toBeVisible();
    await expect.element(save).toHaveAttribute("aria-pressed", "true");
    const place = boxOf(ends.element());
    await save.click();
    const message = page.getByText("Removed from Saved", { exact: true });
    await expect.element(message).toBeVisible();
    expect(boxOf(ends.element())).toEqual(place);
  },
);

test("in a Build-up the message stands right under Save, which keeps the focus in a lower window", async () => {
  await page.viewport(1280, 800);
  const app = await mountApp("/phrases/build/can#4", {
    content: buildUpCatalog,
    saved: ["pay-by-scan"],
  });
  app.clock.hold();
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  save.element().focus();
  await userEvent.keyboard("{Enter}");
  const message = page.getByText("Removed from Saved", { exact: true });
  await expect.element(message).toBeVisible();
  expect(boxOf(message.element()).top - boxOf(save.element()).bottom).toBeLessThan(4);
  await page.viewport(1280, 720);
  await expect.element(save).toHaveFocus();
});

test("beside a reply a phrase that is not saved shows no mark", async () => {
  await mountApp("/phrases/how-much");
  await expect.element(save).toHaveAttribute("aria-pressed", "false");
  await userEvent.keyboard("1");
  const own = page.getByRole("button", { name: /^You say: / });
  await expect.element(own).toBeVisible();
  expect(own.element().ariaLabel).not.toContain("Saved");
  expect(own.element().querySelector('[data-slot="bookmark"]')).toBeNull();
});

test("a mouse click on Save leaves the focus on the row, so Space still plays", async () => {
  const { audio } = await mountApp("/phrases/how-much");
  await row("I'll pay in cash").click();
  await expect.element(row("I'll pay in cash, open")).toHaveFocus();
  await expect.poll(() => audio.started).toHaveLength(1);
  await save.click();
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await expect.element(row("I'll pay in cash, open")).toHaveFocus();
  await userEvent.keyboard(" ");
  await expect
    .element(page.getByRole("button", { name: "Play: I'll pay in cash." }))
    .toHaveAttribute("aria-pressed", "false");
});

test("the rows over the Topics are Tab stops of their own, outside Up and Down", async () => {
  await mountApp("/topics/first-days", { saved: ["how-much"] });
  await expect
    .poll(stops)
    .toEqual([
      "Saved, 1 phrase",
      "Listen to prices. Free. Pick the price you hear",
      "Listen to answers. Opens after six phrases",
      "First days, 15 phrases, open",
    ]);
  await userEvent.keyboard("{ArrowUp}");
  await expect.element(row("First days, 15 phrases, open")).toBeVisible();
});

test("in forced colours the open row has a line, and a thicker one while it has the focus", async () => {
  onTestFinished(() => emulateForcedColours("none"));
  await emulateForcedColours("active");
  await mountApp("/topics/first-days");
  await expect.element(row("First days, 15 phrases, open")).toBeVisible();
  const { activeElement } = document;
  if (activeElement instanceof HTMLElement) activeElement.blur();
  expect(openRowLine()).toBe("1px");
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => openRow() === document.activeElement).toBe(true);
  expect(openRowLine()).toBe("2px");
});

test("Saved opens the last saved phrase, goes through locked rows, and Escape returns to its row", async () => {
  onTestFinished(watchPointerFocus(document));
  const app = await mountApp("/phrases", { saved: ["how-much", "less-spicy", "pay-cash"] });
  await row("Saved, 3 phrases").click();
  await expect.element(heading("Saved")).toBeVisible();
  await expect.element(row("I'll pay in cash, open")).toHaveFocus();
  expect(app.address()).toBe("/phrases/pay-cash?list=saved");
  expect(labels()).toEqual([
    "I'll pay in cash, open",
    "A bit less spicy, please, With the Thailand Pass, locked",
    "How much is this?",
  ]);

  await userEvent.keyboard("{ArrowDown}");
  await expect.element(page.getByRole("heading", { name: "Thailand Pass" })).toBeVisible();
  expect(app.address()).toBe("/plans?phrase=less-spicy&list=saved");
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(heading("How much is this?")).toBeVisible();

  await userEvent.keyboard("{Escape}");
  await expect.element(heading("Phrases")).toBeVisible();
  expect(app.address()).toBe("/phrases");
  await expect.element(row("Saved, 3 phrases")).toHaveFocus();
});

test("Enter on the open row goes on through Saved, also past a locked phrase, and stays on the last one", async () => {
  const { audio } = await mountApp("/phrases/not-spicy?list=saved", {
    saved: ["how-much", "less-spicy", "not-spicy"],
  });
  await expect.poll(() => labels().filter((label) => label?.endsWith(", open"))).toHaveLength(1);
  const count = labels().length;
  expect(labels()[1]).toContain("locked");
  const openAt = () => labels().findIndex((label) => label?.endsWith(", open"));
  document.querySelector<HTMLElement>("main a.stage-list-row[data-open]")?.focus();
  expect(openAt()).toBe(0);
  for (let next = 1; next < count; next += 1) {
    await userEvent.keyboard("{Enter}");
    await expect.poll(openAt).toBe(next);
    await expect.poll(() => document.activeElement?.ariaLabel).toBe(labels()[next]);
  }
  await userEvent.keyboard("{Enter}");
  expect(openAt()).toBe(count - 1);
  expect(audio.started).toEqual([]);
});

test("an open phrase that is not saved marks no row: the first takes the focus, and Down opens it", async () => {
  const { router } = await mountApp("/phrases", { saved: ["how-much", "pay-cash"] });
  await row("Saved, 2 phrases").click();
  await router.navigate({ href: "/phrases/takeaway?list=saved" });
  await expect.element(row("I'll pay in cash")).toHaveFocus();
  expect(document.querySelector("main [aria-current]")).toBeNull();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(row("I'll pay in cash, open")).toHaveFocus();
});

test("a removed phrase stays on the stage, and Up and Down stay those of its old place", async () => {
  const app = await mountApp("/phrases/pay-cash?list=saved", {
    saved: ["how-much", "pay-cash", "delicious"],
  });
  await expect.element(row("I'll pay in cash, open")).toBeVisible();
  await save.click();
  await expect.element(row("I'll pay in cash, open")).not.toBeInTheDocument();
  await expect.element(heading("I'll pay in cash")).toBeVisible();
  await expect.poll(app.stored).toEqual(["delicious", "how-much"]);
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(row("How much is this?, open")).toBeVisible();
});

test("the address of a locked phrase opens the offer beside Saved", async () => {
  const app = await mountApp("/phrases/less-spicy?list=saved", { saved: ["less-spicy"] });
  await expect.element(heading("Saved")).toBeVisible();
  await expect.element(save).toBeVisible();
  expect(app.address()).toBe("/plans?phrase=less-spicy&list=saved");
});

test("when the open row leaves Saved, its focus goes to the first row, so the keys still work", async () => {
  await mountApp("/phrases", { saved: ["how-much", "pay-cash"] });
  await row("Saved, 2 phrases").click();
  await expect.element(row("I'll pay in cash, open")).toHaveFocus();
  await save.click();
  await expect.element(row("How much is this?")).toHaveFocus();
});

test("removing the last one says so, takes the notice away, and the arrow leads back to Phrases", async () => {
  await mountApp("/phrases/how-much?list=saved", { saved: ["how-much"] });
  await expect.element(page.getByText(notice)).toBeVisible();
  await save.click();
  await expect
    .element(page.getByText("Nothing saved yet. Press Save above a phrase to keep it here."))
    .toBeVisible();
  expect(page.getByText(notice).query()).toBeNull();
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.element(row("First days, 15 phrases, open")).toHaveFocus();
});

test("an empty Saved shows no phrase, only how to save one, and Escape leads back to Phrases", async () => {
  const app = await mountApp("/saved");
  await expect.element(page.getByText("Nothing saved yet.")).toBeVisible();
  await expect.element(page.getByText("Press Save above a phrase to keep it here.")).toBeVisible();
  expect(app.address()).toBe("/saved");
  expect(save.query()).toBeNull();
  await userEvent.keyboard("{Escape}");
  await expect.element(heading("Phrases")).toBeVisible();
});

test("Escape brings the Saved row into sight, and a click on the arrow leaves the list where it is", async () => {
  onTestFinished(watchPointerFocus(document));
  await page.viewport(1280, 400);
  await mountApp("/topics/muay-thai", { saved: ["how-much"] });
  const savedRow = row("Saved, 1 phrase");
  const list = () => savedRow.element().closest(".overflow-y-auto");
  await expect.element(savedRow).toBeInTheDocument();
  await scrollList(savedRow.element(), 120);
  const click = new MouseEvent("click", { bubbles: true, cancelable: true });
  savedRow.element().dispatchEvent(click);
  await expect.element(heading("Saved")).toBeVisible();
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.element(savedRow).toHaveFocus();
  expect(list()?.scrollTop).toBeGreaterThan(100);

  await userEvent.keyboard("{Enter}");
  await expect.element(row("How much is this?, open")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(savedRow).toHaveFocus();
  await expect.element(savedRow).toBeInViewport({ ratio: 1 });
});

test.each([
  ["Saved", "/phrases/learning-thai?list=saved", "Can I pay by scanning a QR code?"],
  ["First days", "/phrases/not-spicy", "Please pull over right here"],
])("in %s the open row stays in sight while Down walks a long list", async (list, path, last) => {
  await page.viewport(1280, 500);
  const { router } = await mountApp(path, { saved: ["pay-by-scan", ...free] });
  await expect.element(heading(list)).toBeVisible();
  await expect.poll(openRow).not.toBeNull();
  const count = document.querySelectorAll("main [aria-keyshortcuts='ArrowUp ArrowDown']").length;
  expect(count).toBeGreaterThan(14);
  for (let steps = 1; steps < 15; steps += 1) {
    const { promise: rendered, resolve } = Promise.withResolvers<unknown>();
    const stop = router.subscribe("onRendered", resolve);
    await userEvent.keyboard("{ArrowDown}");
    await rendered;
    stop();
  }
  await expect.element(row(`${last}, open`)).toBeInViewport({ ratio: 1 });
});

test("a row removed deep in a long Saved leaves the focus at its place, and comes back whole", async () => {
  await page.viewport(1280, 500);
  await mountApp("/phrases/pay-by-scan?list=saved", { saved: ["pay-by-scan", ...free] });
  await expect.element(row("Can I pay by scanning a QR code?, open")).toBeInViewport({ ratio: 1 });
  row("Can I pay by scanning a QR code?, open").element().focus();
  await save.click();
  await expect.element(row("I'll pay in cash")).toHaveFocus();
  await expect.element(row("I'll pay in cash")).toBeInViewport({ ratio: 1 });
  await save.click();
  await expect.element(row("Can I pay by scanning a QR code?, open")).toBeInViewport({ ratio: 1 });
});

test("removing the only row that has the focus moves it to the arrow back", async () => {
  await mountApp("/phrases", { saved: ["how-much"] });
  await row("Saved, 1 phrase").click();
  await expect.element(row("How much is this?, open")).toHaveFocus();
  await save.click();
  await expect.element(page.getByRole("link", { name: "Back to Phrases" })).toHaveFocus();
});

test("leaving an emptied Saved with Escape puts the focus on the open Topic", async () => {
  await mountApp("/phrases/how-much?list=saved", { saved: ["how-much"] });
  await expect.element(row("How much is this?, open")).toBeVisible();
  save.element().focus();
  await userEvent.keyboard(" ");
  await expect.element(page.getByText(/^Nothing saved yet/)).toBeVisible();
  await expect.element(save).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(heading("Phrases")).toBeVisible();
  await expect.element(row("First days, 15 phrases, open")).toHaveFocus();
});

test("the address of Saved opens the last saved phrase beside it", async () => {
  const app = await mountApp("/saved", { saved: ["how-much", "pay-cash"] });
  await expect.element(row("I'll pay in cash, open")).toBeVisible();
  expect(app.address()).toBe("/phrases/pay-cash?list=saved");
});

test("without a Pass Saved opens the last saved phrase that is open, in the same order, and a locked row leads to the offer", async () => {
  const app = await mountApp("/saved", { saved: ["how-much", "pay-cash", "less-spicy"] });
  await expect.element(row("I'll pay in cash, open")).toHaveFocus();
  expect(app.address()).toBe("/phrases/pay-cash?list=saved");
  expect(labels()).toEqual([
    "A bit less spicy, please, With the Thailand Pass, locked",
    "I'll pay in cash, open",
    "How much is this?",
  ]);
  await row("A bit less spicy, please, With the Thailand Pass, locked").click();
  await expect.poll(app.address).toBe("/plans?phrase=less-spicy&list=saved");
});

test("when every saved phrase is locked, Saved opens the offer for the last one", async () => {
  const app = await mountApp("/saved", { saved: ["less-spicy"] });
  await expect.element(page.getByRole("heading", { name: "Thailand Pass" })).toBeVisible();
  expect(app.address()).toBe("/plans?phrase=less-spicy&list=saved");
});

test("with a Pass Saved opens the last saved phrase, also one that only the Pass opens", async () => {
  const app = await mountApp("/saved", {
    saved: ["how-much", "less-spicy"],
    signedInAs: learner,
    serve: (server) => server.passUntil(daysAfter(30)),
  });
  await expect.element(row("A bit less spicy, please, open")).toBeVisible();
  expect(app.address()).toBe("/phrases/less-spicy?list=saved");
});

test("while the access is unknown Saved shows its rows and opens nothing that may be locked", async () => {
  const app = await mountApp("/saved", {
    saved: ["how-much", "less-spicy"],
    signedInAs: learner,
    neverAnswers: true,
  });
  await expect.element(row("A bit less spicy, please")).toBeVisible();
  expect(app.address()).toBe("/saved");
});

test("Save and Escape rest while a payment runs", async () => {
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
  await userEvent.keyboard("{Escape}");
  save.element().dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  expect(app.address()).toBe("/plans?phrase=less-spicy&list=saved");
  expect(await app.stored()).toEqual(["less-spicy"]);
});

test("Saved is readable in both themes", async () => {
  await mountApp("/phrases/how-much?list=saved", { saved: ["less-spicy", "how-much"] });
  await expect.element(page.getByText(notice)).toBeVisible();
  const list = page.getByText(notice).element().parentElement?.parentElement;
  if (!(list instanceof Element)) throw new Error("no list");
  await settle(list);
  expectReadable(list);
  document.documentElement.classList.add("dark");
  await settle(list);
  expectReadable(list);
});

const free = [
  "pay-cash",
  "stop-here",
  "how-much",
  "takeaway",
  "bottle-of-water",
  "less-sweet",
  "check-bill",
  "delicious",
  "speak-slowly",
  "dont-understand",
  "where-toilet",
  "not-spicy",
  "no-chili",
  "learning-thai",
];
const save = page.getByRole("button", { name: "Save phrase", exact: true });
const status = page.getByRole("main").getByRole("status");
const notice =
  "Saved on this device only. Clearing your browser data removes them, and Safari can remove them after seven days without a visit. When you sign in, you can have them in your account too.";

function heading(name: string) {
  return page.getByRole("heading", { name, exact: true });
}

function row(name: string) {
  return page.getByRole("link", { name, exact: true });
}

function labels(): readonly (string | null)[] {
  return [...document.querySelectorAll("main a.stage-list-row")].map(({ ariaLabel }) => ariaLabel);
}

/** The names of the links in the list where Tab stops. */
function stops(): readonly (string | null)[] {
  return [...(document.querySelector("main .overflow-y-auto")?.querySelectorAll("a") ?? [])]
    .filter(({ tabIndex }) => tabIndex === 0)
    .map(({ ariaLabel }) => ariaLabel);
}

async function emulateForcedColours(value: "active" | "none"): Promise<void> {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [
      { name: "prefers-reduced-motion", value: "reduce" },
      { name: "forced-colors", value },
    ],
  });
}

function openRowLine(): string {
  return getComputedStyle(openRow() ?? document.body).outlineWidth;
}

function openRow(): Element | null {
  return document.querySelector("main [data-open]");
}

/** Scrolls the list around `inside`, and waits until the app has heard of it. */
async function scrollList(inside: Element, to: number): Promise<void> {
  const list = inside.closest(".overflow-y-auto");
  const { promise, resolve } = Promise.withResolvers<Event>();
  list?.addEventListener("scroll", resolve, { once: true });
  list?.scrollTo(0, to);
  await promise;
}

/** How far, in px, the message stands in from the left edge of Save in the frame. */
const frameInset = 14;
/** The words beside Save are up to this many px wider or narrower on another system. */
const textWidthGive = 1.5;
