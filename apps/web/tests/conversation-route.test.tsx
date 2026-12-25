import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { conversationKey } from "../src/features/conversation/conversation-store.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { conversationCatalog as content } from "./conversation-library.ts";

useAppPage("conversation-route");

const next = page.getByRole("button", { name: "Next, without playing" });

test("without its recordings the conversation is not there, and the address leads to Home", async () => {
  const app = await mountApp("/hello");
  await expect.poll(app.address).toBe("/");
});

test("the address keeps the line, and Back on the first line goes where the Learner came from", async () => {
  const app = await mountApp("/hello", { content, before: ["/settings/help"] });
  await seen("Hello!");
  await next.click();
  await seen("My name’s Sam.");
  await expect.poll(app.address).toBe("/hello#2");
  await page.getByRole("button", { name: "Back" }).click();
  await seen("Hello!");
  await expect.poll(app.address).toBe("/hello");
  await page.getByRole("button", { name: "Back" }).click();
  await expect.poll(app.address).toBe("/settings/help");
});

test("Skip leads to Home", async () => {
  const app = await mountApp("/hello#4", { content });
  await seen("My name’s Bee.");
  await page.getByRole("button", { name: "Skip" }).click();
  await expect.poll(app.address).toBe("/");
});

test("what the Learner says about themselves stays on the device and is there next time", async () => {
  const local = new Map<string, string>();
  await mountApp("/hello#7", { content, local });
  await seen("What do you do?");
  await page.getByRole("button", { name: "I’m studying." }).click();
  await seen("I’m studying.");
  expect(local.get(conversationKey)).toContain("studying");
});

test("the lines of the last time open with the kept answers, also on a desktop, where Esc leads to Home", async () => {
  await page.viewport(1440, 900);
  const kept = JSON.stringify({ name: "Jo", country: "from-uk", occupation: "retired" });
  const app = await mountApp("/hello#11", { content, local: new Map([[conversationKey, kept]]) });
  await seen("These are your lines.");
  await expect.element(page.getByText("My name’s Jo.")).toBeVisible();
  await expect.element(page.getByText("I’m retired.")).toBeVisible();
  expect(document.querySelector('nav[aria-label="Main"]'), "it fills the window").toBeNull();
  await page.getByRole("button", { name: "Talk with Bee" }).click();
  await seen("Hello!");
  await userEvent.keyboard("{Escape}");
  await expect.poll(app.address).toBe("/");
});

async function seen(title: string): Promise<void> {
  await expect.element(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
}
