import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mountApp, useAppPage, type AppSetup, type MountedApp } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import {
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  settle,
} from "./screen-checks.ts";
import { libraryIsThere } from "./library-there.ts";

await libraryIsThere();

const content = createContentCatalog("user-testing", committedLibrary);

const withPass: AppSetup = {
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};

useAppPage("help-in-time-test", [390, 844]);

describe("the Topic about help", () => {
  test("without a Pass the free phrases for an emergency stand over the story and play in place", async () => {
    const { audio } = await open("/topics/health");
    await expect.element(heading("Call for help")).toBeVisible();
    await expect.element(page.getByText("These phrases are free.")).toBeVisible();
    const row = page.getByRole("button", { name: /^Play: Please help me!/ });
    await expect.element(row).toBeVisible();
    expect(row.element().getBoundingClientRect().bottom).toBeLessThan(700);
    await row.click();
    expect(audio.started).toHaveLength(1);
    for (const name of [
      "Please call an ambulance!",
      "Please take me to hospital.",
      "Please call the police!",
    ])
      await expect.element(page.getByRole("button", { name: `Play: ${name}` })).toBeInTheDocument();
    await settle(document.body);
    expectNoHorizontalOverflow(document.body);
    expectReadable(document.body);
    expectTargets(document.body);
  });

  test("with a Pass they stand there too, and nothing says that they are free", async () => {
    await open("/topics/health", withPass);
    await expect.element(heading("Call for help")).toBeVisible();
    await expect.element(page.getByText("These phrases are free.")).not.toBeInTheDocument();
  });

  test("no other Topic has them", async () => {
    await open("/topics/first-days");
    await expect.element(heading("First days")).toBeVisible();
    await expect.element(heading("Call for help")).not.toBeInTheDocument();
  });

  test("on a laptop a click opens one and plays it", async () => {
    await page.viewport(1280, 800);
    const app = await open("/topics/health");
    await page.getByRole("link", { name: "Please call an ambulance!" }).click();
    await expect.poll(app.address).toBe("/phrases/call-an-ambulance");
    await expect.poll(() => app.audio.started.length).toBe(1);
  });
});

test.each(["/", "/phrases", "/topics/health"])(
  "%s loads the sound of the free phrases that call for help, for a time without a signal",
  async (path) => {
    const { audio } = await open(path);
    const wanted = await Promise.all(
      ["help-me", "call-an-ambulance", "to-hospital", "call-the-police"].map(
        async (id) => (await content.getPhrase(id))?.lines.male.clip?.url,
      ),
    );
    expect(wanted).not.toContain(undefined);
    await expect.poll(() => audio.loaded).toEqual(expect.arrayContaining(wanted));
  },
);

describe.each([390, 1280])("the field on Phrases at %i px", (width) => {
  test("finds the free phrase first, and Back leads to what was found", async () => {
    await page.viewport(width, 844);
    const app = await open("/phrases");
    await field().fill("help");
    const phrase = page.getByRole("link", { name: /^Please help me!, First days/ });
    await expect.element(phrase).toBeVisible();
    expect(document.querySelector("main section h2")?.textContent).toBe("Phrases");
    await phrase.click();
    await expect.poll(app.address).toBe("/phrases/help-me?list=phrases");
    await page
      .getByRole("link", {
        name: width === 1280 ? "Back to your search" : "Back to Phrases",
        exact: true,
      })
      .click();
    await expect.poll(app.address).toBe("/phrases");
    await expect.element(field()).toHaveValue("help");
    await expect.element(phrase).toHaveFocus();
    await page.getByRole("button", { name: "Clear" }).click();
    await expect.element(page.getByRole("link", { name: /^First days/ })).toBeVisible();
  });
});

test("after another tab Phrases shows all Topics again", async () => {
  await open("/phrases");
  await field().fill("help");
  await expect.element(page.getByRole("link", { name: /^Please help me!/ })).toBeVisible();
  await page.getByRole("link", { name: "Learn" }).click();
  await page.getByRole("link", { name: "Phrases" }).click();
  await expect.element(field()).toHaveValue("");
});

test("on a laptop Down goes from the field through the results, and Escape leads back to it", async () => {
  await page.viewport(1280, 800);
  const app = await open("/phrases");
  await field().fill("ambulance");
  await userEvent.keyboard("{ArrowDown}");
  await expect
    .element(page.getByRole("link", { name: /^Please call an ambulance!/ }))
    .toHaveFocus();
  expect(app.address()).toBe("/phrases");
  await userEvent.keyboard("{Escape}");
  await expect.element(field()).toHaveFocus();
});

function open(path: string, setup: AppSetup = {}): Promise<MountedApp> {
  return mountApp(path, { content, ...setup });
}

function field() {
  return page.getByRole("searchbox");
}

function heading(name: string) {
  return page.getByRole("heading", { name, exact: true });
}
