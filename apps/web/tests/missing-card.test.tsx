import { createContentCatalog, libraryFrom } from "@streetthai/content";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { placesKey, type Places } from "../src/features/topics/places.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { frozenCatalog, frozenPacks } from "./frozen-pack.ts";
import { courseUpTo, learnedToday } from "./home-source.ts";
import { framesPassed, saidAfterSound } from "./screen-checks.ts";

useAppPage("streetthai-missing-card-test", [1280, 800]);

test("Play on Home says when the card of a paid phrase does not load, and plays it once it does", async () => {
  const network = { isOffline: true };
  const place = placeAt("less-spicy");
  const { audio, local } = await mountOnHome(network, place);
  await expect
    .element(page.getByRole("heading", { level: 2, name: "Add a fried egg, please." }))
    .toBeVisible();
  await userEvent.keyboard(" ");
  await expect.element(page.getByRole("alert")).toBeVisible();
  expect(audio.started).toEqual([]);
  expect(JSON.parse(local.get(placesKey) ?? "")).toEqual(place);

  network.isOffline = false;
  await userEvent.keyboard(" ");
  await expect.poll(() => audio.started).toHaveLength(1);
  await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
});

const lastFree = placeAt("stop-here");
const firstPaid = page.getByRole("heading", { level: 2, name: "A bit less spicy, please." });
const play = page.getByRole("button", { name: /^Play: / });
const next = page.getByRole("button", { name: "Next phrase" });

test("Next phrase, then Space while its card is missing, plays it once it loads and does not stop it", async () => {
  const network = { isOffline: true };
  const { audio } = await mountOnHome(network, lastFree);
  await expect.element(firstPaid).toBeVisible();
  await next.click();
  await userEvent.keyboard(" ");
  await expect.element(page.getByRole("alert")).toBeVisible();
  network.isOffline = false;
  await userEvent.keyboard(" ");
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  await framesPassed();
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  expect(audio.started).toHaveLength(1);
});

test("a screen reader hears the name of a phrase whose card does not load, and keeps it while Play loads it", async () => {
  const network = { isOffline: true };
  const { audio } = await mountOnHome(network, lastFree);
  await expect.element(firstPaid).toBeVisible();
  await next.click();
  await expect.poll(saidAfterSound).toMatch(/^Phrase 2 of \d+: /);
  const said = saidAfterSound();
  network.isOffline = false;
  await userEvent.keyboard(" ");
  await expect.poll(() => audio.started).toHaveLength(1);
  expect(saidAfterSound()).toBe(said);
});

test("Next phrase after a Play that failed plays, and does not stop at once", async () => {
  const network = { isOffline: true };
  const { audio } = await mountOnHome(network, lastFree);
  await expect.element(firstPaid).toBeVisible();
  await userEvent.keyboard(" ");
  await expect.element(page.getByRole("alert")).toBeVisible();
  network.isOffline = false;
  await next.click();
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  await framesPassed();
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  expect(audio.started).toHaveLength(1);
});

test("Space after a click on Next phrase plays or stops, and does not go on again", async () => {
  await mountOnHome({ isOffline: false }, placeAt("how-much"));
  await page.getByRole("button", { name: "Next phrase" }).click();
  const title = page.getByRole("heading", { level: 2, name: "Less sweet, please." });
  await expect.element(title).toBeVisible();
  await userEvent.keyboard(" ");
  await expect
    .element(page.getByRole("button", { name: "Play: Less sweet, please." }))
    .toHaveAttribute("aria-pressed", "false");
  await expect.element(title).toBeVisible();
});

/** The place of a Learner who has gone through the course up to `id`. */
function placeAt(id: string): Places {
  const opened = courseUpTo(frozenCatalog, id);
  return { opened, recent: opened };
}

interface Network {
  isOffline: boolean;
}

/** Home on a desktop of a Learner with the Pass. Only free packs load while the network is offline. */
async function mountOnHome(network: Network, place: Places) {
  const local = new Map([[placesKey, JSON.stringify(place)], learnedToday(place.opened)]);
  const content = createContentCatalog("internal", {
    loadOrderLines: async () => [],
    loadVerbLines: async () => [],
    index: libraryFrom(frozenPacks).index,
    entries: frozenPacks.map((pack) => ({
      id: pack.id,
      load: async () => {
        if (network.isOffline && pack.topic?.access === "pass") throw new TypeError("offline");
        return pack;
      },
    })),
  });
  const app = await mountApp("/", {
    local,
    content,
    signedInAs: learner,
    serve: (server) => server.passUntil(daysAfter(40)),
  });
  return { ...app, local };
}
