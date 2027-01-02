import { expect, onTestFinished, test } from "vitest";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { wholeLibrary } from "./places-device.ts";
import { daysBefore, TalkPhone } from "./talk-phone.ts";

useAppPage("today-loads-ahead-test", [390, 844]);

/** All that *Today* itself waits for, so that the test does not wait for a cold start of it. */
await Promise.all([
  import("../src/features/today/today-open.tsx"),
  import("../src/features/talk-page/daily-talk.ts"),
  wholeLibrary.loadTalkLines([]),
  wholeLibrary.loadLists(),
]);

/** The code files that this page asks for from now on. `today-phone.ts` loads the talk for its tests, so it is not used here. */
function filesAskedFor(): readonly string[] {
  const names: string[] = [];
  const observer = new PerformanceObserver((list) => {
    names.push(...list.getEntries().map(({ name }) => name));
  });
  observer.observe({ type: "resource" });
  onTestFinished(() => observer.disconnect());
  return names;
}

test("the talk is asked for while Today is read, before anybody taps Start", async () => {
  const phone = new TalkPhone();
  phone.finished(3);
  phone.hadTalk(daysBefore(phone.day, 1), 3);
  const { clips, signal } = phone.open();
  const files = filesAskedFor();
  await mountApp("/new", {
    content: wholeLibrary,
    local: phone.local,
    now: new Date(`${phone.day}T19:00:00`),
    talkPhone: { clips, signal },
  });
  await expect
    .poll(() => files.some((name) => name.includes("/talk-page/talk-open.tsx")))
    .toBe(true);
});
