import type { ContentCatalog } from "@streetthai/content";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { placesKey } from "../src/features/topics/places.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { frozenCatalog } from "./frozen-pack.ts";
import { courseUpTo, learnedToday } from "./home-source.ts";
import { pressAtOnce } from "./screen-checks.ts";

/** Home loads the program of today late. A test doesn't wait for that. */
await Promise.all([
  import("../src/features/old-lines/day-on-home.tsx"),
  import("../src/features/old-lines/old-phrase-stage.tsx"),
]);

useAppPage("home-key-late", [1280, 800]);

test("Space on a phrase whose card is missing works from the moment that the program of today has built the page again", async () => {
  const opened = courseUpTo(frozenCatalog, "how-much");
  const content: ContentCatalog = {
    ...frozenCatalog,
    peekPhrase: (id) => (id === "takeaway" ? undefined : frozenCatalog.peekPhrase(id)),
    async getPhrase(id) {
      if (id === "takeaway") throw new TypeError("offline");
      return frozenCatalog.getPhrase(id);
    },
  };
  const drawn: Element[] = [];
  const watch = new MutationObserver(() => {
    const main = document.querySelector('main [data-settled="true"]')?.closest("main");
    if (!main || drawn.includes(main)) return;
    drawn.push(main);
    if (drawn.length === 2) pressAtOnce(" ");
  });
  watch.observe(document.body, { attributes: true, childList: true, subtree: true });
  await mountApp("/", {
    local: new Map([[placesKey, JSON.stringify({ opened, recent: opened })], learnedToday(opened)]),
    content,
  });
  await expect.poll(() => drawn).toHaveLength(2);
  watch.disconnect();
  await expect.element(page.getByRole("alert")).toBeVisible();
});
