import { expect, test } from "vitest";
import { createHttpBillingApiClient } from "../src/billing/api-client.ts";
import {
  createSessionStore,
  sessionKey,
  type LearnerSession,
} from "../src/billing/session-store.ts";
import { createPlaceStore } from "../src/features/topics/places.ts";
import { areaKey, createArea, endedKey, ownerKey, vouch } from "../src/lib/area.ts";
import { enterArea, leaveArea, type SharedBrowser } from "../src/lib/area-owners.ts";
import {
  endAndHide,
  endedAreas,
  followEnd,
  hiddenAccount,
  startEmpty,
} from "../src/lib/ended-area.ts";
import { createAskAccount } from "../src/sync/ask-account.ts";
import { mapStorage } from "./map-storage.ts";

const ann: LearnerSession = { learnerId: "id-of-ann", email: "ann@example.com", token: "t1" };
const ben: LearnerSession = { learnerId: "id-of-ben", email: "ben@example.com", token: "t2" };

/** A browser in which each load is a new tab, as after `loadAnew`. */
function browserOfAnn() {
  const local = new Map<string, string>([[ownerKey, ann.learnerId]]);
  const openAll = () => mapStorage(local);
  vouch(openAll(), ann.token);
  createSessionStore(openAll()).write(ann);
  createPlaceStore(openAll).open({ id: "hello" });
  let names = 0;
  const loads: (string | undefined)[] = [];
  function load() {
    const area = createArea(openAll);
    const session = createSessionStore(area.openStorage());
    const browser: SharedBrowser = {
      area,
      openAll,
      inTurn: (work) => work(),
      newName: () => String((names += 1)),
      loadAnew: (address) => void loads.push(address),
    };
    const opened = () => createPlaceStore(area.openStorage).read().opened;
    return { area, session, browser, opened };
  }
  return { local, loads, load };
}

const refusal = (body: BodyInit | null, status = 401) => new Response(body, { status });
const inOurWords = (code: string, status = 401) =>
  refusal(JSON.stringify({ error: { code, message: "" } }), status);
const ofOurServer = () => inOurWords("session-ended");

/** Each request of the app that can hear of the end of a session. */
const requests = {
  "the Pass": async (tab: ReturnType<ReturnType<typeof browserOfAnn>["load"]>, answer: Answer) => {
    const { browser, session } = tab;
    const sharedBrowser = {
      ...browser,
      endSession: (token: string) => endAndHide(browser, session, token),
    };
    const api = createHttpBillingApiClient({ fetch: async () => answer(), session, sharedBrowser });
    await api.getLearnerEntitlement().catch(() => undefined);
  },
  "the exchange": async (
    { browser, session }: ReturnType<ReturnType<typeof browserOfAnn>["load"]>,
    answer: Answer,
  ) => {
    const ask = createAskAccount({
      fetch: async () => answer(),
      sleep: () => new Promise(() => {}),
    });
    const reply = await ask(ann.token, { since: null, entries: [] });
    if (reply.kind === "ended") await endAndHide(browser, session, ann.token);
  },
} as const;
type Answer = () => Response;

test.each(Object.entries(requests))(
  "when our server does not know the session any more, %s hides the phrases until their owner signs in",
  async (_, request) => {
    const { loads, load } = browserOfAnn();
    await request(load(), ofOurServer);
    expect(loads).toEqual(["/"]);

    const after = load();
    expect(after.session.read()).toBeNull();
    expect(after.opened()).toEqual([]);
    expect(hiddenAccount(after.browser, after.session)).toBe("a…@e….com");

    expect(await enterArea(after.browser, after.session, { ...ann, token: "t3" })).toBe(true);
    const back = load();
    expect(back.opened()).toEqual(["hello"]);
    expect(back.session.read()?.token).toBe("t3");
    expect(endedAreas(back.browser.openAll())).toEqual([]);
  },
);

const noWordOfOurs: Record<string, Answer> = {
  "a network that wants a login": () => refusal("<html>Sign in to the hotel</html>"),
  "a proxy with an answer of its own": () => refusal(JSON.stringify({ message: "no" })),
  "an empty refusal": () => refusal(null),
  "a request that lost its session on the way": () => inOurWords("unauthorized"),
  "another refusal of our server": () => inOurWords("session-ended", 403),
  "a fault of our server": () => inOurWords("internal", 500),
  "no signal": () => {
    throw new TypeError("Failed to fetch");
  },
};

test.each(
  Object.entries(requests).flatMap(([name, request]) =>
    Object.entries(noWordOfOurs).map(([what, answer]) => [what, name, request, answer] as const),
  ),
)("%s hides nothing and ends nothing, for %s", async (_, __, request, answer) => {
  const { local, loads, load } = browserOfAnn();
  const before = new Map(local);
  await request(load(), answer);
  expect(new Map(local)).toEqual(before);
  expect(loads).toEqual([]);
  expect(load().opened()).toEqual(["hello"]);
});

