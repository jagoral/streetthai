import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { createTalksDone } from "../src/features/daily-talk/talks-done.ts";
import { talkRecordKey } from "../src/features/talk-page/talk-record-key.ts";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { mountDays } from "./days-device.ts";
import { mapStorage } from "./map-storage.ts";
import { twoMonths } from "./told-days.ts";

/** The app loads both pages late. A test doesn't wait for that. */
await Promise.all([
  import("../src/features/talk-page/talk-open.tsx"),
  import("../src/features/today/today-open.tsx"),
]);

useAppPage("talk-in-app-test", [390, 844]);

const button = (name: string | RegExp) => page.getByRole("button", { name });
const title = (name: string) => page.getByRole("heading", { name, exact: true });
const linesOfLunch = ["hello", "eaten-yet", "not-yet-hungry", "lets-go-eat#1", "delicious"];

/** Somebody who has held their first talk, and the street with it. */
function afterFirstTalk(): Map<string, string> {
  const local = new Map<string, string>();
  createTalksDone(() => mapStorage(local)).finishEvening(1);
  return local;
}

test("the talk opens when the server sent the page first, and after a reload in its middle it stands there", async () => {
  const first = await mountDays(where.talk, { isFromServer: true, local: afterFirstTalk() });
  await button("Start, 3 minutes").click();
  await expect.element(button("Leave the talk")).toBeVisible();
  await expect.poll(() => first.local.get(talkRecordKey)).toMatch(/"visit":\{/);
  await first.close();
  await mountDays(where.talk, { isFromServer: true, local: first.local });
  await expect.element(button("Leave the talk")).toBeVisible();
});

test("“Have this talk again” in My days leads to that talk, and its cross leads back there", async () => {
  const lunch = `${where.held}#2026-11-11.lunch-with-ploy`;
  const app = await mountDays(lunch, { told: twoMonths, learned: linesOfLunch });
  await page.getByRole("link", { name: "Have this talk again" }).click();
  await expect.element(page.getByText("A whole talk, once more:")).toBeVisible();
  await expect.element(title("Lunch with Ploy")).toBeVisible();
  await button("Start").click();
  await expect.element(page.getByText(/You know every line of it/)).toBeVisible();
  await button("Leave the talk").click();
  await expect.element(page.getByRole("link", { name: "Have this talk again" })).toBeVisible();
  expect(app.address()).toBe(lunch);
});

test("a whole talk with a line that was never said leads to the talk of today", async () => {
  await mountDays(`${where.talk}#lunch-with-ploy`, { local: afterFirstTalk() });
  await expect.element(title("Lunch with Ploy")).toBeVisible();
  await button("To the talk of today").click();
  await expect.element(button("Start, 3 minutes")).toBeVisible();
});

test("an address of a talk that nobody knows opens the talk of today", async () => {
  await mountDays(`${where.talk}#lunch-with-nobody`, { local: afterFirstTalk() });
  await expect.element(button("Start, 3 minutes")).toBeVisible();
});
