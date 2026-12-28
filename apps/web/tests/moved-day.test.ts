import { expect, test } from "vitest";
import { metDaysKey, type Offer } from "../src/features/old-lines/met-days.ts";
import { Device, today } from "./area-walks.ts";
import { ProgressServer } from "./progress-server.ts";

/** What a later version of the app leaves on a device, in which the end of a day can move and a day can be empty. */
function choose(device: Device, offer: Omit<Offer, "day" | "passed">) {
  const kept = { last: today, lines: [["hello", { days: 1, last: today }]] };
  device.storage.setItem(
    metDaysKey,
    JSON.stringify({ ...kept, offer: { day: today, passed: [], ...offer } }),
  );
}

/** The names of the two devices, in both orders, because the smaller one decides when nothing else does. */
test.each([
  ["a", "b"],
  ["b", "a"],
])(
  "an end that has moved stays on both devices, %s and %s, also after more exchanges",
  (one, other) => {
    const server = new ProgressServer();
    const [phone, laptop] = [new Device(one), new Device(other)];
    choose(phone, { lines: ["hello"], until: "stop-here", moved: 1 });
    choose(laptop, { lines: ["hello"], until: "pay-cash" });
    for (const device of [laptop, phone, laptop, phone, laptop]) device.exchange(server);
    for (const device of [phone, laptop])
      expect(device.view().offer).toMatchObject({ until: "stop-here", moved: 1 });
  },
);

test.each([
  ["a", "b"],
  ["b", "a"],
])("a day without old phrases on %s gives way to one with them on %s", (one, other) => {
  const server = new ProgressServer();
  const [phone, laptop] = [new Device(one), new Device(other)];
  choose(phone, { lines: [], until: "pay-cash" });
  choose(laptop, { lines: ["hello"], until: "stop-here" });
  for (const device of [phone, laptop, phone, laptop]) device.exchange(server);
  for (const device of [phone, laptop])
    expect(device.view().offer).toMatchObject({ lines: ["hello"], until: "stop-here" });
});
