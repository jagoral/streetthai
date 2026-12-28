import { newDeviceRecord, nextRequest, receiveAnswer } from "@streetthai/progress";
import { expect, test } from "vitest";
import { createSessionStore } from "../src/billing/session-store.ts";
import {
  areaKey,
  createArea,
  endedKey,
  offeredToKey,
  ownerKey,
  removedKey,
  storageBehind,
  vouch,
} from "../src/lib/area.ts";
import { createLeftProgress } from "../src/sync/left-progress.ts";
import { mapStorage } from "./map-storage.ts";
import { ProgressServer } from "./progress-server.ts";

const places = "streetthai.places.v2";
const twoOpened = JSON.stringify({ opened: ["hello", "sorry"], topics: {}, recent: [] });
const ann = { learnerId: "id-of-ann", email: "ann@example.com", token: "t" };

const today = "2026-12-27";
const fresh = newDeviceRecord("now");
const request = nextRequest(fresh);
const sent = receiveAnswer(
  fresh,
  request.entries,
  new ProgressServer().answer(request, today),
  today,
);

/** A browser whose current area is an empty one, with these other areas and whose they are. */
function browserWith(
  areas: Readonly<Record<string, Readonly<Record<string, string>>>>,
  now = sent,
  isAnswered = true,
) {
  const all = mapStorage();
  for (const [prefix, keys] of Object.entries(areas))
    for (const [name, value] of Object.entries(keys)) all.setItem(prefix + name, value);
  all.setItem(areaKey, "area-now:");
  if (isAnswered) vouch(storageBehind(all, "area-now:"), ann.token);
  const session = createSessionStore();
  const openAll = () => all;
  const { look } = createLeftProgress(
    {
      area: createArea(openAll),
      openAll,
      inTurn: (work) => work(),
      newName: () => "new",
      loadAnew: () => {},
    },
    session,
    { look: async () => ({ kept: now, now }) },
    async () => ({ kept: now, now }),
  );
  return { look, session };
}

const areas = {
  "area-ended:": { [ownerKey]: "id-of-ben", [places]: "x", [endedKey]: "be…n@gmail.com" },
  "area-out:": { [ownerKey]: "id-of-cat", [places]: "x" },
  "area-removed:": { [ownerKey]: "id-of-dan", [places]: "x", [removedKey]: "1" },
  "area-empty:": { [ownerKey]: "id-of-eve" },
  "area-nobody:": { [places]: twoOpened },
  "area-asked:": { [places]: twoOpened, [offeredToKey]: "id-of-ben" },
  "area-ann:": { [ownerKey]: ann.learnerId, [places]: "x" },
  "area-now:": { [ownerKey]: ann.learnerId, [places]: "x" },
};

test("whoever is signed in hears of the hidden progress of others, and not of their own", async () => {
  const { look, session } = browserWith(areas);
  session.write(ann);
  expect(await look()).toEqual({
    isAllSent: true,
    others: [
      { id: "area-ended:", hint: "be…n@gmail.com" },
      { id: "area-out:", hint: undefined },
    ],
    ofNobody: 0,
  });
});

test("before an exchange not everything is in the account", async () => {
  const { look, session } = browserWith(areas, fresh);
  session.write(ann);
  expect((await look()).isAllSent).toBe(false);
  const asked = browserWith(areas, fresh, false);
  asked.session.write(ann);
  expect((await asked.look()).isAllSent, "nothing is sent before the answer").toBe("asked");
});

test("while nobody is signed in, what can be removed is not said twice", async () => {
  const { look } = browserWith(areas);
  const { isAllSent, others, ofNobody } = await look();
  expect(isAllSent).toBeUndefined();
  expect(others.map(({ id }) => id)).toEqual(["area-out:", "area-ann:"]);
  expect(ofNobody, "what only one person is asked about is not offered to everybody").toBe(2);
});
