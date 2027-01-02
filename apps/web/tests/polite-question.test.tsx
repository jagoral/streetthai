import { politeWords } from "@streetthai/content";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { politeWordKey, startedKey } from "../src/db/learner-voice-store.ts";
import { mountApp, useAppPage, type AppSetup } from "./app-harness.tsx";
import { phraseCard } from "./ball-ride-harness.tsx";
import { buildUpCatalog } from "./build-up-library.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { expectNoHorizontalOverflow, framesPassed, type PageSize } from "./screen-checks.ts";

/** The page of a dish loads what can follow its order late. A test doesn't wait for that. */
await frozenCatalog.getOrderChanges("");

const phone: PageSize = [390, 844];
const laptop: PageSize = [1280, 800];
const [dish] = (await frozenCatalog.loadLists()).dishes;
const [topic] = frozenCatalog.topics;
const phrasePath = "/phrases/less-sweet";

useAppPage("polite-question", phone);

test.each([
  ["a phone", phone, phrasePath],
  ["a laptop", laptop, phrasePath],
])(
  "on %s, a shared link asks for the polite word, one tap says it, and the focus goes to the line",
  async (_, size, path) => {
    await page.viewport(...size);
    const { audio, local, close } = await open(path);
    await expect.element(question()).toBeVisible();
    await expect.element(question().getByRole("heading")).toHaveFocus();
    expect(question().element().querySelector('[aria-pressed="true"]')).toBeNull();
    expectNoHorizontalOverflow(question().element());

    await card("female").click();
    await expect.element(question()).not.toBeInTheDocument();
    expect(audio.parts).toHaveLength(1);
    expect(audio.started).toEqual([]);
    await expect.poll(() => local.get(politeWordKey)).toBe("ka");
    expect(local.has(startedKey)).toBe(false);
    await expect.poll(() => document.activeElement?.closest("main")).not.toBeNull();
    await expect.poll(said).toContain(phraseCard("less-sweet").lines.female.particle);
    expect(said()).not.toContain(politeWords.male.syllable.soundSpelling);
    await close();
  },
);

test.each([
  ["a phone", phone],
  ["a laptop", laptop],
])("on %s, neither Escape nor a press beside it closes the question", async (_, size) => {
  await page.viewport(...size);
  const { address } = await open(phrasePath);
  await expect.element(question().getByRole("heading")).toHaveFocus();
  for (const voice of ["male", "female", "male"] as const) {
    await userEvent.tab();
    await expect.element(card(voice)).toHaveFocus();
  }
  await userEvent.keyboard("{Escape}");
  await userEvent.click(document.elementFromPoint(12, 12) ?? document.body, {
    position: { x: 12, y: 12 },
  });
  await framesPassed();
  await expect.element(question()).toBeVisible();
  await expect.element(card("male")).toHaveFocus();
  for (const voice of ["female", "male"] as const) {
    await userEvent.tab({ shift: true });
    await expect.element(card(voice)).toHaveFocus();
  }
  await userEvent.tab();
  await expect.element(card("female")).toHaveFocus();
  expect(address()).toBe(phrasePath);
});

test.each([
  ["a Topic", `/topics/${topic?.id}`, {}],
  ["a dish", `/food/${dish?.slug}`, {}],
  ["a Build-up", "/phrases/build/can", { content: buildUpCatalog }],
])("%s asks too", async (_, path, setup) => {
  await open(path, setup);
  await expect.element(question()).toBeVisible();
});

test.each(["/food", "/saved", "/phrases"])(
  "%s has no line of the Learner and does not ask",
  async (path) => {
    await open(path);
    await expect.element(page.getByRole("main")).toBeVisible();
    await expect.element(question()).not.toBeInTheDocument();
  },
);

test("somebody who has chosen is never asked", async () => {
  await mountApp(phrasePath);
  await expect.element(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect.element(question()).not.toBeInTheDocument();
});

async function open(path: string, setup: AppSetup = {}) {
  const local = new Map<string, string>();
  const app = await mountApp(path, { ...setup, isNew: true, local });
  return { ...app, local };
}

function question() {
  return page.getByRole("dialog", { name: "Choose your polite word" });
}

function card(voice: keyof typeof politeWords) {
  return question().getByRole("button", {
    name: politeWords[voice].syllable.soundSpelling,
    exact: true,
  });
}

/** The words of the large line, without those behind a swipe. */
function said(): readonly string[] {
  const lines = [...document.querySelectorAll('main [data-slot="tone-syllable-text"]')];
  return lines
    .filter((word) => word.closest("[inert], button, [data-speaker=local]") === null)
    .map((word) => word.textContent.replace("-", ""));
}
