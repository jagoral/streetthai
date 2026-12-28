import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";

useAppPage("home-focus-late", [390, 844]);

test("the title keeps the focus when the program of today comes and builds the page again", async () => {
  let early: HTMLElement | undefined;
  const watch = new MutationObserver(() => {
    const title = document.querySelector<HTMLElement>("main h1");
    if (early !== undefined || title === null) return;
    early = title;
    title.focus();
  });
  watch.observe(document.body, { childList: true, subtree: true });
  await mountApp("/");
  await expect.poll(() => early?.isConnected).toBe(false);
  watch.disconnect();
  await expect.element(page.getByRole("heading", { level: 1 })).toHaveFocus();
});
