import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { boxOf } from "./screen-checks.ts";
import { useTalkPage } from "./talk-harness.tsx";
import { OpenTalk } from "./talk-page-harness.tsx";
import { walkTo } from "./talk-walker.ts";

useTalkPage();

test.each([
  ["a small phone", [360, 640]],
  ["a phone", [390, 844]],
  ["a laptop", [1440, 900]],
] as const)("on %s most of the bucket is in sight while somebody speaks of it", async (_, size) => {
  await page.viewport(size[0], size[1]);
  const talk = new OpenTalk({ evening: 20 });
  await talk.start(3);
  await walkTo(talk, (words) => words.includes("Would you like some ice, too?"));
  const bucket = () => talk.container.querySelector('[data-part="bucket"]');
  await expect.poll(bucket, { interval: 4 }).not.toBeNull();
  const [thing, place, card] = [
    bucket(),
    talk.container.querySelector("[data-slot=place]"),
    talk.container.querySelector("[data-slot=speaker-card]"),
  ].map((part) => boxOf(part ?? document.body));
  if (thing === undefined || place === undefined || card === undefined) throw new Error("no page");
  const bottom = card.left >= place.right ? place.bottom : card.top;
  expect(bottom - Math.max(thing.top, place.top)).toBeGreaterThan(thing.height / 2);
  expect(thing.left).toBeGreaterThanOrEqual(place.left);
  expect(thing.right).toBeLessThanOrEqual(place.right);
});
