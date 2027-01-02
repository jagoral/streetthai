import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { learnNextKey } from "../src/features/lines/learn-next.ts";
import { talkRecordKey } from "../src/features/talk-page/talk-record-key.ts";
import { talkLengthKey } from "../src/features/today/talk-length.ts";
import type { TodayName } from "../src/features/today/today-state.ts";
import { useAppPage, type MountedApp } from "./app-harness.tsx";
import { wholeLibrary } from "./places-device.ts";
import type { TalkPhone } from "./talk-phone.ts";
import { openToday, phoneBefore, phones } from "./today-phone.ts";

useAppPage("today-page-test", [390, 844]);

const button = (name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const today = () => document.querySelector<HTMLElement>('[data-slot="today"]');
const state = () => today()?.dataset["state"];

const start = () => document.querySelector<HTMLButtonElement>('[data-slot="today-start"]');
const isWaiting = () => start()?.ariaDisabled;

const names: readonly TodayName[] = [
  "new",
  "from-old-app",
  "first-visit-left",
  "first-visit-done",
  "before",
  "big-talk-soon",
  "big-talk-ready",
  "left",
  "done",
  "done-whole-talk",
  "done-errand",
  "long-away",
  "no-signal",
  "story-missing",
  "all-told",
];

async function isOpen(name: TodayName): Promise<MountedApp> {
  const app = await openToday(await phones[name]());
  await expect.poll(state).toBe(name);
  return app;
}

/** Taps Start while the words of the talks are still on their way. */
async function tapTooEarly(phone: TalkPhone) {
  const { promise: words, resolve: letRead } = Promise.withResolvers<void>();
  const app = await openToday(phone, "/new", {
    content: {
      ...wholeLibrary,
      loadTalkLines: async (ids) => {
        await words;
        return wholeLibrary.loadTalkLines(ids);
      },
    },
  });
  await expect.poll(() => start()?.textContent).toMatch(/^Start/);
  await expect.poll(() => today()?.querySelector('[data-slot="first-picture"]')).not.toBeNull();
  expect(isWaiting()).toBe("true");
  start()?.click();
  return { app, letRead };
}

test.each(names)("the page shows the state %s", async (name) => {
  await isOpen(name);
  expect(document.querySelectorAll("h1")).toHaveLength(1);
});

const lengthOf = (name: string) => page.getByRole("radio", { name, exact: true });

test("a length is only chosen, one button starts the talk with it, and the next talk has it, too", async () => {
  const phone = phoneBefore({ evening: 4 });
  const app = await openToday(phone);
  await expect.element(page.getByRole("group", { name: "How long do you have?" })).toBeVisible();
  await expect.element(lengthOf("3 minutes")).toBeChecked();
  await lengthOf("1 minute").click();
  expect(app.address()).toBe("/new");
  await expect.element(lengthOf("1 minute")).toBeChecked();
  await userEvent.keyboard("{Enter}");
  await expect.poll(app.address).toBe("/new/talk");
  expect(phone.local.get(talkLengthKey)).toBe("1");
  expect(JSON.parse(phone.local.get(talkRecordKey) ?? "{}")).toMatchObject({
    visit: { minutes: 1, evening: 4 },
  });
  await button("Leave the talk").click();
  await expect.poll(state).toBe("left");
  expect(app.address()).toBe("/new");
  await button("Begin again").click();
  await expect.poll(app.address).toBe("/new/talk");
  expect(JSON.parse(phone.local.get(talkRecordKey) ?? "{}")).toMatchObject({
    visit: { minutes: 1, evening: 4 },
  });
});

const pictureOf = (name: string) => page.getByRole("img", { name, exact: true });
const thingsOnTail = () => document.querySelectorAll('[data-part="hung-bag"]').length;
const thingsOnFloor = () => document.querySelectorAll('[data-part="on-floor"]').length;
const moths = () => document.querySelectorAll('[data-part="moth"]').length;

test("after Evening 4 the empty bag hangs on the gecko's tail, and his line is about it", async () => {
  await isOpen("done");
  await expect.poll(thingsOnTail).toBe(1);
  expect(moths()).toBe(0);
  await expect.element(pictureOf("The gecko has an empty bag on his tail.")).toBeVisible();
  expect(today()?.textContent).toContain("I am not a hook.");
  await expect.poll(thingsOnFloor).toBe(1);
  expect(today()?.textContent).toContain("The tortoise is on its way to look. Don’t wait up.");
});

test("before Evening 5 the tortoise is back and tells nothing", async () => {
  await openToday(phoneBefore({ evening: 5 }));
  await expect.poll(thingsOnFloor).toBe(1);
  expect(today()?.textContent).toContain("The tortoise has seen it. It isn’t saying.");
});

test("without a signal the cat sleeps on the router, also before the Evening of the tortoise", async () => {
  const phone = phoneBefore({ evening: 5 });
  phone.hasSignal = false;
  await openToday(phone);
  await expect.poll(state).toBe("story-missing");
  await expect.element(pictureOf("The cat is asleep on the router.")).toBeVisible();
  await expect.poll(thingsOnFloor).toBe(1);
  expect([thingsOnTail(), today()?.textContent.includes("tortoise")]).toEqual([0, false]);
});

test.each([1, 30])(
  "after %i days away a moth lives in the bag before Evening 5",
  async (daysAway) => {
    await openToday(phoneBefore({ evening: 5, daysAway }));
    await expect.poll(moths).toBe(1);
    await expect.element(pictureOf("A moth lives in the bag on the gecko's tail.")).toBeVisible();
  },
);

test.each([4, 6])(
  "before Evening %i nothing hangs on his tail, and no tortoise comes",
  async (evening) => {
    await openToday(phoneBefore({ evening }));
    await expect.poll(() => today()?.ariaBusy).toBe("false");
    expect([thingsOnTail(), thingsOnFloor()]).toEqual([0, 0]);
  },
);

test("the picture does the same as the large button", async () => {
  const app = await isOpen("left");
  today()?.querySelector<HTMLButtonElement>('[data-slot="today-picture"]')?.click();
  await expect.poll(app.address).toBe("/new/talk");
});

test("Back after a talk does not open the talk again", async () => {
  const app = await openToday(phoneBefore({ evening: 4 }), "/new", { before: ["/new/days"] });
  await button("Start the talk").click();
  await expect.poll(app.address).toBe("/new/talk");
  await button("Leave the talk").click();
  await expect.poll(state).toBe("left");
  app.router.history.back();
  await expect.poll(app.address).not.toBe("/new/talk");
});

test("who opens the address of the talk without one comes to Today", async () => {
  const app = await openToday(phoneBefore({ evening: 4 }), "/new/talk");
  await expect.poll(state).toBe("before");
  expect(app.address()).toBe("/new");
});

test("the picture of today opens that day, and the way back leads to Today", async () => {
  const app = await isOpen("done");
  await page.getByRole("link", { name: /Now in My days$/ }).click();
  await expect.poll(app.address).toMatch(/^\/new\/days\/told#2027-01-02/);
  await page.getByRole("link", { name: "Back to Today" }).click();
  await expect.poll(state).toBe("done");
});

test("after a whole talk the way leads to it in My days", async () => {
  const app = await isOpen("done-whole-talk");
  await page.getByRole("link", { name: "See it in My days" }).click();
  await expect.poll(app.address).toMatch(/^\/new\/days\/held#2027-01-02\.lunch-with-ploy/);
});

test("the errand plays its line, and Show holds it out", async () => {
  const { audio } = await isOpen("done-errand");
  await button("Play: Not spicy, please.").click();
  await expect.poll(() => audio.started.length).toBe(1);
  await button("Show in Thai: Not spicy, please.").click();
  await expect.element(page.getByRole("dialog")).toBeVisible();
});

test("the page opens as the server sent it, without an error", async () => {
  await openToday(await phones.before(), "/new", { isFromServer: true });
  await expect.poll(state).toBe("before");
});

test("a tap on Start before the phone has read its data begins the talk once it has", async () => {
  const { app, letRead } = await tapTooEarly(phoneBefore({ evening: 4 }));
  expect(app.address()).toBe("/new");
  letRead();
  await expect.poll(app.address).toBe("/new/talk");
});

test("the same tap begins no second talk on a day that had one", async () => {
  const { app, letRead } = await tapTooEarly(await phones.done());
  letRead();
  await expect.element(button("One more talk now")).toBeVisible();
  expect(isWaiting()).toBe("false");
  expect(app.address()).toBe("/new");
});

test("whoever taps nothing before the phone has read its data stays on Today", async () => {
  const app = await openToday(phoneBefore({ evening: 4 }));
  await expect.poll(isWaiting).toBe("false");
  expect(start()?.textContent).toContain("Start the talk");
  expect(app.address()).toBe("/new");
});

test("the talk of today brings the line that the Learner chose with “Learn it next”", async () => {
  const phone = phoneBefore({ evening: 4 });
  phone.local.set(learnNextKey, JSON.stringify({ taken: ["wifi-password"] }));
  const app = await openToday(phone);
  await button("Start the talk").click();
  await expect.poll(app.address).toBe("/new/talk");
  await expect.element(button("Leave the talk")).toBeVisible();
  expect(phone.local.get(talkRecordKey)).toContain("wifi-password");
});

test("after a long time one minute is chosen, which nothing keeps, and another tap on Start comes along", async () => {
  const phone = await phones["long-away"]();
  const app = await openToday(phone);
  await expect.element(lengthOf("1 minute")).toBeChecked();
  expect(phone.local.has(talkLengthKey)).toBe(false);
  document
    .querySelector<HTMLInputElement>('[data-slot="talk-length"] label:last-child input')
    ?.click();
  start()?.click();
  start()?.click();
  await expect.poll(app.address).toBe("/new/talk");
  expect(JSON.parse(phone.local.get(talkRecordKey) ?? "{}")).toMatchObject({
    visit: { minutes: 6, evening: 8 },
  });
});

test("Enter starts the talk while nothing else has the focus", async () => {
  const app = await isOpen("before");
  await userEvent.keyboard("{Enter}");
  await expect.poll(app.address).toBe("/new/talk");
});

test("the button that one sees gets the tap, in the very moment in which it can be pressed", async () => {
  const app = await openToday(phoneBefore({ evening: 4 }));
  const tapped = new Promise<HTMLButtonElement>((resolve) => {
    const look = () => {
      const large = start();
      if (large === null || large.ariaDisabled === "true") return;
      watching.disconnect();
      large.click();
      resolve(large);
    };
    const watching = new MutationObserver(look);
    watching.observe(document.body, { subtree: true, childList: true, attributes: true });
    look();
  });
  expect(await tapped).toBeInstanceOf(HTMLButtonElement);
  await expect.poll(app.address).toBe("/new/talk");
});

test("the lines behind the one of today stand in a sheet, each with its use", async () => {
  await isOpen("done-errand");
  await button(/^\d+ more lines?$/).click();
  await expect
    .element(page.getByRole("dialog", { name: "You practised these today" }))
    .toBeVisible();
  await expect.poll(() => page.getByRole("dialog").getByText(/^If /).elements().length).not.toBe(0);
});
