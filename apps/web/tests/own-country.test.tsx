import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { conversationKey } from "../src/features/conversation/conversation-store.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { countryLibrary as content } from "./own-country-library.ts";

useAppPage("own-country");

test("the page of the UK says and plays the country of the Learner, at the same address", async () => {
  const app = await mountApp("/phrases/from-uk", { content, local: chosen("from-canada") });
  await expect.element(page.getByRole("heading", { name: "I'm from Canada" })).toBeVisible();
  await expect.element(page.getByText("To name another country")).toBeVisible();
  expect(app.address()).toBe("/phrases/from-uk");
  await page.getByRole("button", { name: /^Play/u }).first().click();
  await expect.poll(() => app.audio.started.at(-1)).toContain("from-canada");
  expect(document.body.textContent).not.toContain("the UK");
});

test("the saved phrases, the list of the Topic and the end of the Countries say the same country", async () => {
  const app = await mountApp("/saved", {
    content,
    saved: ["from-uk"],
    local: chosen("from-canada"),
  });
  await expect.element(page.getByText("I'm from Canada")).toBeVisible();
  await app.router.navigate({ to: "/topics/$id", params: { id: "introducing-yourself" } });
  await expect.element(page.getByText("I'm from Canada")).toBeVisible();
  await app.router.navigate({ to: "/phrases/words/$id", params: { id: "countries" } });
  await expect.element(page.getByRole("link", { name: /I'm from Canada/u })).toBeVisible();
});

const hint = "Say your own country in place of the UK.";

test("a Learner who chose no country meets the example", async () => {
  await mountApp("/phrases/from-uk", { content });
  await expect.element(page.getByRole("heading", { name: "I'm from the UK" })).toBeVisible();
  await expect.element(page.getByText("Not from the UK?")).toBeVisible();
  await expect.element(page.getByText(hint)).not.toBeInTheDocument();
});

test.each([
  [360, 640],
  [1280, 800],
] as const)(
  "at %i x %i a country without a recording is told so, and its name makes no Thai",
  async (width, height) => {
    await page.viewport(width, height);
    const local = new Map([
      [conversationKey, JSON.stringify({ country: "another", ownCountry: "Atlantis" })],
    ]);
    const app = await mountApp("/phrases/from-uk", { content, local });
    await expect.element(page.getByText(hint)).toBeVisible();
    await expect.element(page.getByText("To name another country")).toBeVisible();
    expect(document.body.textContent).not.toContain("Not from the UK?");
    expect(document.body.textContent).not.toContain("Atlantis");
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
    await app.router.navigate({ to: "/phrases/$id", params: { id: "nice-to-meet-you" } });
    await expect.element(page.getByText(hint)).not.toBeInTheDocument();
    expect(app.address()).toBe("/phrases/nice-to-meet-you");
  },
);

test("a choice made now shows on the card as soon as the Learner leaves the conversation", async () => {
  const local = new Map<string, string>();
  const app = await mountApp("/settings/help", { content, local });
  local.set(conversationKey, JSON.stringify({ country: "from-spain" }));
  await app.router.navigate({ to: "/phrases/$id", params: { id: "from-uk" } });
  await expect.element(page.getByRole("heading", { name: "I'm from Spain" })).toBeVisible();
});

test.each([
  ["from-canada", "I'm from Canada"],
  ["another", "I'm from the UK"],
])(
  "what the page hid for %s is there again once the app knows the country",
  async (country, title) => {
    document.documentElement.dataset["own"] = "";
    await mountApp("/phrases/from-uk", { content, local: chosen(country) });
    await expect.element(page.getByRole("heading", { name: title })).toBeVisible();
    expect(document.documentElement.dataset["own"]).toBeUndefined();
  },
);

function chosen(country: string): Map<string, string> {
  return new Map([[conversationKey, JSON.stringify({ country })]]);
}
