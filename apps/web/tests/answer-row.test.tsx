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
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { conversationKey } from "../src/features/conversation/conversation-store.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { jobCatalog } from "./conversation-library.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  pressButton,
} from "./screen-checks.ts";
import { libraryIsThere } from "./library-there.ts";

await libraryIsThere();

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

const offered = ["bottle-of-water", /Would you like ice with that\?/] as const;
const askedBack = [
  offered,
  ["nice-to-meet-you", /What do you do\?/],
  ["live-here", /Where are you from\?/],
  ["im-good", /Have you eaten yet\?/],
] as const;

test.each([
  ["krap", 320, askedBack],
  ["krap", 360, askedBack],
  ["krap", 390, askedBack],
  ["ka", 320, [offered]],
  ["ka", 360, [offered]],
  ["ka", 390, [offered]],
] as const)("no answer ever leaves %s alone at %i px", async (politeWord, width, asked) => {
  await page.viewport(width, 844);
  const app = await mountApp(`/phrases/${asked[0][0]}`, {
    content: createContentCatalog("internal", committedLibrary),
    local: new Map([[politeWordKey, politeWord]]),
    signedInAs: learner,
    serve: (server) => server.passUntil(daysAfter(60)),
  });
  for (const [id, reply] of asked) {
    await app.router.navigate({ to: "/phrases/$id", params: { id } });
    await pressButton(page.getByRole("button", { name: reply }));
    await expect.poll(() => answerWords().length).toBeGreaterThan(0);
    for (const words of answerWords()) {
      const [before, last] = words.slice(-2).map(boxOf);
      expect(last?.top, `${id}`).toBe(before?.top);
    }
    expect(app.address()).toBe(`/phrases/${id}`);
  }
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
  ["a phone", 360, 640],
  ["a phone", 390, 844],
  ["a desktop", 1024, 640],
  ["a desktop", 1280, 660],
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

test("both answers to an offer have their strokes on one line, and end where the cards do", async () => {
  await page.viewport(1280, 800);
  const library = createContentCatalog("user-testing", committedLibrary);
  await mountApp("/phrases/bottle-of-water", { content: library });
  await page.getByRole("button", { name: /Would you like ice with that\?/ }).click();
  await expect.element(row.nth(1)).toBeVisible();
  for (const [index, id] of ["yes-please", "no-thank-you"].entries()) {
    const card = await library.getPhrase(id);
    const strokes = () => row.nth(index).element().querySelectorAll('[data-slot="tone-stroke"]');
    await expect.poll(() => strokes().length).toBe(card?.lines.male.syllables.length);
  }
  const [yes, no] = [row.nth(0).element(), row.nth(1).element()].map(boxOf);
  expect(no?.top).toBe(yes?.top);
  const sign = row.nth(1).element().querySelector("svg:last-of-type");
  const card = [...document.querySelectorAll('[data-trade="card"]')].at(-1);
  if (sign === null || card === undefined) throw new Error("the page has no sign or no card");
  expect(boxOf(sign).right).toBeLessThanOrEqual(boxOf(card).right + 2);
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
  [1024, 640, 0],
  [1024, 800, 0],
  [1280, 660, 0],
  [1280, 800, 3],
  [1920, 1080, 3],
])(
  "on a desktop of %i x %i a reply that asks has the answer under it with %i strokes, and nothing moves",
  async (width, height, strokes) => {
    await page.viewport(width, height);
    const app = await mountApp("/phrases/whats-your-name", { content });
    const play = page.getByRole("button", { name: /^Play: / });
    const asked = page.getByRole("button", { name: /And you\?/ });
    const card = await content.getPhrase("my-name-sam");
    const firstSound = card?.lines.male.syllables[0]?.soundSpelling ?? "no sound";
    await expect.element(play).toBeVisible();
    await expect.element(row).not.toBeInTheDocument();
    await pressButton(asked);
    await expect.element(row).toHaveAccessibleName("You can say: My name's Sam, for example. Play");
    await expect.poll(() => row.element().textContent).toContain(firstSound);
    const parts = [...document.querySelectorAll('[data-slot="stage-words"], [data-trade="card"]')];
    expectNoOverlap([row.element(), ...parts]);
    expectNoHorizontalOverflow(row.element());
    expect(row.element().querySelectorAll('[data-slot="tone-stroke"]')).toHaveLength(strokes);
    expect(row.element().getBoundingClientRect().height).toBeLessThan(strokes === 0 ? 50 : 72);
    const played = app.audio.started.length;
    await pressButton(row);
    await expect.poll(() => app.audio.started.length).toBe(played + 1);
    expect(app.audio.started.at(-1)).toBe(card?.lines.male.clip?.url);
    await expect.element(row).toHaveAccessibleName(/ Stop$/);
    await expect.element(page.getByRole("heading", { name: /And you\?/ })).toBeVisible();
    await leave(asked);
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

/** Makes another line large, so that the reply that asks can be opened again. */
async function leave(asked: Locator): Promise<void> {
  if (window.innerWidth < 1024) await pressButton(page.getByRole("button", { name: /^Back to / }));
  else await userEvent.keyboard("1");
  await expect.element(asked).toBeVisible();
}

function shownInRow(): string | undefined {
  const answer = document.querySelector<HTMLElement>('[data-slot="answer-row"]');
  return answer?.innerText.replaceAll(/\s+/g, " ").trim();
}

/** The words of each answer in the order they are read, each with the syllables of one word. */
function answerWords(): readonly (readonly Element[])[] {
  const sounds = document.querySelectorAll('[data-slot="answer-row"] .font-sound');
  return [...sounds].map((sound) => {
    const syllables = [...sound.querySelectorAll('[class*="text-tone"]')];
    return [...new Set(syllables.flatMap(({ parentElement }) => parentElement ?? []))];
  });
}

function withPaid(id: string): ContentCatalog {
  return {
    ...content,
    phrases: content.phrases.map((one) => (one.id === id ? { ...one, access: "pass" } : one)),
  };
}
