import type { ProgressRequest } from "@streetthai/progress";
import { expect, test } from "vitest";
import { createAskAccount, longestWait } from "../src/sync/ask-account.ts";
import { ProgressServer } from "./progress-server.ts";

const request: ProgressRequest = { since: null, entries: [{ kind: "mark", id: "sounds" }] };
const never = () => new Promise<never>(() => {});

function asking(fetch: (input: string, init: RequestInit) => Promise<Response>) {
  return createAskAccount({ fetch, sleep: never })("token-of-ann", request);
}

test("it sends the request with the session of the Learner, and reads the answer", async () => {
  const server = new ProgressServer();
  const calls: [string, RequestInit][] = [];
  const reply = await asking(async (input, init) => {
    calls.push([input, init]);
    const { version, entries, refused, isFull } = server.answer(request, "2026-12-27");
    return Response.json({ version, entries: [...entries.values()], others: [], refused, isFull });
  });
  expect(reply).toMatchObject({ kind: "answer", answer: { version: 1 } });
  const [[path, init] = []] = calls;
  expect(path).toBe("/api/v1/learner/progress");
  expect(init).toMatchObject({
    method: "POST",
    headers: { authorization: "Bearer token-of-ann" },
    body: JSON.stringify(request),
    keepalive: true,
  });
});

test.each([
  [401, "failed"],
  [400, "refused"],
  [413, "refused"],
  [403, "failed"],
  [429, "failed"],
  [500, "failed"],
  [503, "failed"],
])("a status %i means %s", async (status, kind) => {
  expect(await asking(async () => new Response("{}", { status }))).toEqual({ kind });
});

test("only our own words about a session that is not known end it", async () => {
  const error = { code: "session-ended", message: "Sign in to continue." };
  const answer = async () => Response.json({ error }, { status: 401 });
  expect(await asking(answer)).toEqual({ kind: "ended" });
});

test("an answer that is no answer, as from the page of a hotel network, is a fault", async () => {
  expect(await asking(async () => new Response("<html>Welcome</html>"))).toEqual({
    kind: "failed",
  });
});

test("without a signal the request did not get out", async () => {
  expect(await asking(() => Promise.reject(new TypeError("offline")))).toEqual({
    kind: "offline",
  });
});

test("a server that is silent for too long is given up", async () => {
  const waited: number[] = [];
  let isGivenUp = false;
  const ask = createAskAccount({
    fetch: (_, { signal }) => {
      signal?.addEventListener("abort", () => (isGivenUp = true));
      return never();
    },
    sleep: async (ms) => void waited.push(ms),
  });
  expect(await ask("t", request)).toEqual({ kind: "failed" });
  expect(waited).toEqual([longestWait]);
  expect(isGivenUp).toBe(true);
});
