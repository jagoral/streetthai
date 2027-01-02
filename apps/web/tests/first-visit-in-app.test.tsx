import { afterEach, beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { firstVisitKey } from "../src/features/first-visit/first-visit-key.ts";
import { startVisit } from "../src/features/first-visit/visit-run.ts";
import { talkRecordKey } from "../src/features/talk-page/talk-record-key.ts";
import { where } from "../src/features/three-places/where.ts";
import { beforeLearning, isLearnedIn } from "../src/lib/area-owners.ts";
import { mountApp, useAppPage, type AppSetup, type MountedApp } from "./app-harness.tsx";
import { mapStorage } from "./map-storage.ts";
import { wholeLibrary } from "./places-device.ts";
import { TalkPhone } from "./talk-phone.ts";
import { fromOldApp, heldFirstVisit, openToday } from "./today-phone.ts";

/** The app loads these pages late. A test doesn't wait for that. */
await Promise.all([
  import("../src/features/first-visit/visit-open.tsx"),
  import("../src/features/today/today-open.tsx"),
  import("../src/features/talk-page/talk-open.tsx"),
]);

useAppPage("first-visit-in-app-test", [390, 844]);

const button = (name: string | RegExp) => page.getByRole("button", { name });
const title = (name: string) => page.getByRole("heading", { name });
const state = () => document.querySelector<HTMLElement>('[data-slot="today"]')?.dataset["state"];
const soups = () => document.querySelector('[data-visit-screen="soups"]');

async function openStart(phone = new TalkPhone(), setup: AppSetup = {}): Promise<MountedApp> {
  const { clips, signal } = phone.open();
  return mountApp(where.start, {
    content: wholeLibrary,
    local: phone.local,
    now: new Date(`${phone.day}T19:00:00`),
    talkPhone: { clips, signal },
    isNew: true,
    ...setup,
  });
}

beforeEach(() => delete document.documentElement.dataset["begun"]);
afterEach(() => delete document.documentElement.dataset["begun"]);

test("the two soups come from the server, and a tap on one leads on with its voice", async () => {
  const phone = new TalkPhone();
  const app = await openStart(phone, { isFromServer: true });
  await expect.element(title("Which soup would you eat?")).toBeVisible();
  await expect.poll(() => app.audio.loaded.length).toBeGreaterThan(0);
  expect([app.audio.started, app.audio.prepared]).toEqual([[], []]);
  await button("Spicy soup").click();
  await expect.element(title("That means “spicy”.")).toBeVisible();
  expect(app.audio.started[0]).toBe(app.audio.prepared.at(-1));
  expect(soups()).toBeNull();
  expect(phone.open().firstVisit.read()).toMatchObject({ soup: "spicy", step: "your-word" });
});

test("rule 15: a soup is not learning, so nobody is asked about it after a sign-in", async () => {
  const phone = new TalkPhone();
  await openStart(phone);
  await button("Soup that is not spicy").click();
  await expect.element(title("That means “not spicy”.")).toBeVisible();
  expect(beforeLearning.has(firstVisitKey)).toBe(true);
  expect(isLearnedIn(mapStorage(phone.local), "")).toBe(false);
});

test("the two soups say that the sound is off", async () => {
  const phone = new TalkPhone();
  phone.open().switches.soundOff.set(true);
  await openStart(phone);
  await expect.element(button("Sound off")).toBeVisible();
  expect(soups()).not.toBeNull();
});

test("who tapped a soup on a new phone and then signs in finds what they know", async () => {
  const phone = fromOldApp(["hello", "and-you"]);
  phone.open().firstVisit.save({ ...startVisit("spicy", phone.day), step: "her-order" });
  await openToday(phone);
  await expect.element(page.getByText(/Your 2 phrases came along/)).toBeVisible();
  await button("Talk to Ploy").click();
  await expect.element(title("Your first day at work. Ploy sits beside you.")).toBeVisible();
  await expect.element(page.getByText("You know it").first()).toBeVisible();
  expect(phone.open().firstVisit.read()).toMatchObject({ from: "old-app" });
});

test("after a reload the same screen stands there, and not the soups", async () => {
  const phone = new TalkPhone();
  phone.open().firstVisit.save({ ...startVisit("spicy", phone.day), step: "her-order" });
  await openStart(phone, { isNew: false, hasNoWord: true, isFromServer: true });
  await expect.element(title("Which soup does she want?")).toBeVisible();
  expect(soups()).toBeNull();
});

test("the cross leads to Today, and its button back to the next line", async () => {
  const phone = new TalkPhone();
  phone.open().firstVisit.save({
    ...startVisit("spicy", phone.day),
    step: "falls-or-rises",
    linesReady: ["hello", "there-yet#1"],
  });
  const app = await openToday(phone);
  await expect.element(title("Ploy is still at lunch.")).toBeVisible();
  await button("Go on").click();
  await expect.element(button(/It goes up/)).toBeVisible();
  expect(app.address()).toBe(where.start);
  await button("Leave the talk").click();
  await expect.poll(state).toBe("first-visit-left");
  expect(app.address()).toBe(where.today);
});

test("rule 16: somebody from the old app never sees the soups, and keeps what they had", async () => {
  const phrases = wholeLibrary.phrases.map(({ id }) => id).slice(0, 38);
  const phone = fromOldApp(phrases);
  const saved = phrases.slice(0, 6);
  const before = new Map(phone.local);
  const app = await openToday(phone, where.today, { saved });
  await expect
    .element(page.getByText(/Your 38 phrases and your 6 saved ones came along/))
    .toBeVisible();
  await button("Where is everything now?").click();
  await expect.element(page.getByText(/your 6 saved ones, and the checks/)).toBeVisible();
  await button("All right").click();
  await button("Talk to Ploy").click();
  await expect.element(title("Your first day at work. Ploy sits beside you.")).toBeVisible();
  expect(soups()).toBeNull();
  expect([...(await app.stored())].toSorted()).toEqual([...saved].toSorted());
  for (const [key, value] of before) expect(phone.local.get(key)).toBe(value);
});

test("after the visit Today has the six lines, the banana, and Evening 2 behind its button", async () => {
  const phone = await heldFirstVisit();
  const app = await openToday(phone);
  await expect.element(title("Done for now.")).toBeVisible();
  await button("Play: Hello!").click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  await button("And you understood 5 more").click();
  await expect.element(title("You understood these")).toBeVisible();
  await expect.poll(() => page.getByRole("dialog").getByRole("button").elements().length).toBe(6);
  await button("All right").click();
  await expect.element(page.getByRole("link", { name: /Now in My days/ })).toBeVisible();
  await button("One more talk now").click();
  await expect.poll(app.address).toBe(where.talk);
  expect(JSON.parse(phone.local.get(talkRecordKey) ?? "{}")).toMatchObject({
    visit: { evening: 2 },
  });
});

test("on the next day the visit is forgotten, and Evening 2 stands there", async () => {
  const phone = await heldFirstVisit();
  phone.day = "2027-01-03";
  await openToday(phone);
  await expect.poll(state).toBe("before");
  expect(phone.local.has(firstVisitKey)).toBe(false);
});

test("who held their first talk already is not asked about soups again", async () => {
  const phone = await heldFirstVisit();
  const app = await openStart(phone, { isNew: false });
  await expect.poll(state).toBe("first-visit-done");
  expect(app.address()).toBe(where.today);
});
