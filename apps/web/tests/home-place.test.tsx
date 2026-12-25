import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { lastAccessKey } from "../src/billing/last-access.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { placesKey, type Places } from "../src/features/topics/places.ts";
import { framesPassed } from "./screen-checks.ts";

useAppPage("streetthai-home-place-test");

const inTaxi: Places = {
  opened: ["how-much", "use-meter"],
  recent: ["how-much", "use-meter"],
};

test("Start, a phrase and Back: Home stands at the phrase after it, also on the next visit", async () => {
  const local = new Map<string, string>();
  const { router } = await mountApp("/", { local });
  await page.getByRole("link", { name: "Start: Not spicy, please" }).click();
  await expect.element(page.getByRole("heading", { name: "Not spicy, please" })).toBeVisible();
  await router.navigate({ to: "/" });
  await expect.element(page.getByRole("link", { name: "Start: No chili, please" })).toBeVisible();
  expect(JSON.parse(local.get(placesKey) ?? "")).toEqual({
    opened: ["not-spicy"],
    recent: ["not-spicy"],
  });
});

test.each([
  { screen: "a phone", width: 390, height: 844 },
  { screen: "a desktop", width: 1280, height: 800 },
])(
  "on $screen a look back at an old phrase leaves Home where it was",
  async ({ width, height }) => {
    await page.viewport(width, height);
    const opened = ["not-spicy", "no-chili", "bottle-of-water", "delicious", "check-bill"];
    const local = new Map([[placesKey, JSON.stringify({ opened, recent: opened })]]);
    const { router } = await mountApp("/", { local });
    await expect.element(page.getByText("Iced tea and a snack")).toBeVisible();
    await router.navigate({ to: "/phrases/$id", params: { id: "not-spicy" } });
    await expect
      .poll(() => JSON.parse(local.get(placesKey) ?? ""))
      .toEqual({ opened, recent: [...opened.slice(1), "not-spicy"] });
    await router.navigate({ to: "/" });
    await expect.element(page.getByText("Iced tea and a snack")).toBeVisible();
    await expect.element(page.getByText("Breakfast at Lek's")).not.toBeInTheDocument();
  },
);

test("a phrase opened from Saved, and a locked one, leave the place alone", async () => {
  const local = new Map<string, string>();
  const { address, router } = await mountApp("/phrases/how-much?list=saved", {
    local,
    saved: ["how-much"],
  });
  await expect.element(page.getByRole("heading", { name: "How much is this?" })).toBeVisible();
  await router.navigate({ to: "/phrases/$id", params: { id: "use-meter" } });
  await expect.poll(address).toContain("/plans");
  expect(local.has(placesKey)).toBe(false);
});

test("with the Pass, Home goes on in a paid Topic", async () => {
  await mountApp("/", {
    local: new Map([[placesKey, JSON.stringify(inTaxi)]]),
    signedInAs: learner,
    serve: (server) => server.passUntil(daysAfter(40)),
  });
  await expect.element(page.getByRole("heading", { name: "In the taxi" })).toBeVisible();
});

test("when the Pass has ended or access is not known, Home goes on in the last free Topic", async () => {
  await mountApp("/", {
    local: new Map([[placesKey, JSON.stringify(inTaxi)]]),
    signedInAs: learner,
    neverAnswers: true,
  });
  await expect
    .element(page.getByRole("heading", { level: 2, name: "Iced tea and a snack" }))
    .toBeVisible();
});

test("while Home waits for the access of a Learner who had the Pass, Play and Next phrase rest", async () => {
  await page.viewport(1280, 800);
  const kept = JSON.stringify(inTaxi);
  const { audio } = await mountApp("/", {
    local: new Map([
      [placesKey, kept],
      [
        lastAccessKey,
        JSON.stringify({
          learnerId: learner.learnerId,
          paidUntil: daysAfter(20).toISOString(),
          endedAt: null,
        }),
      ],
    ]),
    signedInAs: learner,
    neverAnswers: true,
  });
  const title = page.getByRole("heading", { level: 2 });
  const before = title.element().textContent;
  await page.getByRole("button", { name: /^Play: / }).click();
  await page.getByRole("button", { name: "Next phrase" }).click();
  await userEvent.keyboard(" ");
  await framesPassed();
  expect(audio.started).toEqual([]);
  expect(title.element().textContent).toBe(before);
  expect(title.element().closest("[data-settled]")?.getAttribute("data-settled")).toBe("false");
});

test("an answer about access that comes after a touch does not change Home", async () => {
  const held = Promise.withResolvers<void>();
  await mountApp("/", {
    local: new Map([[placesKey, JSON.stringify(inTaxi)]]),
    signedInAs: learner,
    serve: (server) => {
      server.passUntil(daysAfter(40));
      const pass = server.answer;
      server.answer = () => held.promise.then(pass);
    },
  });
  const free = page.getByRole("heading", { level: 2, name: "Iced tea and a snack" });
  await expect.element(free).toBeVisible();
  await userEvent.keyboard("{Tab}");
  held.resolve();
  await page.getByRole("link", { name: /^Start: / }).hover();
  await expect.element(free).toBeVisible();
});

test("when the Pass ends while Home is open, a paid phrase leaves it, also after a touch", async () => {
  const { server } = await mountApp("/", {
    local: new Map([[placesKey, JSON.stringify(inTaxi)]]),
    signedInAs: learner,
    serve: (fake) => fake.passUntil(daysAfter(40)),
  });
  await expect.element(page.getByRole("heading", { name: "In the taxi" })).toBeVisible();
  await userEvent.keyboard("{Tab}");
  server.free(daysAfter(-1));
  document.dispatchEvent(new Event("visibilitychange"));
  await expect
    .element(page.getByRole("heading", { level: 2, name: "Iced tea and a snack" }))
    .toBeVisible();
});

test("when the Pass ends on a desktop, Previous leads back to no paid phrase", async () => {
  await page.viewport(1280, 800);
  const { server } = await mountApp("/", {
    local: new Map([[placesKey, JSON.stringify(inTaxi)]]),
    signedInAs: learner,
    serve: (fake) => fake.passUntil(daysAfter(40)),
  });
  const title = page.getByRole("main").getByRole("heading", { level: 2 });
  const previous = page.getByRole("button", { name: "Previous phrase" });
  await expect.element(page.getByText("In the taxi", { exact: true })).toBeVisible();
  const paid = title.element().textContent;
  await page.getByRole("button", { name: "Next phrase" }).click();
  await expect.element(title).not.toHaveTextContent(paid);
  await expect.element(previous).toBeVisible();
  server.free(daysAfter(-1));
  document.dispatchEvent(new Event("visibilitychange"));
  await expect.element(page.getByText("Iced tea and a snack", { exact: true })).toBeVisible();
  await previous.click();
  await expect.element(title).toHaveTextContent("How much is this?");
});

test("Back on Home from the phrase that Start opened, Start has the focus", async () => {
  const { router } = await mountApp("/");
  await page.getByRole("link", { name: "Start: Not spicy, please" }).click();
  await expect.element(page.getByRole("heading", { name: "Not spicy, please" })).toBeVisible();
  router.history.back();
  await expect.element(page.getByRole("link", { name: "Start: No chili, please" })).toHaveFocus();
});
