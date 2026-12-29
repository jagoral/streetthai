import { afterEach, beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { changeOpenSize } from "../size-guard.ts";

beforeEach(() => page.viewport(390, 844));

afterEach(() => document.body.replaceChildren());

test("an empty page takes any size, and an open one keeps the size it has", async () => {
  await page.viewport(320, 640);
  await page.viewport(360, 740);
  show();
  await page.viewport(360, 740);
  expect([window.innerWidth, window.innerHeight]).toEqual([360, 740]);
});

test("an open page refuses another size before anything changes", async () => {
  show();
  await expect(page.viewport(320, 640)).rejects.toThrow("320 x 640 comes too late");
  expect([window.innerWidth, window.innerHeight]).toEqual([390, 844]);
});

test("a test about the change itself has two changes, so no loop over sizes fits", async () => {
  show();
  await changeOpenSize(844, 390);
  await changeOpenSize(844, 390);
  await changeOpenSize(390, 844);
  await expect(changeOpenSize(320, 640)).rejects.toThrow("2 times at most");
  expect([window.innerWidth, window.innerHeight]).toEqual([390, 844]);
});

function show(): void {
  document.body.append(document.createElement("main"));
}
