import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { focusNewTitles } from "../src/lib/title-focus.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";

import { mountRoutes, type HarnessRoute } from "./router-harness.tsx";
import { wordSetCatalog as content } from "./word-set-library.ts";

useAppPage("title-focus");

test("a page that leads on by itself before the first tap leaves the focus alone", async () => {
  const { router, unmount } = mountRoutes({
    initialPath: "/pass",
    routes: [titled("/pass", "Pass"), titled("/settings", "Settings"), titled("/food", "Food")],
  });
  let hasTapped = false;
  focusNewTitles(router, () => hasTapped);
  await expect.element(page.getByRole("heading", { name: "Pass" })).toBeVisible();
  await router.navigate({ to: "/settings", replace: true });
  await nextFrames();
  expect(document.activeElement).toBe(document.body);
  hasTapped = true;
  await router.navigate({ to: "/food" });
  await expect.element(page.getByRole("heading", { name: "Food" })).toHaveFocus();
  unmount();
});

test("a new page leaves the focus with a control that has it, and a new search is no new page", async () => {
  const app = await mountApp("/phrases", { content });
  const kept = document.createElement("button");
  document.body.append(kept);
  kept.focus();
  await app.router.navigate({ to: "/phrases/words" });
  await expect.element(page.getByRole("heading", { level: 1, name: "Words" })).toBeVisible();
  await nextFrames();
  expect(document.activeElement).toBe(kept);

  kept.remove();
  await app.router.navigate({ to: "/phrases/words", hash: "more" });
  await nextFrames();
  expect(document.activeElement).toBe(document.body);
});

/** A page with nothing but its title. */
function titled(path: string, name: string): HarnessRoute {
  return {
    path,
    component: () => (
      <main>
        <h1 tabIndex={-1}>{name}</h1>
      </main>
    ),
  };
}

async function nextFrames(): Promise<void> {
  for (let frame = 0; frame < 3; frame += 1) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}
