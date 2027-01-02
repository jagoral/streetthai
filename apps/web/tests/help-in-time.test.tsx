import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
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

function open(path: string, setup: AppSetup = {}): Promise<MountedApp> {
  return mountApp(path, { content, ...setup });
}

function heading(name: string) {
  return page.getByRole("heading", { name, exact: true });
}
