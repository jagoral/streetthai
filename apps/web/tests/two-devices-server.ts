import { SQL } from "bun";
import { drizzle } from "drizzle-orm/bun-sql";
import { migrate } from "drizzle-orm/bun-sql/migrator";
import assert from "node:assert/strict";
import { join } from "node:path";
import { createProductionApi } from "../src/server/api.ts";

/**
 * The built app and the production API on a real Postgres, at one address. Only the sender of the emails is another one:
 * it keeps the codes, and `/test/code` answers them. `/test/hold` keeps the row of an account locked until so many
 * requests wait for it, so that they all meet at the very same moment. `/test/waiting` answers once so many wait. `/test/end-sessions` does what 90 days without a visit do.
 */
const host = "127.0.0.1";
const web = join(import.meta.dirname, "..");
const { DATABASE_URL: url } = process.env;
assert(url !== undefined, "DATABASE_URL must name a Postgres database that may be thrown away.");
assert(
  ["127.0.0.1", "localhost"].includes(new URL(url).hostname),
  "DATABASE_URL must be on this computer: the tests write accounts into it and delete some.",
);

const db = drizzle({ connection: { url, max: 1 } });
await migrate(db, { migrationsFolder: join(web, "drizzle") });
await db.$client.close();

/** `TWO_DEVICES_APP` is the address of a dev server, for a computer that should not build. */
const appAddress = process.env["TWO_DEVICES_APP"] ?? (await startBuiltApp());

const sql = new SQL(url);
const codes = new Map<string, string>();
/** The process of the database that holds the row of an account, by email. */
const holders = new Map<string, number>();
let api: ReturnType<typeof createProductionApi> | undefined;

const server = Bun.serve({
  hostname: host,
  port: 0,
  async fetch(request) {
    const { pathname, search, searchParams } = new URL(request.url);
    const email = searchParams.get("email") ?? "";
    if (pathname === "/test/code") return new Response(codes.get(email) ?? "");
    if (pathname === "/test/hold") return hold(email, Number(searchParams.get("until")));
    if (pathname === "/test/waiting") {
      await untilWaiting(email, Number(searchParams.get("count")));
      return new Response();
    }
    if (pathname === "/test/delete-account") {
      await sql`delete from "user" where email = ${email}`;
      return new Response();
    }
    if (pathname === "/test/end-sessions") {
      await sql`delete from "session" where user_id = (select id from "user" where email = ${email})`;
      return new Response();
    }
    if (pathname.startsWith("/api/v1/")) return (api ?? makeApi()).fetch(request);
    return fetch(`${appAddress}${pathname}${search}`, {
      headers: request.headers,
      redirect: "manual",
      decompress: false,
    });
  },
});
console.log(`Two devices on: ${server.port}`);

function makeApi() {
  api = createProductionApi(
    {
      DATABASE_URL: url,
      BETTER_AUTH_URL: `http://${host}:${server.port}`,
      BETTER_AUTH_SECRET: "a-secret-for-tests-that-nobody-else-uses",
      RESEND_API_KEY: "re_test",
      EMAIL_FROM: "test@example.com",
      PADDLE_ENVIRONMENT: "sandbox",
      PADDLE_API_KEY: "pdl_sdbx_test",
      PADDLE_CLIENT_TOKEN: "test_test",
      PADDLE_WEBHOOK_SECRET: "test",
      PADDLE_PRICE_PASS_90D: "pri_pass",
      PADDLE_PRICE_MONTHLY: "pri_monthly",
      PADDLE_PRICE_ANNUAL: "pri_annual",
      AUDIO_PUBLIC_BASE_URL: `http://${host}`,
    },
    {
      setTimer: () => () => {},
      write: () => {},
      fetch: async (_, { body }) => {
        const { to, text } = JSON.parse(String(body));
        codes.set(to[0], /\b\d{6}\b/.exec(text)?.[0] ?? "");
        return Response.json({});
      },
    },
  );
  return api;
}

/** Answers once it holds the row, and lets it go when `until` requests wait for a lock. */
async function hold(email: string, until: number): Promise<Response> {
  const isHeld = Promise.withResolvers<void>();
  void sql
    .begin(async (tx) => {
      await tx`select 1 from learner_progress p join "user" u on u.id = p.learner_id
        where u.email = ${email} for update of p`;
      const [own] = await tx`select pg_backend_pid() as pid`;
      holders.set(email, own.pid);
      isHeld.resolve();
      await untilWaiting(email, until);
    })
    .catch(isHeld.reject);
  await isHeld.promise;
  return new Response();
}

/** Counts who waits for the holder of this account, also behind somebody else who waits. Other accounts do not count. */
async function untilWaiting(email: string, count: number): Promise<void> {
  const holder = holders.get(email) ?? 0;
  while (true) {
    const [row] = await sql`with recursive waiting(pid) as (
        select pid from pg_stat_activity where ${holder}::int = any(pg_blocking_pids(pid))
        union
        select a.pid from pg_stat_activity a join waiting w on w.pid = any(pg_blocking_pids(a.pid))
      ) select count(*)::int as count from waiting`;
    if (row.count >= count) return;
    await Bun.sleep(5);
  }
}

async function startBuiltApp(): Promise<string> {
  const { stdout } = Bun.spawn(["bun", join(web, ".output/server/index.mjs")], {
    env: { ...process.env, HOST: host, PORT: "0", NODE_ENV: "production" },
    stdout: "pipe",
  });
  const decoder = new TextDecoder();
  let text = "";
  for await (const chunk of stdout) {
    text += decoder.decode(chunk, { stream: true });
    const found = /Listening on: (http:\/\/127\.0\.0\.1:\d+)/.exec(text)?.[1];
    if (found !== undefined) return found;
  }
  throw new Error("The app server ended before it listened.");
}
