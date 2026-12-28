import { expect, test } from "vitest";
import { createHttpBillingApiClient } from "../src/billing/api-client.ts";
import {
  createSessionStore,
  endSession,
  type LearnerSession,
} from "../src/billing/session-store.ts";
import { mapStorage } from "./map-storage.ts";

const signedInWith = (token: string): LearnerSession => ({
  learnerId: "id-of-ann",
  email: "ann",
  token,
});

test("a tab reads the session that another tab has kept, and gives the same object until it changes", () => {
  const storage = mapStorage();
  const [one, other] = [createSessionStore(storage), createSessionStore(storage)];
  expect(other.read()).toBeNull();

  one.write(signedInWith("t1"));

  expect(other.read()).toEqual(signedInWith("t1"));
  expect(other.read()).toBe(other.read());
  one.write(null);
  expect(other.read()).toBeNull();
});

test.each([
  ["t1", null],
  ["t2", signedInWith("t2")],
])("an answer that t1 has ended, while %s is kept, leaves %j", async (kept, left) => {
  const storage = mapStorage();
  const session = createSessionStore(storage);
  session.write(signedInWith("t1"));
  const api = createHttpBillingApiClient({
    session,
    fetch: async () => {
      createSessionStore(storage).write(signedInWith(kept));
      return Response.json({ error: { code: "session-ended", message: "" } }, { status: 401 });
    },
  });

  await expect(api.getLearnerEntitlement()).rejects.toMatchObject({ status: 401 });

  expect(session.read()).toEqual(left);
});

test("each request that hears of the end ends the session, also one about the Pass", async () => {
  const session = createSessionStore(mapStorage());
  const api = createHttpBillingApiClient({
    session,
    fetch: async () =>
      Response.json({ error: { code: "session-ended", message: "" } }, { status: 401 }),
  });
  for (const ask of [api.cancelPass, api.turnPassOnAgain, api.changeCard]) {
    session.write(signedInWith("t1"));
    await expect(ask()).rejects.toMatchObject({ code: "session-ended" });
    expect(session.read()).toBeNull();
  }
});

test("a sign-out tells the server also when another tab has moved the session", async () => {
  const session = createSessionStore(mapStorage());
  const told: unknown[] = [];
  const api = createHttpBillingApiClient({
    session,
    fetch: async (_, init) => {
      told.push(new Headers(init?.headers).get("authorization"));
      return Response.json({});
    },
  });
  await api.signOut(signedInWith("t1"));
  expect(told).toEqual(["Bearer t1"]);
});

test("whoever listens hears of a session that another tab wrote", () => {
  const storage = mapStorage();
  const here = createSessionStore(storage);
  const heard: unknown[] = [];
  here.subscribe(() => heard.push(here.read()?.token));
  createSessionStore(storage).write(signedInWith("t1"));
  expect(heard).toEqual([]);
  here.refresh();
  expect(heard).toEqual(["t1"]);
});

test.each([
  ["what the owner learned is noted first, and then the session ends", true, null],
  ["a session of which nothing could be noted stays for the next request", false, "t1"],
] as const)("%s", async (_, canNote, left) => {
  const session = createSessionStore(mapStorage());
  session.write(signedInWith("t1"));
  const whileNoting: unknown[] = [];
  await endSession(session, "t1", async (end) => {
    whileNoting.push(session.read()?.token);
    if (!canNote) throw new Error("the database does not open");
    end();
  });
  expect(whileNoting).toEqual(["t1"]);
  expect(session.read()?.token ?? null).toBe(left);
});

test("a session that began while the last one was noted stays", async () => {
  const session = createSessionStore(mapStorage());
  session.write(signedInWith("t1"));
  await endSession(session, "t1", async (end) => {
    session.write(signedInWith("t2"));
    end();
  });
  expect(session.read()).toEqual(signedInWith("t2"));
});
