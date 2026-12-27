import { expect, test } from "vitest";
import { chosenMark } from "../src/features/landing/landing-marks.tsx";
import { noteStorage } from "../src/lib/area.ts";
import { mapStorage } from "./map-storage.ts";

/** What the page of somebody shows before the app runs: "" is the landing page, and "wait" is nothing yet. */
function firstPaint(kept: Readonly<Record<string, string>>): string | undefined {
  const local = new Map(Object.entries(kept));
  const dataset: Record<string, string> = { landing: "" };
  const storage = new Proxy(mapStorage(local), {
    ownKeys: () => [...local.keys()],
    getOwnPropertyDescriptor: () => ({ configurable: true, enumerable: true }),
  });
  const run = new Function("d", "localStorage", "document", "setTimeout", chosenMark);
  run(dataset, storage, { addEventListener: () => {} }, () => {});
  return dataset["landing"];
}

test("a second visit of somebody who chose nothing shows the landing page at once", () => {
  const local = new Map<string, string>();
  noteStorage(
    () => mapStorage(local),
    () => "one",
  );
  expect(local.size).toBe(3);
  expect(firstPaint(Object.fromEntries(local))).toBe("");
  expect(firstPaint({})).toBe("");
});

test("a device that has used an older version waits", () => {
  expect(firstPaint({ "streetthai.places.v2": "{}" })).toBe("wait");
});
