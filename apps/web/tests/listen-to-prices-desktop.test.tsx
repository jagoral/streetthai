import { beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountApp, useAppPage, type AppSetup } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { frozenPacks } from "./frozen-pack.ts";
import { boxOf, expectReadable, settle } from "./screen-checks.ts";
import { catalogOf, wordSetPacks } from "./word-set-library.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const content = catalogOf([
  ...wordSetPacks,
  ...frozenPacks.filter(({ id }) => id === "shopping" || id === "thin-slice"),
]);
const answersName = "Listen to answers. Opens after your first phrases";
const freeName = "Listen to prices. Free. Pick the price you hear";
const numbers = "/phrases/words/numbers";

useAppPage("listen-to-prices-desktop-test", [1280, 600]);

beforeEach(async () => {
  await resetZoom();
});

describe("in the list of Phrases", () => {
  test("Saved, Words and both listening exercises are one list above the Topics", async () => {
    await open("/phrases", { saved: ["change-for-thousand"] });
    await expect.element(link("Saved, 1 phrase")).toBeVisible();
    const names = [...(inList().element().closest("ul")?.querySelectorAll("a") ?? [])].map((one) =>
      one.getAttribute("aria-label"),
    );
    expect(names).toEqual(["Saved, 1 phrase", "Words. 4 sets, 1 free", freeName, answersName]);
  });

  test("with a Pass the row does not speak of what is free", async () => {
    await open("/phrases", {
      signedInAs: learner,
      serve: (server) => server.passUntil(daysAfter(30)),
    });
    await expect.element(link("Listen to prices. Pick the price you hear").first()).toBeVisible();
  });

  test("a build without prices does not show it", async () => {
    await open("/phrases", { content: catalogOf(wordSetPacks) });
    await expect.element(link("Words. 4 sets, 1 free")).toBeVisible();
    await expect.element(link(freeName)).not.toBeInTheDocument();
  });

  test("Up and Down pass it by", async () => {
    const app = await open("/topics/greetings");
    await link(/^Greetings and small talk, .*open$/).click();
    await userEvent.keyboard("{ArrowUp}");
    expect(app.address()).toBe("/topics/greetings");
  });

  test("it stands beside the offer of the Thailand Pass too", async () => {
    await open("/plans?topic=shopping");
    await expect.element(inList()).toBeVisible();
  });
});

test("the first sentence after the bare numbers says so beside Play, and nothing moves for it", async () => {
  await open("/prices");
  const line = page.getByText("Now the number is in a sentence.");
  const tile = page.getByRole("button", { name: /^\d+ baht/ }).first();
  const topOfTile = () => Math.round(boxOf(tile.element()).top);
  await expect.element(page.getByText(/^1 of /)).toBeVisible();
  await expect.element(line).not.toBeInTheDocument();
  await userEvent.keyboard("1{Enter}");
  await expect.element(page.getByText(/^2 of /)).toBeVisible();
  await expect.element(line).toBeVisible();
  const top = topOfTile();
  await userEvent.keyboard("1");
  await expect.element(line).not.toBeInTheDocument();
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText(/^3 of /)).toBeVisible();
  await expect.element(line).not.toBeInTheDocument();
  expect(topOfTile()).toBe(top);
});

describe.each(["Escape", "the cross"])("%s", (way) => {
  test("leads back to Phrases, to the row in the list", async () => {
    const app = await open("/phrases");
    await inList().click();
    await leave(way);
    await expect.poll(app.address).toBe("/phrases");
    await expect.element(inList()).toHaveFocus();
  });

  test.each(["/topics/shopping", numbers, `${numbers}?from=topic`])(
    "leads back to %s, to the same place and the same link",
    async (address) => {
      const app = await open(address);
      await expect.element(onStage()).toBeInTheDocument();
      await scrollTo(stage(), address.startsWith("/topics") ? 64 : stage().scrollHeight);
      const place = stage().scrollTop;
      expect(place).toBeGreaterThan(20);
      await onStage().click();
      await leave(way);
      await expect.poll(app.address).toBe(address);
      await expect.element(onStage()).toHaveFocus();
      expect(Math.abs(stage().scrollTop - place)).toBeLessThan(2);
    },
  );
});

test("the cross leaves the list where it was, also when the open Topic is far down", async () => {
  await page.viewport(1280, 300);
  await open("/topics/shopping");
  await expect.element(inList()).toBeInTheDocument();
  const list = inList().element().closest(".overflow-y-auto");
  if (list === null) throw new Error("the list does not scroll");
  expect(list.scrollTop).toBeGreaterThan(0);
  await scrollTo(list, 0);
  await inList().click();
  await leave("the cross");
  await expect.element(inList()).toHaveFocus();
  expect(inList().element().closest(".overflow-y-auto")?.scrollTop).toBe(0);
});

