import { beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { missedKey } from "../src/features/answer-drill/missed-store.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { askedIds, choice, choiceNames, heardMeaning, play } from "./answer-harness.tsx";
import { learner } from "./billing-harness.ts";

import {
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  settle,
  type PageSize,
} from "./screen-checks.ts";

import { resetZoom, zoomText } from "./zoom-text.ts";

/** As many phrases as open the exercise. The last two are never asked. */
const enoughIds = [...askedIds, "bottle-of-water", "how-much"];
const phone: PageSize = [390, 640];
const desktop: PageSize = [1280, 700];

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

  test("a Learner who met nothing yet is led to Today", async () => {
    await mountApp("/answers");
    await expect.element(page.getByRole("link", { name: "Go to Today" })).toBeVisible();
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
    await expect.element(page.getByRole("link", { name: "Go to Today" })).toBeVisible();
    const main = page.getByRole("main").element();
    await settle(main);
    expectNoHorizontalOverflow(main);
    expectTargets(main);
    expectReadable(main);
    document.documentElement.classList.add("dark");
    expectReadable(main);
  },
);

test("Enter on a desktop leads a new Learner to Today, and not through it into the talk", async () => {
  await page.viewport(...desktop);
  const app = await mountApp("/answers");
  await expect.element(page.getByRole("link", { name: "Go to Today" })).toBeVisible();
  await userEvent.keyboard("{Enter}");
  await expect.poll(app.address).toBe("/");
});

/** A device on which these phrases were met. */
function deviceThatMet(...opened: string[]): Map<string, string> {
  return new Map([["streetthai.places.v2", JSON.stringify({ opened, recent: opened })]]);
}
