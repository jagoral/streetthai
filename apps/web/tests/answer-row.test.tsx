import {
  createContentCatalog,
  libraryFrom,
  parseStudioPack,
  type ContentCatalog,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import fixture from "../../../src/content/fixtures/first-conversation.json";
import { conversationKey } from "../src/features/conversation/conversation-store.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { jobCatalog } from "./conversation-library.ts";
import { expectNoHorizontalOverflow, expectNoOverlap } from "./screen-checks.ts";

useAppPage("answer-row", [360, 640]);

const content = createContentCatalog("internal", libraryFrom(fixture.map(parseStudioPack)));
const row = page.getByRole("button", { name: /^You can say: / });
const question = page.getByRole("button", { name: /They may say|or: / });

test("a phone with room shows at once how the answer sounds", async () => {
  await page.viewport(390, 844);
  await mountApp("/phrases/whats-your-name", { content });
  await page.getByRole("button", { name: /And you\?/ }).click();
  const card = await content.getPhrase("my-name-sam");
  const sound = card?.lines.male.syllables.map(({ soundSpelling }) => soundSpelling).join(" ");
  await expect.element(row).toBeVisible();
  await expect.poll(shownInRow).toBe(`You can say ${sound} My name's Sam, for example`);
});

test("a question has what the Learner can say under its Thai, and a tap plays it there", async () => {
  const app = await mountApp("/phrases/whats-your-name", { content });
  await expect.element(question.first()).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();
  await page.getByRole("button", { name: /And you\?/ }).click();
  await expect.element(row).toHaveAccessibleName("You can say: My name's Sam, for example. Play");
  await row.click();
  const card = await content.getPhrase("my-name-sam");
  await expect.poll(() => app.audio.started.at(-1)).toBe(card?.lines.male.clip?.url);
  const above = document.querySelector('[data-slot="answer-row"]')?.parentElement
    ?.previousElementSibling;
  expect(above?.getAttribute("data-slot")).toBe("card-strokes");
  const sound = card?.lines.male.syllables.map(({ soundSpelling }) => soundSpelling).join(" ");
  await expect.poll(shownInRow).toBe(`You can say ${sound}`);
  expect(app.address()).toBe("/phrases/whats-your-name");
  await expect.element(page.getByRole("link", { name: /^Next phrase/ })).toBeInViewport();
});

test.each([
  [360, 640],
  [390, 844],
  [1024, 640],
  [1280, 660],
  [1280, 800],
])(
  "at %i x %i an offer can be taken or turned down, and each answer plays",
  async (width, height) => {
    await page.viewport(width, height);
    const library = createContentCatalog("user-testing", committedLibrary);
    const app = await mountApp("/phrases/bottle-of-water", { content: library });
    await page.getByRole("button", { name: /Would you like ice with that\?/ }).click();
    const yes = page.getByRole("button", { name: /^You can say: Yes, please\./ });
    const no = page.getByRole("button", { name: /^You can say: No, thank you\./ });
    for (const [answer, id] of [
      [yes, "yes-please"],
      [no, "no-thank-you"],
    ] as const) {
      await expect.element(answer).toBeInViewport({ ratio: 1 });
      expect(answer.element().getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
      await answer.click();
      const card = await library.getPhrase(id);
      await expect.poll(() => app.audio.started.at(-1)).toBe(card?.lines.male.clip?.url);
    }
    expectNoOverlap([yes.element(), no.element()]);
    expect(app.address()).toBe("/phrases/bottle-of-water");
  },
);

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

test.each([
  [1024, 640],
  [1280, 660],
  [1280, 800],
  [1920, 1080],
])(
  "in a window of %i x %i a reply that asks has the answer under it, and nothing moves",
  async (width, height) => {
    await page.viewport(width, height);
    const app = await mountApp("/phrases/whats-your-name", { content });
    const play = page.getByRole("button", { name: /^Play: / });
    await expect.element(play).toBeVisible();
    await expect.element(row).not.toBeInTheDocument();
    await page.getByRole("button", { name: /And you\?/ }).click();
    await expect.element(row).toHaveAccessibleName("You can say: My name's Sam, for example. Play");
    const parts = [...document.querySelectorAll('[data-slot="stage-words"], [data-trade="card"]')];
    expectNoOverlap([row.element(), ...parts]);
    expectNoHorizontalOverflow(row.element());
    expect(row.element().getBoundingClientRect().height).toBeLessThan(50);
    await row.click();
    const card = await content.getPhrase("my-name-sam");
    await expect.poll(() => app.audio.started.at(-1)).toBe(card?.lines.male.clip?.url);
    await expect.element(row).toHaveAccessibleName(/ Stop$/);
    await expect.element(page.getByRole("heading", { name: /And you\?/ })).toBeVisible();
  },
);

test("on a desktop the row goes with its question, and the focus on it goes to Play", async () => {
  await page.viewport(1280, 800);
  await mountApp("/phrases/whats-your-name", { content });
  await page.getByRole("button", { name: /And you\?/ }).click();
  await expect.element(row).toBeVisible();
  const answer = row.element();
  if (answer instanceof HTMLElement) answer.focus();
  await userEvent.keyboard("1");
  await expect.element(row).not.toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: /^(Play|Stop): / })).toHaveFocus();
});

test("on a desktop the focus on the second answer to an offer goes to Play too", async () => {
  await page.viewport(1280, 800);
  const library = createContentCatalog("user-testing", committedLibrary);
  await mountApp("/phrases/bottle-of-water", { content: library });
  await page.getByRole("button", { name: /Would you like ice with that\?/ }).click();
  await expect.element(row.nth(1)).toBeVisible();
  const no = row.nth(1).element();
  if (no instanceof HTMLElement) no.focus();
  await userEvent.keyboard("1");
  await expect.element(row).toHaveAccessibleName("You can say: That's right! Play");
  await expect.element(page.getByRole("button", { name: /^(Play|Stop): / })).toHaveFocus();
});

test("on a desktop an answer that needs the Thailand Pass is not there without it", async () => {
  await page.viewport(1280, 800);
  await mountApp("/phrases/whats-your-name", { content: withPaid("my-name-sam") });
  await page.getByRole("button", { name: /And you\?/ }).click();
  await expect.element(page.getByRole("heading", { name: /And you\?/ })).toBeVisible();
  await expect.element(row).not.toBeInTheDocument();
});

function shownInRow(): string | undefined {
  const answer = document.querySelector<HTMLElement>('[data-slot="answer-row"]');
  return answer?.innerText.replaceAll(/\s+/g, " ").trim();
}

function withPaid(id: string): ContentCatalog {
  return {
    ...content,
    phrases: content.phrases.map((one) => (one.id === id ? { ...one, access: "pass" } : one)),
  };
}
