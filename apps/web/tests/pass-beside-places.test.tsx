import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { useAppPage } from "./app-harness.tsx";
import { mountPlaces } from "./places-device.ts";

useAppPage("pass-beside-places-test", [1280, 800]);

const pass = page.getByRole("heading", { level: 2, name: "Thailand Pass" });
const row = (name: string | RegExp) => page.getByRole("link", { name });
const open = () => document.querySelector("a[data-open]")?.getAttribute("aria-label");

test.each([
  { address: "/plans?phrase=just-looking", place: "Buy and pay" },
  { address: "/plans?topic=shopping", place: "Buy and pay" },
  { address: "/plans?topic=home", place: "Hotel and home, Pass, locked" },
])("$address stands beside the places of Phrases, with its own one open", async (the) => {
  await mountPlaces(the.address);
  await expect.element(pass).toBeVisible();
  await expect.element(page.getByRole("heading", { level: 1, name: "Phrases" })).toBeVisible();
  await expect.poll(open).toBe(the.place);
  await expect.element(row(/Today$/)).toHaveAttribute("href", "/");
  await expect.element(page.getByText("Look up a phrase or a word.")).not.toBeInTheDocument();
});

test("a click on a place and the arrows lead on from the Pass", async () => {
  const app = await mountPlaces("/plans?phrase=just-looking");
  await expect.element(pass).toBeVisible();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(app.address).toBe("/phrases/places/first");
  app.router.history.back();
  await expect.element(pass).toBeVisible();
  await row("Get around").click();
  await expect.poll(app.address).toBe("/phrases/places/around");
});
