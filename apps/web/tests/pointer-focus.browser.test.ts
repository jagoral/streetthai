import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { watchPointerFocus } from "../src/lib/pointer-focus.ts";

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

test("a page that nobody touched is marked until a key moves the focus", async () => {
  mountButton().focus();
  expect(isMarked()).toBe(true);
  await userEvent.keyboard("{ArrowDown}");
  expect(isMarked()).toBe(false);
});

test("a press marks the page until a key moves the focus", async () => {
  const button = mountButton();

  await userEvent.click(button);
  expect(isMarked()).toBe(true);
  await userEvent.keyboard(" ");
  await userEvent.keyboard("{Meta}");
  expect(isMarked()).toBe(true);

  await userEvent.keyboard("{ArrowDown}");
  expect(isMarked()).toBe(false);
});

test("Tab takes the mark away, and stopping leaves none behind", async () => {
  const button = mountButton();
  await userEvent.click(button);
  await userEvent.tab();
  expect(isMarked()).toBe(false);

  await userEvent.click(button);
  for (const cleanup of cleanups.splice(0)) cleanup();
  expect(isMarked()).toBe(false);
});

function isMarked(): boolean {
  return document.documentElement.hasAttribute("data-pointer");
}

function mountButton(): HTMLButtonElement {
  const button = document.createElement("button");
  button.textContent = "Row";
  document.body.append(button);
  const stop = watchPointerFocus(document);
  cleanups.push(() => {
    stop();
    button.remove();
  });
  return button;
}
