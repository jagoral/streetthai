import { expect, test } from "vitest";
import { ownerKey } from "../src/lib/area.ts";
import { ann, fakeLocks, Line, tabOf, walkTwoDevicesWithTabs } from "./exchange-walks.ts";
import { withDevices } from "./saved-walks.ts";

test("whatever becomes of the requests of two tabs on two devices, both end alike and nothing is lost", async () => {
  await expect(walkTwoDevicesWithTabs(12)).resolves.toBeUndefined();
});

test("what waits goes to the account, and the laptop shows it on the page that is open", async () => {
  await withDevices(async (phone, laptop, server) => {
    const line = new Line(server);
    const onPhone = tabOf(phone, fakeLocks(), line.from());
    const onLaptop = tabOf(laptop, fakeLocks(), line.from());
    phone.places.open({ id: "hello" });
    laptop.places.open({ id: "how-much" });
    let shown = laptop.places.read().opened;
    laptop.places.subscribe(() => (shown = laptop.places.read().opened));

    expect(await onPhone.exchange()).toBe("done");
    expect(await onLaptop.exchange()).toBe("done");
    expect(shown).toEqual(["how-much"]);
    laptop.places.refresh();

    expect(shown.toSorted()).toEqual(["hello", "how-much"]);
    expect(onLaptop.news).toEqual(["news"]);
    expect(await onLaptop.exchange({ onlyIfWaiting: true })).toBe("nothing");
  });
});

test("a tab leaves the exchange to another one, or waits for it when it must be the last", async () => {
  await withDevices(async (phone, _, server) => {
    const line = new Line(server);
    const locks = fakeLocks();
    const ask = line.from();
    const [one, other] = [tabOf(phone, locks, ask), tabOf(phone, locks, ask)];
    phone.places.open({ id: "hello" });
    expect(await Promise.all([one.exchange(), other.exchange()])).toEqual(["done", "busy"]);
    expect(await Promise.all([one.exchange(), other.exchange({ afterOthers: true })])).toEqual([
      "done",
      "done",
    ]);
  });
});

test("nothing is sent for a guest, or from the area of somebody else", async () => {
  await withDevices(async (phone, _, server) => {
    const tab = tabOf(phone, fakeLocks(), new Line(server).from());
    phone.places.open({ id: "hello" });
    phone.local.set(ownerKey, "id-of-bo");
    expect(await tab.exchange()).toBe("nobody");
    phone.local.set(ownerKey, ann.learnerId);
    tab.session.write(null);
    expect(await tab.exchange()).toBe("nobody");
    expect(server.asked).toEqual([]);
  });
});

test("a session that the server no longer knows ends here, but not one that began meanwhile", async () => {
  await withDevices(async (phone) => {
    const newer = { ...ann, token: "newer" };
    let signsInMeanwhile = true;
    const tab = tabOf(phone, fakeLocks(), async () => {
      if (signsInMeanwhile) tab.session.write(newer);
      return { kind: "ended" };
    });
    expect(await tab.exchange()).toBe("ended");
    expect(tab.session.read()).toEqual(newer);
    signsInMeanwhile = false;
    expect(await tab.exchange()).toBe("ended");
    expect(tab.session.read()).toBeNull();
  });
});

test("the last exchange before a sign-out leaves an ended session to the sign-out", async () => {
  await withDevices(async (phone) => {
    phone.places.open({ id: "hello" });
    const tab = tabOf(phone, fakeLocks(), async () => ({ kind: "ended" }));
    const before = tab.session.read();
    expect(before).not.toBeNull();
    expect(await tab.exchange({ onlyIfWaiting: true, isGoodbye: true })).toBe("ended");
    expect(tab.session.read()).toEqual(before);
  });
});

test("a whole read asks for everything once, and more than one request goes when more waits", async () => {
  await withDevices(async (phone, _, server) => {
    const tab = tabOf(phone, fakeLocks(), new Line(server).from());
    const ids = Array.from({ length: 620 }, (__, index) => `phrase-${index}`);
    for (const id of ids) phone.places.open({ id });
    await tab.exchange();
    expect(server.asked.length).toBeGreaterThan(1);
    expect(phone.isConfirmed).toBe(true);
    const before = server.asked.length;
    await tab.exchange({ isWhole: true });
    expect(server.asked.slice(before).map((text) => JSON.parse(text).since)).toEqual([null]);
  });
});
