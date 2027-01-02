import { createContentCatalog, libraryFrom } from "@streetthai/content";
import { beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { lastAccessKey } from "../src/billing/last-access.ts";
import { mountApp, useAppPage, type AppSetup } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";

import {
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  pressButton,
  settle,
} from "./screen-checks.ts";

import { topicCatalog, topicLibrary, topicOf } from "./topic-library.ts";
import { zoomText } from "./zoom-text.ts";
import { startFreeDays } from "./start-free-days.ts";
import { libraryIsThere } from "./library-there.ts";

await libraryIsThere();

const unknown: AppSetup = { signedInAs: learner, neverAnswers: true };

useAppPage("topics-test", [390, 844]);

describe("a Topic on a phone", () => {
  test("a note opens in its place, and closes again", async () => {
    await open("/topics/greetings");
    const note = button("Sounding polite");
    const text = page.getByText("Every line ends with a polite word.");
    await expect.element(note).toHaveAttribute("aria-expanded", "false");
    await note.click();
    await expect.element(note).toHaveAttribute("aria-expanded", "true");
    await expect.element(text).toBeVisible();
    await pressButton(note);
    await expect.element(note).toHaveAttribute("aria-expanded", "false");
  });

  test("a device that knew no Pass shows the locked Topic at once", async () => {
    const note = JSON.stringify({ learnerId: learner.learnerId, paidUntil: null, endedAt: null });
    await open("/topics/shopping", { ...unknown, local: new Map([[lastAccessKey, note]]) });
    await expect.element(link("See the Thailand Pass")).toBeVisible();
  });

  test("a device that knew a Pass shows a paid Topic as text until the access is known", async () => {
    const paidUntil = daysAfter(20).toISOString();
    const note = JSON.stringify({ learnerId: learner.learnerId, paidUntil, endedAt: null });
    await open("/topics/shopping", { ...unknown, local: new Map([[lastAccessKey, note]]) });
    await expect.element(page.getByText("Do you take cards?").first()).toBeVisible();
    expect(link("See the Thailand Pass").query()).toBeNull();
    expect(button("Play: Do you take cards?").query()).toBeNull();
  });

  test("buying the Pass from a locked one opens it, and its phrases play", async () => {
    const app = await open("/plans?topic=shopping", {
      signedInAs: learner,
      serve: (server) => server.free(),
    });
    const title = page.getByRole("heading", { level: 1, name: "Thailand Pass" });
    await expect.element(title).toHaveFocus();
    await expect.element(title).toHaveAccessibleDescription("The Topic shopping");
    await startFreeDays();
    await expect.poll(() => app.paddle.opened).toHaveLength(1);
    app.server.freeDaysUntil(daysAfter(7));
    app.paddle.emit("checkout.completed", "checkout.closed");
    await button("Open The Topic shopping").click();
    await expect.poll(app.address).toBe("/topics/shopping");
    await button("Play: Do you take cards?").last().click();
    await expect.poll(() => app.audio.started).toHaveLength(1);
  });

  test.each([
    ["/plans?topic=greetings", "/topics/greetings"],
    ["/plans?phrase=how-much&list=saved", "/phrases/how-much?list=saved"],
  ])("the address %s, which needs no Pass, leads to what is free", async (path, target) => {
    const app = await open(path);
    await expect.poll(app.address).toBe(target);
    expect(app.router.history.canGoBack()).toBe(false);
  });

  test("a reaction says when to say it, where others show what they may say", async () => {
    await open("/phrases/delicious");
    await expect.element(page.getByText("You like the food")).toBeVisible();
    expect(page.getByRole("button", { name: /They may say/ }).query()).toBeNull();
  });

  test("the old link of a retired phrase leads to the phrase that replaced it, inside its list", async () => {
    const retired = new Map([["to-go", "takeaway"]]);
    const content = createContentCatalog("internal", libraryFrom(topicLibrary), [], retired);
    const app = await open("/phrases/to-go?list=saved", { content });
    await expect.poll(app.address).toBe("/phrases/takeaway?list=saved");
  });

  test("the Pass page of a retired phrase shows the phrase that replaced it", async () => {
    const retired = new Map([["card-please", "pay-by-card"]]);
    const content = createContentCatalog("internal", libraryFrom(topicLibrary), [], retired);
    await open("/plans?phrase=card-please", { content });
    await expect.element(page.getByText("Do you take cards?")).toBeVisible();
  });

  test("an address without a Topic says so", async () => {
    await open("/topics/nowhere");
    await expect
      .element(page.getByRole("heading", { level: 1, name: "This page isn't here" }))
      .toBeVisible();
  });
});

describe.each([
  ["a free Topic", "/topics/long", {}],
  ["a locked Topic", "/topics/shopping", {}],
] as const)("%s", (_, path, setup) => {
  test.each([
    [360, 1],
    [360, 2],
    [1024, 1],
    [1280, 1],
    [1920, 1],
  ])("fits, reads and can be tapped at %i px and zoom %i", async (width, zoom) => {
    await page.viewport(width, width < 1000 ? 640 : 800);
    await zoomText(zoom);
    await open(path, { ...setup, content: longCatalog });
    const main = page.getByRole("main").element();
    await expect.element(main).toBeVisible();
    for (const theme of ["light", "dark"]) {
      document.documentElement.classList.toggle("dark", theme === "dark");
      await settle(main);
      expectReadable(main);
    }
    if (width < 1000) {
      expectNoHorizontalOverflow(main);
      expectTargets(main);
      return;
    }
    for (const scroller of main.querySelectorAll("[data-ride-scroller], .overflow-y-auto")) {
      expect(scroller.scrollWidth).toBeLessThanOrEqual(scroller.clientWidth);
    }
  });
});

describe("on a desktop", () => {
  beforeEach(async () => {
    await page.viewport(1280, 800);
  });

  test("Escape in the popup of the agreement closes only the popup, and the next one goes back", async () => {
    const app = await open("/plans?topic=shopping", {
      signedInAs: learner,
      serve: (server) => server.free(),
    });
    await button("Try free for 7 days").click();
    const consent = page.getByRole("checkbox");
    await consent.click();
    await userEvent.keyboard(" ");
    await expect.element(consent).not.toBeChecked();
    await userEvent.keyboard("{Escape}");
    await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
    expect(app.address()).toBe("/plans?topic=shopping");
    await userEvent.keyboard("{Escape}");
    await expect.poll(app.address).toBe("/topics/shopping");
  });

  test("while the access is unknown a paid Topic is text without a way on", async () => {
    await open("/topics/shopping", unknown);
    await expect.element(heading("The Topic shopping")).toBeVisible();
    expect(link("See the Thailand Pass").query()).toBeNull();
    expect(page.getByRole("link", { name: "Do you take cards?" }).query()).toBeNull();
    expect(page.getByText("Polite word").query()).toBeNull();
  });
});

const longCatalog = createContentCatalog(
  "internal",
  libraryFrom([
    ...topicLibrary,
    topicOf({
      id: "long",
      access: "free",
      title: "Appointments, technicians and everything about your apartment",
      scenes: { visit: ["order-holy-basil", "aircon-technician"], bill: ["pay-by-scan"] },
      note: {
        title: "What to say when a technician comes to your apartment",
        text: "Leave your shoes at the door.",
      },
    }),
  ]),
);

function open(path: string, setup: AppSetup = {}) {
  return mountApp(path, { content: topicCatalog, ...setup });
}

function heading(name: string) {
  return page.getByRole("heading", { name, exact: true });
}

function link(name: string) {
  return page.getByRole("link", { name, exact: true });
}

function button(name: string) {
  return page.getByRole("button", { name, exact: true });
}