test("a click for a new tab does not call the focus back later", async () => {
  const app = await open(numbers);
  await expect.element(onStage()).toBeInTheDocument();
  window.addEventListener("click", (event) => event.preventDefault(), { once: true });
  await onStage().click({ modifiers: ["Meta"] });
  expect(app.address()).toBe(numbers);
  await app.router.navigate({ to: "/phrases/words/$id", params: { id: "fruits" } });
  await expect.element(page.getByRole("heading", { name: "Fruit" })).toBeVisible();
  await app.router.navigate({ to: "/phrases/words/$id", params: { id: "numbers" } });
  await expect.element(onStage()).toBeInTheDocument();
  await expect.element(onStage()).not.toHaveFocus();
});

test("the phrase of the set leads back to the same place", async () => {
  await open(numbers);
  await expect.element(onStage()).toBeInTheDocument();
  await scrollTo(stage(), 60);
  const phrase = page.getByRole("link", { name: /in a phrase/ }).element();
  if (phrase instanceof HTMLElement) phrase.click();
  await page.getByRole("link", { name: "Back to Numbers" }).click();
  await expect.element(page.getByRole("link", { name: /in a phrase/ })).toHaveFocus();
  expect(stage().scrollTop).toBe(60);
});

test("from a set that was opened in a Topic, the second way back leads to that Topic", async () => {
  const app = await open("/topics/greetings");
  await link("Numbers, 14 words").click();
  await onStage().click();
  await leave("Escape");
  await expect.element(onStage()).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(app.address).toBe("/topics/greetings");
  await expect.element(link("Numbers, 14 words")).toHaveFocus();
});

test("in the Topic it is one line without a picture between the story and the first Scene", async () => {
  await open("/topics/shopping");
  await expect.element(onStage()).toBeVisible();
  const line = onStage().element();
  const scene = stage().querySelector("h3");
  if (scene === null) throw new Error("the Topic has no Scene");
  expect(line.querySelector("img, [data-slot=topic-picture]")).toBeNull();
  expect(boxOf(line).height).toBe(44);
  expect(boxOf(line).bottom).toBeLessThan(boxOf(scene).top);
  expect(line.compareDocumentPosition(scene)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});

test("no other Topic and no other set leads to the exercise from the stage", async () => {
  const app = await open("/topics/greetings");
  await expect.element(inList()).toBeVisible();
  expect(link(freeName).elements()).toHaveLength(1);
  await app.router.navigate({ to: "/phrases/words/$id", params: { id: "fruits" } });
  await expect.element(page.getByRole("heading", { name: "Fruit" })).toBeVisible();
  await expect.element(link(freeName)).not.toBeInTheDocument();
});

test("after Play all the row at the end of the words is in sight, over the buttons", async () => {
  const { audio } = await open(numbers);
  await page.getByRole("button", { name: "Play all words" }).click();
  while (audio.started.length < 14) {
    const heard = audio.started.length;
    audio.finish();
    await expect.poll(() => audio.started.length).toBeGreaterThan(heard);
  }
  audio.finish();
  const foot = document.querySelector('[data-slot="screen-footer"]');
  if (foot === null) throw new Error("the stage has no buttons");
  await expect.poll(() => boxOf(onStage().element()).bottom).toBeLessThanOrEqual(boxOf(foot).top);
});

test.each([
  ["/phrases", 1280, 1],
  ["/topics/shopping", 1024, 1.5],
  [numbers, 1024, 1.5],
] as const)(
  "%s at %i px and zoom %d can be read and clicked in both themes",
  async (path, width, zoom) => {
    await page.viewport(width, 800);
    await zoomText(zoom);
    await open(path);
    const main = page.getByRole("main").element();
    await expect.element(link(freeName).first()).toBeInTheDocument();
    await settle(main);
    for (const one of link(freeName).elements())
      expect(boxOf(one).height).toBeGreaterThanOrEqual(44);
    expectReadable(main);
    document.documentElement.classList.add("dark");
    expectReadable(main);
  },
);

async function open(path: string, setup: AppSetup = {}) {
  return mountApp(path, { content, ...setup });
}

function link(name: string | RegExp) {
  return page.getByRole("link", { name, exact: true });
}

/** The row in the list left of the stage, which comes first. */
function inList() {
  return link(freeName).first();
}

/** The link on the stage. */
function onStage() {
  return link(freeName).last();
}

function stage(): Element {
  let parent = onStage().element().parentElement;
  while (parent !== null && getComputedStyle(parent).overflowY !== "auto") {
    parent = parent.parentElement;
  }
  if (parent === null) throw new Error("the stage does not scroll");
  return parent;
}

async function leave(way: string): Promise<void> {
  await expect
    .element(page.getByRole("heading", { name: "Which price did you hear?" }))
    .toBeVisible();
  if (way === "Escape") await userEvent.keyboard("{Escape}");
  else await page.getByRole("link", { name: "Close" }).click();
}

/** Scrolls and waits until the app has heard it. */
async function scrollTo(element: Element, top: number): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<Event>();
  element.addEventListener("scroll", resolve, { once: true });
  element.scrollTop = top;
  await promise;
}
