import { afterEach, beforeEach, expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import type { BillingApiClient } from "../src/billing/api-client.ts";
import type { DbConnection } from "../src/db/use-street-thai-db.ts";
import { AccountScreen } from "../src/features/settings/account-screen.tsx";
import { AccountStage } from "../src/features/settings/account-stage.tsx";
import { areaKey, createArea, ownerKey } from "../src/lib/area.ts";
import type { SharedBrowser } from "../src/lib/area-owners.ts";
import { holdPayment, isPaying } from "../src/lib/payment-hold.ts";
import { forgetSignOut, readSignOut } from "../src/lib/signed-out.ts";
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
  forgetSignOut();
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
        `After you sign out, the app starts empty. Your phrases, progress and pass come back when you sign in again. You may have to enter your name, country, work and food choices again. If the app cannot send everything first, it tells you and keeps your progress here, hidden.`,
      );
    const words = document.body.textContent;
    expect(words).toContain(
      `After the deletion, choose “Remove progress from this ${device}” in Settings there, or delete the website data of StreetThai in the browser. We answer within one month.`,
    );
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
] as const)("on %s it says when the saved phrases cannot be read", async (_, size, device) => {
  await openAccount(size, true, {}, true);
  const words = document.body.textContent;
  expect(words).toContain(
    `This ${device} cannot read your saved phrases right now, so nothing is sent to your account.`,
  );
  expect(words).not.toContain("are in your account");
});

test("the sign-out that the words describe sends what is left, and then leaves the area", async () => {
  const { loaded } = await openAccount([390, 844], true);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect.poll(() => loaded).toEqual(["sent from here", "/"]);
  expect(localStorage.getItem(ownerKey)).toBe(learner.learnerId);
  expect(localStorage.getItem(areaKey)).toBe("area-next:");
});

test.each([
  ["a phone", [390, 844]],
  ["a laptop", [1280, 800]],
] as const)(
  "on %s a sign-out leads to no other page before the app loads anew",
  async (_, size) => {
    const { loaded, session } = await openAccount(size, true);
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect.poll(() => loaded.at(-1)).toBe("/");
    await expect.poll(() => session.read()).toBeNull();
    await expect.element(page.getByRole("button", { name: /^Sign/ })).not.toBeInTheDocument();
    await expect.element(page.getByText("another page")).not.toBeInTheDocument();
  },
);

const refusesToWrite = () => Promise.reject(new Error("the storage is full"));

test("a sign-out that the browser refuses to write says that they are still signed in", async () => {
  const { loaded, session } = await openAccount([390, 844], true, {
    inTurn: refusesToWrite,
  });
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect
    .element(page.getByRole("alert"))
    .toHaveTextContent("Signing out did not work, so you are still signed in. Please try again.");
  expect(session.read()?.email).toBe(learner.email);
  expect(loaded).not.toContain("/");
});

test.each<[string, () => Promise<boolean>]>([
  ["all", async () => true],
  ["some", async () => false],
  ["some", () => Promise.reject(new Error("no answer"))],
])("the empty area hears that %s was sent", async (said, sendLast) => {
  const { loaded } = await openAccount([390, 844], true, { sendLast });
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect.poll(() => loaded).toEqual(["/"]);
  expect(readSignOut("area-next:")).toBe(said);
});

test("while the app cannot send, a sign-out empties nothing", async () => {
  const { loaded, session } = await openAccount([390, 844], true, { sendLast: undefined });
  const signOut = page.getByRole("button", { name: "Sign out" });
  await signOut.click();
  await expect.poll(() => session.read()).toBeNull();
  expect(loaded).toEqual([]);
  expect(localStorage.getItem(areaKey)).toBeNull();
});

test("the button says that it is signing out, and a second tap does nothing", async () => {
  const { promise, resolve } = Promise.withResolvers<boolean>();
  let asked = 0;
  const sendLast = () => {
    asked += 1;
    return promise;
  };
  const { loaded } = await openAccount([390, 844], true, { sendLast });
  await page.getByRole("button", { name: "Sign out" }).click();
  const busy = page.getByRole("button", { name: "Signing out..." });
  await expect.element(busy).toHaveAttribute("aria-busy", "true");
  await busy.click();
  resolve(true);
  await expect.poll(() => loaded).toEqual(["/"]);
  expect(asked).toBe(1);
});

test.each([
  ["a phone", [390, 844]],
  ["a laptop", [1280, 800]],
] as const)(
  "on %s a sign-out waits while a payment is open in another tab, and says so",
  async (_, size) => {
    const { loaded, session } = await openAccount(size, false);
    const closeTab = await payInAnotherTab();
    const signOut = page.getByRole("button", { name: "Sign out" });
    await signOut.click();
    const problem = page.getByRole("alert");
    await expect
      .element(problem)
      .toHaveTextContent(
        "A payment is open in another tab. Finish it or close it first, and then sign out here.",
      );
    await expectOnTop(problem);
    expectReadable(document.body);
    expect(session.read()).toEqual(learner);

    closeTab();
    await expect.poll(() => isPaying()).toBe(false);
    await signOut.click();
    await expect.poll(() => session.read()).toBeNull();
    expect(loaded).toEqual([]);
  },
);

test("a sign-out that empties the device waits too, before it sends or loads anything", async () => {
  const { loaded, session } = await openAccount([390, 844], true);
  const closeTab = await payInAnotherTab();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect.element(page.getByRole("alert")).toBeVisible();
  expect(loaded).toEqual([]);
  expect(localStorage.getItem(areaKey)).toBeNull();
  expect(session.read()).toEqual(learner);
  closeTab();
});

/** A page of its own that holds the payment and never ends it, as in a tab that crashes. */
async function payInAnotherTab(): Promise<() => void> {
  const tab = document.createElement("iframe");
  document.body.append(tab);
  onTestFinished(() => tab.remove());
  holdPayment(() => tab.contentWindow?.navigator.locks ?? navigator.locks);
  await expect.poll(() => isPaying()).toBe(true);
  return () => tab.remove();
}

async function openAccount(
  [width, height]: PageSize,
  isShared: boolean,
  change: Partial<SharedBrowser> = {},
  cannotReadSaved = false,
) {
  await page.viewport(width, height);
  const connection = openTestConnection(dbName);
  connections.push(connection);
  await openFirst(connection);
  const loaded: (string | undefined)[] = [];
  const { api } = new FakeBillingServer(learner);
  const billingApi: BillingApiClient = isShared
    ? { ...api, sharedBrowser: { ...sharedBrowser(loaded), ...change } }
    : api;
  const parts = { connection, billingApi, clock: new FakeClock(), cannotReadSaved };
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
      { path: "/settings", component: () => <p>another page</p> },
    ],
  });
  await expect.element(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  return { loaded, session: api.session };
}

function sharedBrowser(loaded: (string | undefined)[]): SharedBrowser {
  return {
    area: createArea(openAll),
    openAll,
    inTurn: onlyInTurn("shared-account-test"),
    newName: () => "next",
    loadAnew: (address) => void loaded.push(address),
    async sendLast() {
      loaded.push(`sent from ${localStorage.getItem(areaKey) ?? "here"}`);
      return true;
    },
  };
}
