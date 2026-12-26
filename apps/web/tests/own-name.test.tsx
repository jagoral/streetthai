import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { conversationKey } from "../src/features/conversation/conversation-store.ts";
import { mountApp } from "./app-harness.tsx";
import { named, testOwnName } from "./own-name-checks.ts";
import { countryLibrary as content } from "./own-country-library.ts";

testOwnName([360, 640]);

test("More has the words of the line, where the name has no sound, and no Thai", async () => {
  await mountApp("/phrases/my-name-sam", { content, local: named("Walter") });
  await expect.element(page.getByRole("heading", { name: "My name's Walter" })).toBeVisible();
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: "Hear each word" }).click();
  const words = page.getByRole("list", { name: "You say: My name's Walter" });
  await expect.element(words.getByText("your name")).toBeVisible();
  await expect.element(words.getByRole("button", { name: /polite word/u })).toBeVisible();
  await expect.element(words.getByRole("button", { name: /Walter/u })).not.toBeInTheDocument();
  await expect.element(page.getByText("Show to a local")).not.toBeInTheDocument();
});

test("the lists and a name written later say the same", async () => {
  const local = named("Anna Maria");
  const app = await mountApp("/topics/introducing-yourself", {
    content,
    local,
    saved: ["my-name-sam"],
  });
  await expect.element(page.getByText("My name's Anna Maria")).toBeVisible();
  await app.router.navigate({ to: "/saved" });
  await expect.element(page.getByText("My name's Anna Maria")).toBeVisible();
  local.set(conversationKey, JSON.stringify({ name: "Jo", country: "from-canada" }));
  await app.router.navigate({ to: "/phrases/$id", params: { id: "from-uk" } });
  await expect.element(page.getByRole("heading", { name: "I'm from Canada" })).toBeVisible();
  await app.router.navigate({ to: "/phrases/$id", params: { id: "my-name-sam" } });
  await expect.element(page.getByRole("heading", { name: "My name's Jo" })).toBeVisible();
});
