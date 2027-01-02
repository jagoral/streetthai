import { momentNow } from "@streetthai/talk";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { expectNoHorizontalOverflow, expectTargets, expectWordsWhole } from "./screen-checks.ts";
import { nameOf, OpenTalk } from "./talk-page-harness.tsx";
import { useTalkPage } from "./talk-harness.tsx";
import { walkToTheEnd, waysOn, wordsOfScreen } from "./talk-walker.ts";
import { forceText } from "./zoom-text.ts";

useTalkPage();

/** The picture goes on behind its edges, because the camera moves over it. Everything else has to fit. */
function expectWholeScreen({ container }: OpenTalk): void {
  for (const part of container.querySelectorAll(
    '[data-slot="talk-middle"], [data-slot="talk-foot"], [data-slot="talk-bar"]',
  )) {
    expectNoHorizontalOverflow(part);
    expectWordsWhole(part);
    expectTargets(part);
  }
}

test.each([
  { width: 360, height: 640, text: 1 },
  { width: 390, height: 844, text: 2 },
  { width: 320, height: 568, text: 1.3 },
  { width: 1440, height: 900, text: 1 },
])("every screen fits on $width x $height with text of $text", async ({ width, height, text }) => {
  await page.viewport(width, height);
  forceText(text);
  for (const evening of [2, 4, 8, 17]) {
    const talk = new OpenTalk({ evening });
    await talk.until(() => talk.buttons().length > 2);
    expectWholeScreen(talk);
    await talk.start(3);
    const seen = await walkToTheEnd(talk, undefined, () => {
      expectWholeScreen(talk);
      const feet = [...talk.container.querySelectorAll('[data-slot="talk-foot"]')];
      const below = feet.filter((one) => one.getBoundingClientRect().bottom > innerHeight + 1);
      expect(below).toEqual([]);
    });
    expect(seen.length).toBeGreaterThan(6);
    talk.close();
  }
});

test("on a laptop a whole evening runs with the keyboard alone, and the focus stays in the talk", async () => {
  await page.viewport(1440, 900);
  const talk = new OpenTalk({ evening: 4 });
  await talk.until(() => talk.buttons().length > 2);
  const keys: string[] = [];
  const press = async (key: string) => {
    keys.push(key);
    await userEvent.keyboard(key);
    await talk.settle();
  };
  await press("{Enter}");
  for (let screen = 0; screen < 40; screen += 1) {
    const moment = momentNow(talk.talk.store.read());
    if (moment?.kind === "done") break;
    expect(talk.container.contains(document.activeElement)).toBe(true);
    const [first] = waysOn(talk).map(nameOf);
    if (first?.startsWith("Speak")) {
      if (screen === 0) await press("h");
      await userEvent.keyboard("{ >}");
      talk.pass(4000);
      await press("{/ }");
    } else {
      await press(moment?.kind === "story" || moment?.kind === "line" ? "{Enter}" : "1");
    }
  }
  expect(wordsOfScreen(talk)).toContain("Done for now.");
  expect(talk.results[0]).toBe("like-it-a-lot unsure");
  expect(new Set(keys)).toEqual(new Set(["{Enter}", "h", "{/ }", "1"]));
  await press("{Escape}");
  expect(talk.leaves).toBe(1);
});
