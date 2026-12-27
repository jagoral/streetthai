import { afterEach, beforeEach, expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import type { BillingApiClient } from "../src/billing/api-client.ts";
import type { DbConnection } from "../src/db/use-street-thai-db.ts";
import { AccountScreen } from "../src/features/settings/account-screen.tsx";
import { AccountStage } from "../src/features/settings/account-stage.tsx";
import { areaKey, createArea, ownerKey } from "../src/lib/area.ts";
import type { SharedBrowser } from "../src/lib/area-owners.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { onlyInTurn } from "../src/sync/area-record.ts";
import { mountPaths, useRidePage } from "./ball-ride-harness.tsx";
import {
  FakeBillingServer,
  FakeClock,
  clearTestDatabases,
  learner,
  openFirst,
  openTestConnection,
} from "./billing-harness.ts";
import { clickSoundsSetting } from "./fake-click-sounds.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";
import {
  expectNoHorizontalOverflow,
  expectOnTop,
  expectReadable,
  type PageSize,
} from "./screen-checks.ts";

const dbName = "streetthai-shared-account-test";
const connections: DbConnection[] = [];

const openAll = () => window.localStorage;

useRidePage();

beforeEach(() => clearTestDatabases(dbName));

afterEach(async () => {
  for (const connection of connections.splice(0)) await (await connection.open()).db.close();
  await clearTestDatabases(dbName);
  localStorage.clear();
});

test.each([
  ["a phone", [390, 844], "phone"],
  ["a narrow phone", [320, 640], "phone"],
  ["a laptop", [1280, 800], "device"],
] as const)(
  "on %s the account page says what a sign-out and a deletion leave",
  async (_, size, device) => {
    await openAccount(size, true);
    const signOut = page.getByRole("button", { name: "Sign out" });
    await expect
      .element(signOut)
      .toHaveAccessibleDescription(
        `After you sign out, the app starts empty on this ${device}. Your phrases and your progress come back when you sign in again. You enter your name, your country and your food choices again.`,
      );
    const words = document.body.textContent;
    expect(words).toContain(
      `To remove it, open Settings there and choose “Remove progress from this ${device}”. If you do not see it there, delete the website data of StreetThai in the browser.`,
    );
    expect(words).not.toContain(`stay on this ${device}`);
    for (const start of [/^After you sign out/, /^When we delete your account/]) {
      expectNoHorizontalOverflow(page.getByText(start).element());
    }
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(size[0]);
    expectReadable(document.body);
  },
);

test.each([
  ["a phone", [390, 844]],
  ["a laptop", [1280, 800]],
] as const)("on %s both are whole in the dark with text at 200%%", async (_, size) => {
  document.documentElement.classList.add("dark");
  onTestFinished(async () => {
    document.documentElement.classList.remove("dark");
    await resetZoom();
  });
  await openAccount(size, true);
  await zoomText(2);
  for (const start of [/^After you sign out/, /^When we delete your account/]) {
    const sentence = page.getByText(start);
    sentence.element().scrollIntoView({ block: "nearest" });
    expectNoHorizontalOverflow(sentence.element());
    await expectOnTop(sentence);
  }
  const title = page.getByText("Delete Account & Data").element().getBoundingClientRect();
  expect(title.width, "the row is not squeezed").toBeGreaterThan(150);
  expectReadable(document.body);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(size[0]);
});

test.each([
  ["a phone", [390, 844], "phone"],
  ["a laptop", [1280, 800], "device"],
] as const)("on %s nothing is said before the switch", async (_, size, device) => {
  await openAccount(size, false);
  await expect
    .element(page.getByRole("button", { name: "Sign out" }))
    .not.toHaveAccessibleDescription();
  const words = document.body.textContent;
  expect(words).toContain(`Your saved phrases and your progress stay on this ${device}.`);
  expect(words).not.toContain("a copy of your progress");
});

test("the sign-out that the words describe leaves the area", async () => {
  const { loaded } = await openAccount([390, 844], true);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect.poll(() => loaded).toEqual(["/"]);
  expect(localStorage.getItem(ownerKey)).toBe(learner.learnerId);
  expect(localStorage.getItem(areaKey)).toBe("area-next:");
});

async function openAccount([width, height]: PageSize, isShared: boolean) {
  await page.viewport(width, height);
  const connection = openTestConnection(dbName);
  connections.push(connection);
  await openFirst(connection);
  const loaded: (string | undefined)[] = [];
  const { api } = new FakeBillingServer(learner);
  const billingApi: BillingApiClient = isShared
    ? { ...api, sharedBrowser: sharedBrowser(loaded) }
    : api;
  const parts = { connection, billingApi, clock: new FakeClock() };
  mountPaths({
    initialPath: "/settings/account",
    routes: [
      {
        path: "/settings/account",
        component: () =>
          width < 1024 ? (
            <AccountScreen {...parts} />
          ) : (
            <AccountStage
              {...parts}
              memory={createStageMemory()}
              clickSoundsSetting={clickSoundsSetting()}
            />
          ),
      },
    ],
  });
  await expect.element(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  return { loaded };
}

function sharedBrowser(loaded: (string | undefined)[]): SharedBrowser {
  return {
    area: createArea(openAll),
    openAll,
    inTurn: onlyInTurn("shared-account-test"),
    newName: () => "next",
    loadAnew: (address) => void loaded.push(address),
  };
}
