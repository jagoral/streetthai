import { entitlementSnapshotSchema } from "@streetthai/entitlements/client";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { toSnapshotInput } from "../src/billing/entitlement-sync.ts";
import { createSessionStore } from "../src/billing/session-store.ts";
import type { DbConnection } from "../src/db/use-street-thai-db.ts";
import { where } from "../src/features/three-places/where.ts";
import { mountApp, useAppPage, type AppSetup, type MountedApp } from "./app-harness.tsx";
import { mapStorage } from "./map-storage.ts";
import { accessOf, oldPhoneOf, savesOf, type OldAppPerson } from "./old-app-copies.ts";
import { TalkPhone } from "./talk-phone.ts";
import { wholeLibrary } from "./places-device.ts";

/** The app loads these pages late. A test doesn't wait for that. */
await Promise.all([
  import("../src/features/first-visit/visit-open.tsx"),
  import("../src/features/landing/landing-here.tsx"),
  import("../src/features/today/today-open.tsx"),
  import("../src/features/one-phrase/phrase-body.tsx"),
]);

useAppPage("old-app-stories-test", [390, 844]);

const button = (name: string) => page.getByRole("button", { name });
const title = (name: string) => page.getByRole("heading", { name });
const firstDay = title("Your first day at work. Ploy sits beside you.");

interface OldPhone {
  readonly app: MountedApp;
  /** Throws when a save, or anything that the old app kept, is no longer as it was. */
  readonly expectNothingLost: () => Promise<void>;
}

/** The new app on the phone of somebody who used the old one until now. */
async function openOn(person: OldAppPerson, path: string, setup: AppSetup = {}): Promise<OldPhone> {
  const before = oldPhoneOf(person);
  const saved = savesOf(person);
  const phone = new TalkPhone();
  for (const [key, value] of before) phone.local.set(key, value);
  const { clips, signal } = phone.open();
  const app = await mountApp(path, {
    content: wholeLibrary,
    local: phone.local,
    now: new Date(`${phone.day}T19:00:00`),
    talkPhone: { clips, signal },
    isNew: true,
    saved,
    signedInAs: createSessionStore(mapStorage(before)).read(),
    ...setup,
  });
  return {
    app,
    expectNothingLost: async () => {
      expect([...(await app.stored())].toSorted()).toEqual([...saved].toSorted());
      for (const [key, value] of before) expect([key, phone.local.get(key)]).toEqual([key, value]);
    },
  };
}

/** The phone holds what it last heard about the Pass, and the server does not answer. */
function withoutAnswer(person: "pass" | "freeDays"): AppSetup {
  const heard = toSnapshotInput(entitlementSnapshotSchema.parse(accessOf(person)));
  return {
    device: (own): DbConnection => ({
      learner: own.learner,
      open: async (options) => {
        const opened = await own.open(options);
        await opened.db.reconcileEntitlement(heard, heard.checkedAt);
        return opened;
      },
    }),
    serve: (server) => {
      server.answer = () => Promise.reject(new Error("The server does not answer."));
    },
  };
}

const paidPhrase = where.phrase.replace("$id", "is-this-one-spicy");
const play = button("Play: Is this one spicy?");

beforeEach(() => delete document.documentElement.dataset["begun"]);
afterEach(() => delete document.documentElement.dataset["begun"]);

test("somebody who only saw the landing page begins with the two soups", async () => {
  const { expectNothingLost } = await openOn("somebodyNew", where.start);
  await expect.element(title("Which soup would you eat?")).toBeVisible();
  await expectNothingLost();
});

test("who left Bee halfway sees no soups, and their hello is not taught again", async () => {
  const { expectNothingLost } = await openOn("leftBeeHalfway", where.today);
  await page
    .getByRole("region", { name: /^Learn the Thai/ })
    .getByRole("button", { name: /^Start free/ })
    .click();
  await expect.element(page.getByText("Three of the four lines are new.")).toBeVisible();
  await button("Talk to Ploy").click();
  await expect.element(firstDay).toBeVisible();
  expect(page.getByText("Seen before").elements()).toHaveLength(1);
  await expectNothingLost();
});

test.each(["learned", "secondDevice"] as const)(
  "on the phone of %s everything came along, and Ploy brings only what is new",
  async (person) => {
    const { expectNothingLost } = await openOn(person, where.today);
    await expect
      .element(page.getByText(/Your 4 phrases and your 2 saved ones came along\./))
      .toBeVisible();
    await expect.element(page.getByText("One of the four lines is new.")).toBeVisible();
    await button("Talk to Ploy").click();
    await expect.element(firstDay).toBeVisible();
    await expectNothingLost();
  },
);

test.each(["pass", "freeDays"] as const)(
  "with the %s of the old app a paid phrase is open, also when the server does not answer",
  async (person) => {
    const { expectNothingLost } = await openOn(person, paidPhrase, withoutAnswer(person));
    await expect.element(play).toBeEnabled();
    await expectNothingLost();
  },
);

test("without a Pass the same phrase stays closed", async () => {
  await openOn("account", paidPhrase);
  await expect.element(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect.element(page.getByText(/Thailand Pass/).first()).toBeVisible();
  expect(play.elements()).toEqual([]);
});
