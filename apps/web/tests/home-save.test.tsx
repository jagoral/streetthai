import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { boxOf, expectNoOverlap } from "./screen-checks.ts";

useAppPage("home-save", [1280, 720]);

test("Home saves the phrase that stands on it, without an account, and Next shows the next one unsaved", async () => {
  const app = await mountApp("/");
  app.clock.hold();
  await expect.element(save).toHaveAttribute("aria-pressed", "false");
  const [place, title] = [boxOf(save.element()), boxOf(heading().element())];
  await save.click();
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await expect.poll(app.stored).toEqual(["not-spicy"]);
  await expect.element(page.getByText("Saved on this device")).toBeVisible();
  expect([boxOf(save.element()), boxOf(heading().element())]).toEqual([place, title]);
  expectNoOverlap([
    page.getByText("Saved on this device").element(),
    ...document.querySelectorAll('[data-slot="stage-syllable"]'),
  ]);
  await page.getByRole("button", { name: "Next phrase" }).click();
  await expect.element(save).toHaveAttribute("aria-pressed", "false");
  await expect.element(page.getByText("Saved on this device")).not.toBeInTheDocument();
  await page.getByRole("button", { name: "Previous phrase" }).click();
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
});

test("what was saved on Home is saved on the page of the phrase, and removed there it is removed on Home", async () => {
  const app = await mountApp("/", { saved: ["not-spicy"] });
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await app.router.navigate({ to: "/phrases/$id", params: { id: "not-spicy" } });
  await expect.element(save).toHaveTextContent("Saved");
  await save.click();
  await expect.poll(app.stored).toEqual([]);
  await app.router.navigate({ to: "/" });
  await expect.element(heading()).toBeVisible();
  await expect.element(save).toHaveAttribute("aria-pressed", "false");
});

test("a mouse click on Save leaves the focus, so Space still plays, and the keyboard reaches Save", async () => {
  const app = await mountApp("/");
  await save.click();
  await userEvent.keyboard(" ");
  await expect.poll(() => app.audio.started).toHaveLength(1);
  save.element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(app.stored).toEqual([]);
});

const save = page.getByRole("button", { name: "Save phrase" });

function heading() {
  return page.getByRole("main").getByRole("heading", { level: 2 });
}
