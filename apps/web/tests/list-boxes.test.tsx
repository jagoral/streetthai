import { phrasePlaces } from "@streetthai/content/phrase-places";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage, type MountedApp } from "./app-harness.tsx";
import { mountPlaces, wholeLibrary, withPass } from "./places-device.ts";
import { expectNoHorizontalOverflow, settle } from "./screen-checks.ts";
import { forceText, resetText } from "./zoom-text.ts";

useAppPage("list-boxes-test", [390, 844]);

const talked = { learned: ["hello", "thank-you", "how-much"], taught: ["pay-by-scan"] };

const lists = [
  where.phrases,
  ...phrasePlaces
    .filter(({ id }) => id !== "words")
    .map(({ id }) => where.place.replace("$id", id)),
  where.practise,
  where.lines,
  where.phrase.replace("$id", "how-much"),
  ...wholeLibrary.topics.map(({ id }) => where.topic.replace("$id", id)),
  "/phrases/words",
  ...["numbers", "colours"].map((id) => `/phrases/words/${id}`),
];

test.each([
  ["with the Pass", 320, 568, 2, withPass],
  ["with the Pass", 360, 640, 1, withPass],
  ["without the Pass", 320, 568, 2, {}],
  ["without the Pass", 390, 844, 1, {}],
] as const)(
  "%s no row of any list reaches out of its box at %i x %i with text at %f",
  async (_, width, height, scale, access) => {
    await page.viewport(width, height);
    forceText(scale);
    onTestFinished(resetText);
    const app = await mountPlaces(where.phrases, { ...access, ...talked });
    for (const href of lists) {
      await open(app, href);
      expectRowsInside(href);
    }
    await open(app, where.phrases);
    await page.getByRole("searchbox").fill("water");
    await expect
      .element(page.getByRole("button", { name: /^Play: .*water/ }).first())
      .toBeInTheDocument();
    await settle(document.body);
    expectRowsInside("the search");
  },
  20_000,
);

async function open({ router, address }: MountedApp, href: string): Promise<void> {
  await router.navigate({ href });
  await expect.poll(address).toBe(href);
  await expect.element(page.getByRole("heading", { level: 1 }).first()).toBeInTheDocument();
  await settle(document.body);
}

/** The dishes of a place are the one list that scrolls sideways, and the next phrase waits beside the page. */
function expectRowsInside(href: string): void {
  const rows = [
    ...document.querySelectorAll(
      'main ul:not([data-slot="dish-strip"]), main [data-slot="other-row"]',
    ),
  ].filter((one) => one.closest(".left-full, .right-full") === null);
  expect([href, rows.length > 0]).toEqual([href, true]);
  for (const row of rows) expectNoHorizontalOverflow(row);
  const tooFull = rows
    .flatMap((row) => row.parentElement ?? [])
    .filter((part) => part.scrollWidth > part.clientWidth);
  expect([href, tooFull]).toEqual([href, []]);
}
