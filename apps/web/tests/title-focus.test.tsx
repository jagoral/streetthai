import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { focusNewTitles } from "../src/lib/title-focus.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { frozenCatalog } from "./frozen-pack.ts";
import { mountRoutes, type HarnessRoute } from "./router-harness.tsx";
import { wordSetCatalog as content } from "./word-set-library.ts";

useAppPage("title-focus");

test("a new page gives the focus to its title, without a ring, and the way back to the row", async () => {
  const app = await mountApp("/phrases", { content });
  expect(document.activeElement).toBe(document.body);

  const words = page.getByRole("link", { name: /^Words\./ });
  await words.click();
  const title = page.getByRole("heading", { level: 1, name: "Words" });
  await expect.element(title).toHaveFocus();
  expect(getComputedStyle(title.element()).outlineStyle).toBe("none");

  app.router.history.back();
  await expect.element(words).toHaveFocus();
});

test("a phrase in the middle of a Topic gives the focus to its own title, not to the one drawn beside it", async () => {
  const [, phrase] = frozenCatalog.phrases;
  if (phrase === undefined) throw new Error("the frozen library has one phrase");
  const app = await mountApp(`/topics/${phrase.topicId}`);
  await page.getByRole("heading", { level: 1 }).click();
  blur();
  await app.router.navigate({ to: "/phrases/$id", params: { id: phrase.id } });
  await expect
    .poll(() => document.activeElement?.textContent)
    .toBe(phrase.meaning.replace(/\.$/, ""));
  expect(document.activeElement?.tagName).toBe("H1");
});

test("Next says the new phrase in its live line alone", async () => {
  const [phrase, next] = frozenCatalog.phrases;
  if (phrase === undefined || next === undefined) throw new Error("the library is too small");
  const app = await mountApp(`/phrases/${phrase.id}`);
  await page.getByRole("button", { name: /^Slower/ }).click();
  blur();
  await app.router.navigate({ to: "/phrases/$id", params: { id: next.id } });
  await expect.element(page.getByText(/^Phrase 2 of/)).toBeInTheDocument();
  await nextFrames();
  expect(document.activeElement).toBe(document.body);
});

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

function blur(): void {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

async function nextFrames(): Promise<void> {
  for (let frame = 0; frame < 3; frame += 1) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}
