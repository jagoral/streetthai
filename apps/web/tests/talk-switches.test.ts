import { expect, test } from "vitest";
import { createTalkSwitches } from "../src/features/daily-talk/talk-switches.ts";
import { isOfFirstArea } from "../src/lib/area.ts";
import { mapStorage } from "./map-storage.ts";

test("the switches of the sheet belong to the device, whoever uses it", () => {
  const kept = new Map<string, string>();
  const switches = createTalkSwitches(() => mapStorage(kept));
  for (const one of Object.values(switches)) one.set(true);
  expect(kept.size).toBe(4);
  expect([...kept.keys()].filter(isOfFirstArea)).toEqual([]);
});
