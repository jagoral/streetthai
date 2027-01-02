import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import { mountApp, useAppPage, type MountedApp } from "./app-harness.tsx";
import { buildUpCatalog } from "./build-up-library.ts";

const content = buildUpCatalog;

const way = page.getByRole("link", { name: /How to read the sounds/ });

useAppPage("sounds-pages-test", [390, 844]);

test("Close pressed twice goes back once", async () => {
  const app = await mountApp("/", { content });
  await app.router.navigate({ to: "/settings/help" });
  await app.router.navigate({ to: "/sounds" });
  const close = await seen(page.getByRole("button", { name: "Close" }));
  click(close);
  click(close);
  await seen(page.getByRole("heading", { name: "Help and legal" }));
  expect(app.address()).toBe("/settings/help");
});

test("today's library shows no way in, and the address leads to Today", async () => {
  const app = await mountApp("/sounds");
  await expect.poll(app.address).toBe("/");
  expect(way.elements()).toEqual([]);
  await app.router.navigate({ to: "/settings/help" });
  await seen(page.getByRole("heading", { name: "Help and legal" }));
  expect(way.elements()).toEqual([]);
});

test("Help has it as the first row", async () => {
  await opensFrom("/settings/help", "Help and legal");
  expect(way.element().closest("main")?.querySelector("a[href]:not([aria-label])")).toBe(
    way.element(),
  );
});

test("the sheet More has it after Word meanings, and its button takes the focus back", async () => {
  await mountApp("/phrases/how-much", { content });
  const more = page.getByRole("button", { name: "More", exact: true });
  click(await seen(more));
  const row = await seen(way);
  const words = page.getByRole("button", { name: "Hear each word" }).element();
  expect(words.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
  click(row);
  await opened("Tone changes meaning");
  click(await seen(page.getByRole("button", { name: "Close" })));
  await expect.element(more).toHaveFocus();
});

test.for(["/settings/help"])("on a desktop %s leads to it, and Esc leads back", async (address) => {
  await page.viewport(1440, 900);
  const app = await mountApp(address, { content });
  click(await seen(way));
  await opened("Tone changes meaning");
  expect(document.querySelector('nav[aria-label="Main"]')).toBeNull();
  await userEvent.keyboard("{Escape}");
  await expect.poll(app.address).toBe(address);
  await expect.element(way).toHaveFocus();
});

test("the address keeps the screen, and a wrong one leads to the nearest", async () => {
  const app = await mountApp("/sounds#3", { content });
  await opened("Similar consonants");
  press("Next, without playing");
  await expect.poll(app.address).toBe("/sounds#4");
  await app.router.navigate({ to: "/sounds", hash: "9" });
  await opened("Four new vowel letters");
});

async function opensFrom(address: string, heading: string): Promise<MountedApp> {
  const app = await mountApp(address, { content });
  await seen(page.getByRole("heading", { name: heading }));
  click(await seen(way));
  await opened("Tone changes meaning");
  click(await seen(page.getByRole("button", { name: "Close" })));
  await expect.element(way).toHaveFocus();
  return app;
}

async function opened(name: string): Promise<void> {
  await expect.element(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect.poll(() => document.querySelector("[data-settled=false]")).toBeNull();
}

interface Found {
  element(): Element;
  query(): Element | null;
}

async function seen(locator: Found): Promise<Element> {
  await expect.poll(() => locator.query()).not.toBeNull();
  return locator.element();
}

function press(name: string): void {
  const button = [...document.querySelectorAll("button")].find((one) => one.ariaLabel === name);
  button?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  button?.click();
}

function click(element: Element): void {
  if (element instanceof HTMLElement) element.click();
}
