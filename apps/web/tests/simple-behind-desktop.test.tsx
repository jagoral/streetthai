import { createContentCatalog, libraryFrom } from "@streetthai/content";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { placesKey } from "../src/features/topics/places.ts";
import { mountApp, useAppPage, type AppSetup } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { topicOf } from "./topic-library.ts";

const content = createContentCatalog(
  "internal",
  libraryFrom([
    topicOf({
      id: "greetings",
      access: "free",
      scenes: { meet: ["how-much", "takeaway", "delicious"] },
      fullerVersions: { takeaway: "delicious" },
    }),
    topicOf({ id: "first-days", access: "free", scenes: { pay: ["pay-cash"] } }),
    topicOf({
      id: "shopping",
      access: "pass",
      scenes: { stall: ["split-bill", "pay-by-card"] },
      fullerVersions: { "pay-by-card": "how-much" },
    }),
  ]),
);
const withPass: AppSetup = {
  content,
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};
const backToSimple = page.getByRole("link", { name: "Back to How much is this?" });

useAppPage("simple-behind-desktop-test", [1280, 800]);

test.each(["Escape", "the arrow"])(
  "from another Topic, %s leads back to the simple phrase beside its own Topic",
  async (way) => {
    const app = await mountApp("/phrases/pay-by-card?simple=how-much", withPass);
    await expect.element(heading("The Topic shopping")).toBeVisible();
    await expect.element(backToSimple).toBeVisible();
    await goBack(way);
    await expect.poll(app.address).toBe("/phrases/how-much");
    await expect.element(heading("How much is this?")).toBeVisible();
    await expect.element(heading("The Topic greetings")).toBeVisible();
    await expect.element(link("Back to The Topic greetings")).toBeVisible();
  },
);

test.each(["Escape", "the arrow"])(
  "from Saved, %s leads back to the simple phrase with Saved beside it again",
  async (way) => {
    const app = await mountApp("/phrases/pay-by-card?list=saved&simple=how-much", {
      ...withPass,
      saved: ["pay-cash", "how-much"],
    });
    await expect.element(heading("The Topic shopping")).toBeVisible();
    expect(heading("Saved").query()).toBeNull();
    await expect.element(backToSimple).toBeVisible();
    await goBack(way);
    await expect.poll(app.address).toBe("/phrases/how-much?list=saved");
    await expect.element(heading("Saved")).toBeVisible();
    await expect.element(link("How much is this?, open")).toBeVisible();
  },
);

test("after the Pass was bought, Back still leads to the simple phrase beside Saved", async () => {
  const app = await mountApp("/phrases/pay-by-card?list=saved&simple=how-much", {
    content,
    saved: ["pay-cash", "how-much"],
    signedInAs: learner,
    serve: (server) => server.free(),
  });
  await expect.poll(app.address).toContain("/plans?phrase=pay-by-card");
  await page.getByRole("checkbox").click();
  await page.getByRole("button", { name: /^Get the Pass/ }).click();
  await expect.poll(() => app.paddle.opened).toHaveLength(1);
  app.server.passUntil(daysAfter(90));
  app.paddle.emit("checkout.completed", "checkout.closed");
  await page.getByRole("button", { name: "Done" }).click();
  await expect.element(backToSimple).toBeVisible();
  await expect.element(heading("The Topic shopping")).toBeVisible();
  await backToSimple.click();
  await expect.poll(app.address).toBe("/phrases/how-much?list=saved");
  await expect.element(heading("Saved")).toBeVisible();
});

test("the offer of a fresh page goes back to the simple phrase, and shows the Topics until then", async () => {
  const app = await mountApp("/plans?phrase=pay-by-card&list=saved&simple=how-much", {
    content,
    saved: ["how-much"],
  });
  await expect.element(link("The Topic shopping, 2 phrases, locked, open")).toBeVisible();
  expect(heading("Saved").query()).toBeNull();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect.poll(app.address).toBe("/phrases/how-much?list=saved");
  await expect.element(heading("Saved")).toBeVisible();
});

test("in the same Topic, Back leads to the simple phrase too", async () => {
  const app = await mountApp("/phrases/takeaway?simple=delicious", { content });
  await expect.element(heading("The Topic greetings")).toBeVisible();
  await page.getByRole("link", { name: /^Back to/ }).click();
  await expect.poll(app.address).toBe("/phrases/delicious");
});

test("the Word Set that opened the simple phrase stays on its way back", async () => {
  const app = await mountApp(
    "/phrases/pay-by-card?set=numbers&from=topic&simple=how-much",
    withPass,
  );
  await backToSimple.click();
  await expect.poll(app.address).toBe("/phrases/how-much?set=numbers&from=topic");
});

test("another row ends the way back to the simple phrase", async () => {
  const app = await mountApp("/phrases/pay-by-card?simple=how-much", withPass);
  await expect.element(backToSimple).toBeVisible();
  await userEvent.keyboard("{ArrowUp}");
  await expect.poll(app.address).toBe("/phrases/split-bill");
  await expect.element(link("Back to The Topic shopping")).toBeVisible();
});

test("a phrase that is no fuller version of the named one goes back to its own Topic", async () => {
  await mountApp("/phrases/pay-cash?simple=how-much", { content });
  await expect.element(link("Back to The Topic first-days")).toBeVisible();
});

test("a fuller version that needs no Pass leaves the offer with its way back", async () => {
  const app = await mountApp("/plans?phrase=takeaway&list=saved&simple=delicious", { content });
  await expect.poll(app.address).toBe("/phrases/takeaway?list=saved&simple=delicious");
});

test("a fuller version leaves the place on Home at the simple phrase", async () => {
  const local = new Map<string, string>();
  await mountApp("/phrases/pay-by-card?simple=how-much", { ...withPass, local });
  await backToSimple.click();
  await expect.element(link("Back to The Topic greetings")).toBeVisible();
  await expect
    .poll(() => JSON.parse(local.get(placesKey) ?? "{}"))
    .toMatchObject({ opened: { greetings: "how-much" }, topicId: "greetings" });
  expect(local.get(placesKey)).not.toContain("pay-by-card");
});

async function goBack(way: string): Promise<void> {
  if (way === "Escape") await userEvent.keyboard("{Escape}");
  else await backToSimple.click();
}

function heading(name: string) {
  return page.getByRole("heading", { name, exact: true });
}

function link(name: string) {
  return page.getByRole("link", { name, exact: true });
}