test("a no leaves an empty app, and the phrases come back to their owner also after somebody else", async () => {
  const { load } = browserOfAnn();
  const first = load();
  await endAndHide(first.browser, first.session, ann.token);
  startEmpty(first.browser.openAll());
  const empty = load();
  expect(hiddenAccount(empty.browser, empty.session)).toBeUndefined();

  await enterArea(empty.browser, empty.session, ben);
  const bens = load();
  expect(bens.opened()).toEqual([]);
  await leaveArea(bens.browser, ben, async () => false);
  bens.session.write(null);
  const next = load();
  expect(hiddenAccount(next.browser, next.session)).toBeUndefined();
  await enterArea(next.browser, next.session, ann);
  expect(load().opened()).toEqual(["hello"]);
});

test("the question whose account it is does not come back when another person signs in and out", async () => {
  const { load } = browserOfAnn();
  const first = load();
  await endAndHide(first.browser, first.session, ann.token);
  const asked = load();
  expect(hiddenAccount(asked.browser, asked.session)).toBeDefined();
  await enterArea(asked.browser, asked.session, ben);
  const bens = load();
  expect(hiddenAccount(bens.browser, bens.session)).toBeUndefined();
  bens.session.write(null);
  expect(hiddenAccount(bens.browser, bens.session)).toBeUndefined();
});

test("while a payment is open the phrases stay, and the next look hides them", async () => {
  const { local, loads, load } = browserOfAnn();
  const { browser, session } = load();
  session.write(null);
  local.set(endedKey, "a…@e….com");
  await followEnd(browser, session, async () => true);
  expect(loads).toEqual([]);
  expect(load().opened()).toEqual(["hello"]);

  await followEnd(browser, session, async () => false);
  expect(loads).toEqual(["/"]);
  expect(load().opened()).toEqual([]);
});

test("a mark that an older version left beside a new sign-in goes, and hides nothing", async () => {
  const { local, loads, load } = browserOfAnn();
  local.set(endedKey, "a…@e….com");
  const { browser, session } = load();
  await followEnd(browser, session, async () => false);
  expect([local.has(endedKey), local.has(areaKey), loads]).toEqual([false, false, []]);
});

test("a browser that refuses to write keeps the session, and the next request tries again", async () => {
  const { load } = browserOfAnn();
  const { browser, session, opened } = load();
  const area = {
    ...browser.area,
    openStorage: () => ({
      ...browser.area.openStorage(),
      setItem() {
        throw new Error("the storage is full");
      },
    }),
  };
  await endAndHide({ ...browser, area }, session, ann.token);
  expect(session.read()).toEqual(ann);
  expect(opened()).toEqual(["hello"]);
  await endAndHide(browser, session, ann.token);
  expect(load().opened()).toEqual([]);
});

test("a session that began meanwhile stays, with everything in sight", async () => {
  const { loads, load } = browserOfAnn();
  const { browser, session, opened } = load();
  await endAndHide(browser, session, "an older token");
  expect([session.read(), opened(), loads]).toEqual([ann, ["hello"], []]);
});

test.each([
  ["Tom@Gmail.com", "t…@gmail.com"],
  ["tomson@gmail.com", "to…n@gmail.com"],
  ["ann@smith-family.co.uk", "a…@s….uk"],
  ["ann@localhost", "a…@localhost"],
])("the hint of %s is %s, without the name of a domain that may be theirs", async (email, hint) => {
  const { load } = browserOfAnn();
  const { browser, session } = load();
  session.write({ ...ann, email });
  await endAndHide(browser, session, ann.token);
  const next = load();
  expect(hiddenAccount(next.browser, next.session)).toBe(hint);
});

test("a sign-out during which the session has ended leaves an empty app, and no question", async () => {
  const { load } = browserOfAnn();
  const { browser, session, opened } = load();
  await endAndHide(browser, session, ann.token);
  await leaveArea(browser, ann, async () => false);
  const next = load();
  expect(next.opened()).toEqual([]);
  expect(hiddenAccount(next.browser, next.session)).toBeUndefined();
  expect(endedAreas(browser.openAll())).toEqual([]);
  await enterArea(next.browser, next.session, { ...ann, token: "t3" });
  expect(load().opened()).toEqual(opened());
});

test("a sign-out signs out also when a no in another tab has just moved the session, and gives nobody's area no owner", async () => {
  const { local, load } = browserOfAnn();
  const { browser, session } = load();
  local.delete(ownerKey);
  local.delete(sessionKey);
  const moved = "area-moved:";
  local.set(areaKey, moved);
  local.set(moved + ownerKey, ann.learnerId);
  local.set(moved + sessionKey, JSON.stringify(ann));
  await leaveArea(browser, ann, async () => false);
  const next = load();
  expect(next.browser.area.prefix()).not.toBe(moved);
  expect([session.read(), next.session.read()]).toEqual([null, null]);
  expect([local.has(ownerKey), local.has(moved + sessionKey)]).toEqual([false, false]);
  expect(local.get(moved + ownerKey)).toBe(ann.learnerId);
});
