import {
  createContentCatalog,
  libraryFrom,
  parseStudioPack,
  type ContentCatalog,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { page, userEvent, type Locator } from "vitest/browser";
import fixture from "../../../src/content/fixtures/first-conversation.json";

import { conversationKey } from "../src/features/about-you/conversation-store.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";

import { jobCatalog } from "./conversation-library.ts";
import { expectNoOverlap, pressButton } from "./screen-checks.ts";
import { libraryIsThere } from "./library-there.ts";

await libraryIsThere();

useAppPage("answer-row", [360, 640]);

const content = createContentCatalog("internal", libraryFrom(fixture.map(parseStudioPack)));
const row = page.getByRole("button", { name: /^You can say: / });

test.each([
  ["a phone", 390, 844],
  ["a desktop", 1280, 800],
])(
  "on %s of %i x %i an offer can be taken or turned down, and each answer plays",
  async (_, width, height) => {
    await page.viewport(width, height);
    const library = createContentCatalog("user-testing", committedLibrary);
    const app = await mountApp("/phrases/bottle-of-water", { content: library });
    const asked = page.getByRole("button", { name: /Would you like ice with that\?/ });
    const yes = page.getByRole("button", { name: /^You can say: Yes, please\./ });
    const no = page.getByRole("button", { name: /^You can say: No, thank you\./ });
    await pressButton(asked);
    for (const [answer, id] of [
      [yes, "yes-please"],
      [no, "no-thank-you"],
    ] as const) {
      await expect.element(answer).toBeInViewport({ ratio: 1 });
      expect(answer.element().getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
      const played = app.audio.started.length;
      await answer.click();
      const card = await library.getPhrase(id);
      await expect.poll(() => app.audio.started.length).toBe(played + 1);
      expect(app.audio.started.at(-1)).toBe(card?.lines.male.clip?.url);
    }
    expectNoOverlap([yes.element(), no.element()]);
    expect(app.address()).toBe("/phrases/bottle-of-water");
    await leave(asked);
  },
);

test("an answer that needs the Thailand Pass is not there without it", async () => {
  await mountApp("/phrases/whats-your-name", { content: withPaid("my-name-sam") });
  await page.getByRole("button", { name: /And you\?/ }).click();
  await expect.element(page.getByRole("heading", { name: /And you\?/ })).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();
});

test.each([
  ["im-a-nurse", "I'm a nurse"],
  ["my-own-business", "I run my own business"],
  ["retired", "I'm retired"],
])("whoever chose %s in the talk reads and hears that job", async (occupation, sentence) => {
  const choices = JSON.stringify({ name: "", country: "from-uk", occupation });
  const local = new Map([[conversationKey, choices]]);
  const app = await mountApp("/phrases/nice-to-meet-you", { content: jobCatalog, local });
  await page.getByRole("button", { name: /What do you do\?/ }).click();
  await expect.element(row).toHaveAccessibleName(`You can say: ${sentence}. Play`);
  await row.click();
  const { words = [], phrases = [] } = (await jobCatalog.loadTopic("introducing-yourself")) ?? {};
  const card = [...words, ...phrases].find(({ id }) => id === occupation);
  await expect.poll(() => app.audio.started.at(-1)).toBe(card?.lines.male.clip?.url);
});

test("a job without its recording gives way to the example", async () => {
  const choices = JSON.stringify({ name: "", country: "from-uk", occupation: "im-a-nurse" });
  await mountApp("/phrases/nice-to-meet-you", {
    content: { ...jobCatalog, peekTopic: () => undefined },
    local: new Map([[conversationKey, choices]]),
  });
  await page.getByRole("button", { name: /What do you do\?/ }).click();
  await expect.element(row).toHaveAccessibleName("You can say: I work online, for example. Play");
});

test("on a desktop an answer that needs the Thailand Pass is not there without it", async () => {
  await page.viewport(1280, 800);
  await mountApp("/phrases/whats-your-name", { content: withPaid("my-name-sam") });
  await page.getByRole("button", { name: /And you\?/ }).click();
  await expect.element(page.getByRole("heading", { name: /And you\?/ })).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();
});

/** Makes another line large, so that the reply that asks can be opened again. */
async function leave(asked: Locator): Promise<void> {
  if (window.innerWidth < 1024) await pressButton(page.getByRole("button", { name: /^Back to / }));
  else await userEvent.keyboard("1");
  await expect.element(asked).toBeVisible();
}

function withPaid(id: string): ContentCatalog {
  return {
    ...content,
    phrases: content.phrases.map((one) => (one.id === id ? { ...one, access: "pass" } : one)),
  };
}
