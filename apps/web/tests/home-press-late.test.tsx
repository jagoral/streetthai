import type { ContentCatalog } from "@streetthai/content";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { placesKey } from "../src/features/topics/places.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { frozenCatalog } from "./frozen-pack.ts";
import { courseUpTo, learnedToday } from "./home-source.ts";
import { framesPassed } from "./screen-checks.ts";

useAppPage("home-press-late", [1280, 800]);

test("a press on Play that waits for its card is kept when the program of today comes", async () => {
  const opened = courseUpTo(frozenCatalog, "how-much");
  const card = Promise.withResolvers<undefined>();
  let isHere = false;
  const content: ContentCatalog = {
    ...frozenCatalog,
    peekPhrase: (id) => (id === "takeaway" && !isHere ? undefined : frozenCatalog.peekPhrase(id)),
    async getPhrase(id) {
      if (id === "takeaway") await card.promise;
      return frozenCatalog.getPhrase(id);
    },
  };
  let early: Element | undefined;
  const watch = new MutationObserver(() => {
    const main = document.querySelector('main [data-settled="true"]')?.closest("main");
    const play = main?.querySelector<HTMLElement>('button[aria-label^="Play: "]');
    if (early !== undefined || !main || !play) return;
    early = main;
    play.click();
  });
  watch.observe(document.body, { attributes: true, childList: true, subtree: true });
  const { audio } = await mountApp("/", {
    local: new Map([[placesKey, JSON.stringify({ opened, recent: opened })], learnedToday(opened)]),
    content,
  });
  await expect.poll(() => early).toBeDefined();
  watch.disconnect();
  await import("../src/features/old-lines/day-on-home.tsx");
  await import("../src/features/old-lines/old-phrase-stage.tsx");
  await framesPassed();
  expect(early?.isConnected).toBe(true);
  isHere = true;
  card.resolve(undefined);
  await expect.poll(() => audio.started).toHaveLength(1);
  audio.finish();
  await expect.poll(() => early?.isConnected).toBe(false);
  await expect
    .element(
      page.getByRole("heading", { level: 2, name: "I'll take it to go, please", exact: true }),
    )
    .toBeVisible();
});
