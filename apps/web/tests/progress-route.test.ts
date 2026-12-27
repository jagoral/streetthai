import { PGlite } from "@electric-sql/pglite";
import {
  authSchema,
  createTestApi,
  drizzleAuthDatabase,
  drizzleProgressStore,
  maxProgressBytes,
  progressSchema,
  type OutgoingEmail,
} from "@streetthai/api";
import { createWideEventLogger } from "@streetthai/logging";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";
import { createAskAccount } from "../src/sync/ask-account.ts";
import { beforeAll, beforeEach, describe, expect, test } from "vitest";

const morning = () => new Date("2026-12-27T09:00:00.000Z");
const evening = () => new Date("2026-12-27T19:00:00.000Z");
const db = drizzle({ client: new PGlite() });

const heard = (id: string) => ({
  kind: "phrase",
  id,
  isHeard: true,
  isBuilt: false,
  isStarted: false,
  openedOn: "2026-12-27",
  turn: 1,
});

const post = (path: string, body: string, token?: string) =>
  new Request(`http://localhost/api/v1${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
    },
    body,
  });

const startApi = (now = morning) => {
  const sent: OutgoingEmail[] = [];
  const lines: string[] = [];
  const app = createTestApi({
    now,
    generateId: () => crypto.randomUUID(),
    logger: createWideEventLogger({ now, write: (line) => lines.push(line) }),
    progress: drizzleProgressStore(db),
    auth: {
      database: drizzleAuthDatabase(db),
      emailSender: {
        send: async (email) => {
          sent.push(email);
        },
      },
    },
  });
  const signIn = async (email: string) => {
    await app.handle(
      post("/auth/email-otp/send-verification-otp", JSON.stringify({ email, type: "sign-in" })),
    );
    const otp = /\b(\d{6})\b/.exec(sent.at(-1)?.text ?? "")?.[1];
    const response = await app.handle(
      post("/auth/sign-in/email-otp", JSON.stringify({ email, otp })),
    );
    return response.headers.get("set-auth-token") ?? "";
  };
  const exchange = (token: string | undefined, entries: unknown[], since: number | null = null) =>
    app.handle(post("/learner/progress", JSON.stringify({ since, entries }), token));
  return { app, signIn, exchange, lines };
};

const heldRows = () => db.select().from(progressSchema.learnerProgress);

const deleteAccount = (email: string) =>
  db.delete(authSchema.user).where(eq(authSchema.user.email, email));

beforeAll(async () => {
  await migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
});

beforeEach(async () => {
  await db.delete(authSchema.user);
  await db.delete(authSchema.verification);
});

describe("progress of one account", () => {
  test("the app's own request goes through the route and the database, and its answer is read", async () => {
    const { app, signIn } = startApi();
    const [phone, laptop] = [await signIn("ann@example.com"), await signIn("ann@example.com")];
    const ask = createAskAccount({
      fetch: (path, init) =>
        Promise.resolve(app.handle(new Request(`http://localhost${path}`, init))),
      sleep: () => new Promise(() => {}),
    });
    const sent = { since: null, entries: [{ kind: "mark" as const, id: "sounds" as const }] };

    expect(await ask(phone, sent)).toMatchObject({ kind: "answer", answer: { version: 1 } });
    const reply = await ask(laptop, { since: null, entries: [] });
    expect(reply.kind === "answer" && [...reply.answer.entries.keys()]).toEqual(["mark:sounds"]);
    expect(await ask("no-session", sent)).toEqual({ kind: "ended" });
  });

  test("goes from the phone to the laptop", async () => {
    const { signIn, exchange } = startApi();
    const phone = await signIn("ann@example.com");
    const laptop = await signIn("ann@example.com");

    await exchange(phone, [heard("hello")]);
    const response = await exchange(laptop, [heard("bye")]);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      version: 2,
      entries: [heard("hello"), heard("bye")],
      others: [],
      refused: 0,
      isFull: false,
    });
  });

  test("is never seen by another account, whatever a request says", async () => {
    const { app, signIn, exchange } = startApi();
    const ann = await signIn("ann@example.com");
    const ben = await signIn("ben@example.com");
    await exchange(ann, [heard("hello")]);
    const [annsRow] = await heldRows();
    await exchange(ben, [heard("bye")]);

    const response = await app.handle(
      post(
        "/learner/progress",
        JSON.stringify({ since: null, entries: [], learnerId: annsRow?.learnerId }),
        ben,
      ),
    );

    expect(await response.json()).toMatchObject({ entries: [heard("bye")] });
    expect(await (await exchange(ann, [])).json()).toMatchObject({ entries: [heard("hello")] });
  });

  test("keeps what a newer server wrote", async () => {
    const { signIn, exchange } = startApi();
    const token = await signIn("ann@example.com");
    await exchange(token, []);
    const newer = { kind: "from a newer server", id: "x" };
    await db.update(progressSchema.learnerProgress).set({ entries: JSON.stringify([newer]) });

    await exchange(token, [heard("hello")]);

    expect((await heldRows()).map(({ entries }) => JSON.parse(entries))).toEqual([
      [heard("hello"), newer],
    ]);
  });

  test("is not written again when nothing is new", async () => {
    const { signIn, exchange } = startApi();
    const token = await signIn("ann@example.com");
    await exchange(token, [heard("hello")]);
    const before = await heldRows();

    await startApi(evening).exchange(token, [heard("hello")]);

    expect(await heldRows()).toEqual(before);
  });

  test("needs a sign-in and a request of the right size", async () => {
    const { app, signIn, exchange } = startApi();
    const token = await signIn("ann@example.com");
    const large = JSON.stringify({
      since: null,
      entries: [],
      more: "ท".repeat(maxProgressBytes / 2),
    });

    expect((await exchange(undefined, [heard("hello")])).status).toBe(401);
    expect((await app.handle(post("/learner/progress", large, token))).status).toBe(400);
    expect((await app.handle(post("/learner/progress", "no JSON", token))).status).toBe(400);
    expect(await heldRows()).toEqual([]);
  });

  test("is counted in the log and never named", async () => {
    const { signIn, exchange, lines } = startApi();
    await exchange(await signIn("ann@example.com"), [heard("a-private-phrase"), null]);

    expect(JSON.parse(lines.at(-1) ?? "{}")).toMatchObject({
      op: "learner.progress",
      sentCount: 2,
      refusedCount: 1,
      answeredCount: 1,
    });
    expect(lines.join("\n")).not.toContain("a-private-phrase");
  });
});

