import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import {
  conversationKey,
  placeKey,
  talkedKey,
} from "../src/features/about-you/conversation-store.ts";
import { highPoliteNoteKey } from "../src/features/learner/high-polite-note.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { phrase } from "./one-phrase-page.ts";
import { countryLibrary as content } from "./own-country-library.ts";
import { mountPlaces } from "./places-device.ts";

useAppPage("one-phrase-own-words-test", [360, 640]);

const inQuestion = "In a question, kâ becomes ká.";
const sayCountry = "Say your own country in place of the UK.";
const sayName = "Say your own name in place of Sam.";

test("the page of the UK says and plays the country of the Learner, at the same address", async () => {
  const app = await mountApp(phrase("from-uk"), {
    content,
    local: told({ country: "from-canada" }),
  });
  await expect.element(heading("I'm from Canada.")).toBeVisible();
  await expect.element(page.getByText("To name another country")).toBeVisible();
  expect(app.address()).toBe(phrase("from-uk"));
  await page.getByRole("button", { name: "Play: I'm from Canada.", exact: true }).click();
  await expect.poll(() => app.audio.started.at(-1)).toContain("from-canada");
  expect(document.body.textContent).not.toContain("the UK");
});

test("who told no country meets the example, and a country without a recording is told what to do", async () => {
  const app = await mountApp(phrase("from-uk"), { content });
  await expect.element(heading("I'm from the UK.")).toBeVisible();
  await expect.element(page.getByText("Not from the UK?")).toBeVisible();
  await expect.element(page.getByText(sayCountry)).not.toBeInTheDocument();
  await app.close();
  const local = told({ country: "another", ownCountry: "Atlantis" });
  await mountApp(phrase("from-uk"), { content, local });
  await expect.element(page.getByText(sayCountry)).toBeVisible();
  expect(document.body.textContent).not.toMatch(/Atlantis|Not from the UK/);
});

test("the card of the name says the name of the Learner, and the browser never calls the page so", async () => {
  await mountApp(phrase("my-name-sam"), { content, local: told({ name: "Walter" }) });
  await expect.element(heading("My name's Walter.")).toBeVisible();
  expect(document.title).not.toContain("Walter");
  expect(document.body.textContent).not.toContain("My name's Sam");
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth);
});

test.each(["", "Wolfeschlegelsteinhausenbergerdorff"])(
  "without a name that fits, the card says Sam and what to do: “%s”",
  async (name) => {
    await mountApp(phrase("my-name-sam"), { content, local: told({ name }) });
    await expect.element(heading("My name's Sam.")).toBeVisible();
    await expect.element(page.getByText(sayName)).toBeVisible();
  },
);

test.each([
  ["from-canada", "I'm from Canada."],
  ["another", "I'm from the UK."],
])(
  "what the page hid for %s is there again once the app knows the country",
  async (country, title) => {
    document.documentElement.dataset["own"] = "";
    await mountApp(phrase("from-uk"), { content, local: told({ country }) });
    await expect.element(heading(title)).toBeVisible();
    expect(document.documentElement.dataset["own"]).toBeUndefined();
  },
);

test("the first phrase that ends in ká says why, once, and no other one does", async () => {
  const local = woman();
  const app = await mountPlaces(phrase("whats-your-name"), { local });
  await expect.element(page.getByText(inQuestion)).toBeVisible();
  await expect.poll(() => local.has(highPoliteNoteKey)).toBe(true);
  await app.router.navigate({ to: phrase("and-you") });
  await expect.element(heading("And you?")).toBeVisible();
  await expect.element(page.getByText(inQuestion)).not.toBeInTheDocument();
  await app.close();
  await mountPlaces(phrase("whats-your-name"), { local });
  await expect.element(heading("What's your name?")).toBeVisible();
  await expect.element(page.getByText(inQuestion)).not.toBeInTheDocument();
});

test.each([
  ["says kráp", "whats-your-name", new Map([[politeWordKey, "krap"]])],
  ["reads a phrase that ends in kâ", "thank-you", woman()],
  ["said all lines to Bee", "whats-your-name", woman([[talkedKey, "lines"]])],
  ["left Bee after the question", "whats-your-name", woman([[placeKey, "learn name"]])],
])("whoever %s does not read why", async (_, id, local) => {
  await mountPlaces(phrase(id), { local });
  await expect.element(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect.element(page.getByText(inQuestion)).not.toBeInTheDocument();
  expect(local.has(highPoliteNoteKey)).toBe(false);
});

test("whoever left Bee before the question reads it", async () => {
  await mountPlaces(phrase("whats-your-name"), { local: woman([[placeKey, "learn own-name"]]) });
  await expect.element(page.getByText(inQuestion)).toBeVisible();
});

test("a shared link to a phrase asks for the polite word first, and one that is chosen stays", async () => {
  const app = await mountPlaces(phrase("whats-your-name"), { hasNoWord: true });
  const question = page.getByRole("dialog");
  await expect.element(question).toBeVisible();
  await question
    .getByRole("radio", { name: /kâ/ })
    .or(question.getByRole("button", { name: /kâ/ }))
    .first()
    .click();
  await expect.element(question).not.toBeInTheDocument();
  await expect.element(heading("What's your name?")).toBeVisible();
  expect(app.address()).toBe(phrase("whats-your-name"));
});

function told(choices: Readonly<Record<string, string>>): Map<string, string> {
  return new Map([[conversationKey, JSON.stringify(choices)]]);
}

function woman(more: readonly (readonly [string, string])[] = []): Map<string, string> {
  return new Map([[politeWordKey, "ka"], ...more]);
}

function heading(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}
