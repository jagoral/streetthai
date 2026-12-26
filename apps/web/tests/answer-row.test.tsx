import {
  createContentCatalog,
  libraryFrom,
  parseStudioPack,
  type ContentCatalog,
} from "@streetthai/content";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import fixture from "../../../src/content/fixtures/first-conversation.json";
import { mountApp, useAppPage } from "./app-harness.tsx";

useAppPage("answer-row", [360, 640]);

const content = createContentCatalog("internal", libraryFrom(fixture.map(parseStudioPack)));
const row = page.getByRole("button", { name: /^(You can say|For example): / });
const question = page.getByRole("button", { name: /They may say|or: / });

test("a question has what the Learner can say under it, and a tap plays it there", async () => {
  const app = await mountApp("/phrases/whats-your-name", { content });
  await expect.element(question.first()).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();
  await page.getByRole("button", { name: /And you\?/ }).click();
  await expect.element(row).toHaveTextContent("For example My name's Sam");
  await row.click();
  const card = await content.getPhrase("my-name-sam");
  await expect.poll(() => app.audio.started.at(-1)).toBe(card?.lines.male.clip?.url);
  const sound = card?.lines.male.syllables.map(({ soundSpelling }) => soundSpelling).join("");
  await expect.element(row).toHaveTextContent(`For example ${sound}`);
  expect(app.address()).toBe("/phrases/whats-your-name");
  await expect.element(page.getByRole("link", { name: /^Next phrase/ })).toBeInViewport();
});

test("a line that asks nothing has no such row", async () => {
  await mountApp("/phrases/whats-your-name", { content });
  await page.getByRole("button", { name: /My name's Bee/ }).click();
  await expect.element(page.getByRole("heading", { name: "My name's Bee" })).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();
});

test("an answer that needs the Thailand Pass is not there without it", async () => {
  await mountApp("/phrases/whats-your-name", { content: withPaid("my-name-sam") });
  await page.getByRole("button", { name: /And you\?/ }).click();
  await expect.element(page.getByRole("heading", { name: /And you\?/ })).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();
});

function withPaid(id: string): ContentCatalog {
  return {
    ...content,
    phrases: content.phrases.map((one) => (one.id === id ? { ...one, access: "pass" } : one)),
  };
}
