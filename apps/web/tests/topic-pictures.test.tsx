import { createContentCatalog, libraryFrom } from "@streetthai/content";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { channelsOf, paintedAt } from "./painted-picture.ts";
import { settle } from "./screen-checks.ts";
import { topicOf } from "./topic-library.ts";

const content = createContentCatalog(
  "internal",
  libraryFrom([
    topicOf({ id: "greetings", access: "free", scenes: { meet: ["how-much", "takeaway"] } }),
    topicOf({ id: "not-drawn", access: "free", scenes: { pay: ["pay-cash"] } }),
    topicOf({ id: "shopping", access: "pass", scenes: { stall: ["pay-by-card"] } }),
  ]),
);

useAppPage("topic-pictures-test", [390, 844]);

test("the browser paints the file in the colours of the theme", async () => {
  await open("/topics/greetings");
  const [picture] = pictures();
  if (picture === undefined) throw new Error("the Topic has no picture");
  for (const theme of ["light", "dark"]) {
    document.documentElement.classList.toggle("dark", theme === "dark");
    await settle(page.getByRole("main").element());
    const ground = getComputedStyle(document.documentElement).getPropertyValue("--picture-blue");
    expect(await paintedAt(picture, 0.15, 0.2)).toEqual(channelsOf(ground));
  }
});

async function open(path: string) {
  const app = await mountApp(path, { content });
  await expect.element(page.getByRole("main")).toBeVisible();
  await expect.poll(() => pictures().length).toBeGreaterThan(0);
  return app;
}

function pictures(): readonly Element[] {
  return [...document.querySelectorAll('[data-slot="topic-picture"]')];
}