describe("after an account is deleted", () => {
  test("its progress is gone at once, and a device that was signed in cannot bring it back", async () => {
    const { signIn, exchange } = startApi();
    const phone = await signIn("ann@example.com");
    const ben = await signIn("ben@example.com");
    await exchange(phone, [heard("hello")]);
    await exchange(ben, [heard("bye")]);

    await deleteAccount("ann@example.com");

    expect(await heldRows()).toHaveLength(1);
    expect((await exchange(phone, [heard("hello")])).status).toBe(401);
    expect(await heldRows()).toHaveLength(1);
    expect(await (await exchange(ben, [])).json()).toMatchObject({ entries: [heard("bye")] });
  });

  test("a request that was let in just before the deletion writes nothing", async () => {
    const { signIn, exchange } = startApi();
    await exchange(await signIn("ann@example.com"), [heard("hello")]);
    const [row] = await heldRows();
    await deleteAccount("ann@example.com");

    const answer = await drizzleProgressStore(db).exchange(
      row?.learnerId ?? "",
      { since: null, entries: [], unreadable: 0 },
      morning(),
    );

    expect(row?.learnerId).toBeTruthy();
    expect(answer).toBeUndefined();
    expect(await heldRows()).toEqual([]);
  });

  test("a new account with the same email starts empty", async () => {
    const { signIn, exchange } = startApi();
    await exchange(await signIn("ann@example.com"), [heard("hello")]);
    await deleteAccount("ann@example.com");

    const response = await exchange(await signIn("ann@example.com"), []);

    expect(await response.json()).toMatchObject({ version: 0, entries: [] });
  });
});
