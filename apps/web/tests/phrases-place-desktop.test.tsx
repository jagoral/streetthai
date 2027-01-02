import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { mountPlaces } from "./places-device.ts";
import { expectTargets, expectTextInside, soundBegins } from "./screen-checks.ts";

useAppPage("phrases-place-desktop-test", [1440, 900]);

test("the list stands beside the open place, and the arrows open the next one", async () => {
  const app = await mountPlaces(where.phrases, { learned: ["nice-and-quiet-here"] });
  await expect.element(onStage("Eat and drink")).toBeVisible();
  await expect.element(page.getByRole("link", { name: "Hotel and home, 1 yours" })).toBeVisible();
  await expect.element(page.getByRole("link", { name: "Settings" })).toBeVisible();
  await expect.element(page.getByText("Sign in")).toBeVisible();
  expectTargets(document.body);
  expectTextInside(document.body);
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(onStage("Get around")).toBeVisible();
  expect(app.address()).toBe(where.place.replace("$id", "around"));
  await userEvent.keyboard("{ArrowUp}");
  await expect.element(onStage("Eat and drink")).toBeVisible();
  await userEvent.keyboard("{ArrowUp}");
  await expect.element(onStage("Saved")).toBeVisible();
});

test("the shelf stands under the search on a laptop, and never beside an emergency", async () => {
  const app = await mountPlaces(where.phrases);
  await expect.element(onStage("Eat and drink")).toBeVisible();
  await expect.poll(() => shelf()?.querySelector("[data-slot=sleeping-cat]")).toBeTruthy();
  await page.getByRole("button", { name: "Play: Not spicy, please." }).click();
  await soundBegins(app.audio);
  await expect.poll(() => shelf()?.querySelector("[data-sign=not]")).toBeTruthy();
  await page.getByRole("link", { name: /^Help/ }).click();
  await expect.element(onStage("Help")).toBeVisible();
  expect(shelf()).toBeNull();
});

test("rule 25: a letter in the field is only a letter, and no hint of a key is drawn", async () => {
  const app = await mountPlaces(where.phrases);
  await expect.element(onStage("Eat and drink")).toBeVisible();
  await userEvent.keyboard("/");
  const field = page.getByRole("searchbox");
  await expect.element(field).toHaveFocus();
  await expect.element(field).toHaveValue("");
  await userEvent.keyboard("w/1s ");
  await expect.element(field).toHaveValue("w/1s ");
  expect(app.address()).toBe(where.phrases);
  expect([...document.querySelectorAll("kbd")]).toEqual([]);
});

test("the first result opens on the stage while somebody types, and Enter goes into it", async () => {
  const app = await mountPlaces(where.phrases);
  await userEvent.keyboard("/");
  await userEvent.keyboard("bill");
  await expect.element(page.getByText("You say")).toBeVisible();
  await expect.element(page.getByText("Catch their eye", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Slower" }).click();
  await soundBegins(app.audio);
  const show = page.getByRole("button", { name: "Show in Thai: The bill, please." });
  await show.click();
  await expect.element(page.getByRole("dialog")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(show).toHaveFocus();
  await page.getByRole("searchbox").click();
  await userEvent.keyboard("{Enter}");
  await expect.poll(app.address).toBe(`${where.phrase.replace("$id", "check-bill")}?list=found`);
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.poll(app.address).toBe(where.phrases);
  await expect.element(page.getByRole("searchbox")).toHaveValue("bill");
});

test("rule 24: on a laptop a Topic, the words and Settings lead back to the place too", async () => {
  const buy = where.place.replace("$id", "buy");
  const app = await mountPlaces(buy);
  await page.getByRole("link", { name: /^Paying and shopping/ }).click();
  await expect.poll(app.address).toBe(where.topic.replace("$id", "shopping"));
  await page.getByRole("link", { name: "Back to Buy and pay" }).click();
  await expect.poll(app.address).toBe(buy);
  await page.getByRole("link", { name: /^Everyday words/ }).click();
  await expect.poll(app.address).toBe("/phrases/words");
  await page.getByRole("link", { name: /^Back to/ }).click();
  await expect.poll(app.address).toBe(buy);
  await page.getByRole("link", { name: "Settings" }).click();
  await page.getByRole("link", { name: "Back to Phrases" }).click();
  await expect.poll(app.address).toBe(buy);
});

test("the stage plays no line of the Thailand Pass that the Learner learned in its Topic while they had it", async () => {
  await mountPlaces(where.phrases, {
    inTopics: ["iced-coffee"],
    signedInAs: learner,
    serve: (server) => server.free(daysAfter(-3)),
  });
  await expect.element(page.getByText(/^Your Thailand Pass ended on/)).toBeVisible();
  await page.getByRole("searchbox").fill("iced coffee");
  const stage = page.getByText("With the Thailand Pass", { exact: true }).last();
  await expect.element(stage).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Play: One iced coffee, please." }))
    .not.toBeInTheDocument();
});

test("Enter goes into a first result without a page too, where Space plays it", async () => {
  const app = await mountPlaces(where.phrases, { taught: ["iced-coffee"] });
  await page.getByRole("searchbox").fill("iced coffee");
  await expect.element(page.getByRole("region", { name: "Your lines" })).toBeVisible();
  await page.getByRole("searchbox").click();
  await userEvent.keyboard("{Enter}");
  const play = page.getByRole("button", { name: /^Play: One iced coffee/ }).first();
  await expect.element(play).toHaveFocus();
  expect(app.address()).toBe(where.phrases);
});

test("another place opens at its top, and the way back where the Learner left the last one", async () => {
  await page.viewport(1280, 640);
  const app = await mountPlaces(where.place.replace("$id", "eat"));
  await expect.element(onStage("Eat and drink")).toBeVisible();
  const wayDown = page.getByRole("link", { name: /^Street food and drinks/ });
  wayDown.element().scrollIntoView({ block: "center" });
  await expect.poll(stageTop).toBeGreaterThan(200);
  const left = stageTop();
  await wayDown.click();
  await expect.poll(app.address).toBe(where.topic.replace("$id", "street-food"));
  await page.getByRole("link", { name: "Back to Eat and drink" }).click();
  await expect.element(onStage("Eat and drink")).toBeVisible();
  await expect.poll(stageTop).toBe(left);
  await page.getByRole("link", { name: /^Help/ }).click();
  await expect.element(onStage("Help")).toBeVisible();
  await expect.poll(stageTop).toBe(0);
});

function stageTop(): number {
  return document.querySelector("[data-ride-scroller]")?.scrollTop ?? -1;
}

function onStage(name: string) {
  return page.getByRole("heading", { level: 2, name, exact: true });
}

const shelf = () => document.querySelector("[data-slot=shelf]");
