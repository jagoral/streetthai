import { beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { missedKey } from "../src/features/answer-drill/missed-store.ts";
import { mountApp, useAppPage, type AppSetup } from "./app-harness.tsx";
import { askedIds, choice, choiceNames, heardMeaning, play } from "./answer-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { frozenPacks } from "./frozen-pack.ts";
import {
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  settle,
  type PageSize,
} from "./screen-checks.ts";
import { catalogOf } from "./word-set-library.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const freeName = "Listen to answers. Free. Pick what it means";
const laterName = "Listen to answers. Opens after six phrases";
/** As many phrases as open the exercise. The last two are never asked. */
const enoughIds = [...askedIds, "bottle-of-water", "how-much"];
const phone: PageSize = [390, 640];
const desktop: PageSize = [1280, 700];
const withPass: AppSetup = {
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};

useAppPage("listen-to-answers-test", phone);

beforeEach(async () => {
  await resetZoom();
});

describe.each<[string, PageSize]>([
  ["a phone", phone],
  ["a desktop", desktop],
])("on %s", (_name, size) => {
  beforeEach(async () => {
    await page.viewport(...size);
  });

  test("the way on Learn opens the exercise, and the cross leads back to it", async () => {
    const app = await mountApp("/", { ...withPass, local: deviceThatMet(...enoughIds) });
    const way = page.getByRole("link", { name: "Listen to answers. Pick what it means" });
    await way.click();
    await expect.element(play()).toBeVisible();
    expect(app.address()).toBe("/answers");
    await page.getByRole("link", { name: "Close" }).click();
    await expect.poll(app.address).toBe("/");
    await expect.element(way).toHaveFocus();
  });

  test("until six phrases are met the way says when the exercise opens, and phrases that were only opened do not count", async () => {
    const opened = [...enoughIds];
    const places = { opened, recent: opened, unheard: opened.slice(5) };
    const local = new Map([["streetthai.places.v2", JSON.stringify(places)]]);
    await mountApp("/", { local });
    const later = page.getByRole("link", { name: `${laterName}. Five done` });
    await expect.element(later).toBeVisible();
    await expect.element(later.getByText("after six phrases")).toBeVisible();
  });

  test("a build without answers does not show it", async () => {
    await mountApp("/", { content: silent });
    await expect.element(page.getByRole("link", { name: /^Listen to prices/ })).toBeVisible();
    await expect
      .element(page.getByRole("link", { name: /^Listen to answers/ }))
      .not.toBeInTheDocument();
  });

  test("a Learner who met nothing yet is led to their next phrase", async () => {
    await mountApp("/answers");
    await expect.element(page.getByRole("link", { name: "Go to your next phrase" })).toBeVisible();
    await expect.element(play()).not.toBeInTheDocument();
  });

  test("it waits for the access when the Learner met a phrase of the Pass", async () => {
    await mountApp("/answers", {
      signedInAs: learner,
      neverAnswers: true,
      local: deviceThatMet("where-atm"),
    });
    await expect
      .element(page.getByRole("heading", { level: 1, name: "Listen to answers" }))
      .toBeInTheDocument();
    await expect.element(play()).not.toBeInTheDocument();
  });

  test("a missed answer is kept on the device", async () => {
    const local = deviceThatMet(...enoughIds);
    const { audio } = await mountApp("/answers", { local });
    await play().click();
    const meaning = heardMeaning(audio);
    audio.finish();
    await expect.poll(() => document.querySelectorAll('[data-result="live"]').length).toBe(3);
    await choice(choiceNames().find((name) => name !== meaning) ?? "").click();
    await expect.poll(() => local.get(missedKey)).toContain(meaning);
  });
});

test.each([
  [320, 568, 1],
  [390, 844, 1],
  [360, 640, 2],
  [844, 390, 1],
  [1024, 600, 1],
  [1440, 900, 1],
])(
  "at %i x %i and zoom %i the page of a new Learner fits in both themes",
  async (width, height, zoom) => {
    await page.viewport(width, height);
    await zoomText(zoom);
    await mountApp("/answers");
    await expect.element(page.getByRole("link", { name: "Go to your next phrase" })).toBeVisible();
    const main = page.getByRole("main").element();
    await settle(main);
    expectNoHorizontalOverflow(main);
    expectTargets(main);
    expectReadable(main);
    document.documentElement.classList.add("dark");
    expectReadable(main);
  },
);

test("Enter on a desktop leads a new Learner to their next phrase", async () => {
  await page.viewport(...desktop);
  const app = await mountApp("/answers");
  await expect.element(page.getByRole("link", { name: "Go to your next phrase" })).toBeVisible();
  await userEvent.keyboard("{Enter}");
  await expect.poll(app.address).toBe("/");
});

test("Escape on a desktop leads back to Learn", async () => {
  await page.viewport(...desktop);
  const app = await mountApp("/", { local: deviceThatMet(...enoughIds) });
  await row().click();
  await expect.element(play()).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.poll(app.address).toBe("/");
  await expect.element(row()).toHaveFocus();
});

test.each([
  [360, 1],
  [320, 2],
])("at %s px and zoom %s Learn is not cut, and can be read in both themes", async (width, zoom) => {
  await page.viewport(width, 640);
  await zoomText(zoom);
  await mountApp("/");
  await expect.element(page.getByRole("link", { name: laterName })).toBeInTheDocument();
  const main = page.getByRole("main").element();
  await settle(main);
  expectNoHorizontalOverflow(main);
  expectTargets(main);
  expectReadable(main);
  document.documentElement.classList.add("dark");
  expectReadable(main);
});

const silent = catalogOf(
  frozenPacks.map((pack) => ({
    ...pack,
    phrases: pack.phrases.map((phrase) => ({ ...phrase, replyVariants: [] })),
  })),
);

function row() {
  return page.getByRole("link", { name: freeName, exact: true });
}

/** A device on which these phrases were met. */
function deviceThatMet(...opened: string[]): Map<string, string> {
  return new Map([["streetthai.places.v2", JSON.stringify({ opened, recent: opened })]]);
}
