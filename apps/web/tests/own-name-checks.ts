import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { conversationKey } from "../src/features/conversation/conversation-store.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { countryLibrary as content } from "./own-country-library.ts";
import type { PageSize } from "./screen-checks.ts";

/** What the card of the name shows in a window of one size. A file has one size, because each change can stop the page. */
export function testOwnName(size: PageSize): void {
  useAppPage(`own-name-${size[0]}`, size);

  test.each(["Walter", "Christopher-James", "ธนา", "דוד", "李小龙"])(
    "the card says %s, without a tone and without Thai to show",
    async (name) => {
      const app = await mountApp("/phrases/my-name-sam", { content, local: named(name) });
      await expect
        .element(page.getByRole("heading", { name: new RegExp(`^My name's ${name}\\.?$`, "u") }))
        .toBeVisible();
      await expect.poll(() => ownWords().length).toBeGreaterThan(0);
      for (const word of ownWords()) {
        expect(word.textContent).toBe(name);
        const line = word.closest('[data-slot="tone-syllables"]');
        expect(line?.querySelectorAll("[data-tone]")).toHaveLength(3);
        const text = word.querySelector("bdi, [dir]");
        expect(text?.scrollWidth).toBeLessThanOrEqual((text?.clientWidth ?? 0) + 1);
        expect(getComputedStyle(word.querySelector("svg") ?? word).visibility).toBe("hidden");
      }
      expect(document.body.textContent).not.toMatch(/My name's Sam|ชื่อแซม/u);
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(size[0]);
      expect(document.title).not.toContain(name);
      await expect.element(page.getByText("Show to a local")).not.toBeInTheDocument();
      await page.getByRole("button", { name: /^Play/u }).first().click();
      await expect.poll(() => app.audio.started.at(-1)).toMatch(/#quiet=/u);
      expect(app.address()).toBe("/phrases/my-name-sam");
    },
  );

  test.each(["", "Wolfeschlegelsteinhausenbergerdorff"])(
    "a Learner without a name that fits meets Sam and one line that says what to do: %s",
    async (name) => {
      document.documentElement.dataset["own"] = "";
      const app = await mountApp("/phrases/my-name-sam", { content, local: named(name) });
      await expect
        .element(page.getByRole("heading", { name: /^My name's Sam\.?$/u }))
        .toBeVisible();
      await expect.element(page.getByText(hint)).toBeVisible();
      expect(document.documentElement.dataset["own"]).toBeUndefined();
      await app.router.navigate({ to: "/phrases/$id", params: { id: "nice-to-meet-you" } });
      await expect.element(page.getByText(hint)).not.toBeInTheDocument();
    },
  );
}

export function named(name: string): Map<string, string> {
  return new Map([[conversationKey, JSON.stringify({ name })]]);
}

const hint = "Say your own name in place of Sam.";

/** The large line has its words beside those of the replies. */
function ownWords(): readonly HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(".tone-syllable[data-own]")].filter(
    (word) => word.getClientRects().length > 0,
  );
}
