import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { conversationKey } from "../src/features/conversation/conversation-store.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";

useAppPage("own-country");

const content = createContentCatalog("user-testing", committedLibrary);

test("the page of the UK says and plays the country of the Learner, at the same address", async () => {
  const app = await mountApp("/phrases/from-uk", { content, local: chosen("from-canada") });
  await expect.element(page.getByRole("heading", { name: "I'm from Canada" })).toBeVisible();
  await expect.element(page.getByText("To name another country")).toBeVisible();
  expect(app.address()).toBe("/phrases/from-uk");
  await page.getByRole("button", { name: /^Play/u }).first().click();
  await expect.poll(() => app.audio.started.at(-1)).toContain("from-canada");
  expect(document.body.textContent).not.toContain("from the UK");
});

test("the list of the Topic, the saved phrases and the search say the same country", async () => {
  const app = await mountApp("/saved", {
    content,
    saved: ["from-uk"],
    local: chosen("from-canada"),
  });
  await expect.element(page.getByText("I'm from Canada")).toBeVisible();
  await app.router.navigate({ to: "/topics/$id", params: { id: "introducing-yourself" } });
  await expect.element(page.getByText("I'm from Canada")).toBeVisible();
  await app.router.navigate({ to: "/phrases/words" });
  await page.getByRole("searchbox").fill("canada");
  await expect.element(page.getByText("I'm from Canada")).toBeVisible();
});

test("a Learner who chose no country meets the example", async () => {
  await mountApp("/phrases/from-uk", { content });
  await expect.element(page.getByRole("heading", { name: "I'm from the UK" })).toBeVisible();
  await expect.element(page.getByText("Not from the UK?")).toBeVisible();
});

test("a choice made now shows on the card as soon as the Learner leaves the conversation", async () => {
  const local = new Map<string, string>();
  const app = await mountApp("/settings/help", { content, local });
  local.set(conversationKey, JSON.stringify({ country: "from-spain" }));
  await app.router.navigate({ to: "/phrases/$id", params: { id: "from-uk" } });
  await expect.element(page.getByRole("heading", { name: "I'm from Spain" })).toBeVisible();
});

function chosen(country: string): Map<string, string> {
  return new Map([[conversationKey, JSON.stringify({ country })]]);
}
