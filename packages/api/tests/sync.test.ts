import { describe, expect, test } from "vitest";
import {
  createMemoryLearnerSettingsStore,
  pullResultSchema,
  type LearnerSettingsDoc,
} from "../index.ts";
import { apiRequest, createTestApi, fixedNow, signAccessToken } from "./fixtures.ts";

const krap: LearnerSettingsDoc = { id: "default", politeParticle: "krap", _deleted: false };
const ka: LearnerSettingsDoc = { id: "default", politeParticle: "ka", _deleted: false };

describe("learner-settings sync", () => {
  test("rejects every sync route without a bearer token in the error shape", async () => {
    const api = createTestApi();
    const requests = [
      apiRequest("/sync/learner-settings/pull", {
        method: "POST",
        body: { checkpoint: null, limit: 10 },
      }),
      apiRequest("/sync/learner-settings/push", { method: "POST", body: [] }),
      apiRequest("/sync/learner-settings/stream"),
    ];

    for (const request of requests) {
      const response = await api.handle(request);
      expect(response.status).toBe(401);
      expect((await response.json()).error.code).toBe("unauthorized");
    }
  });

  test("pushes a new document, then pulls it with a checkpoint that excludes it next time", async () => {
    const api = createTestApi();
    const token = await signAccessToken();

    const pushed = await api.handle(
      apiRequest("/sync/learner-settings/push", {
        method: "POST",
        token,
        body: [{ newDocumentState: krap }],
      }),
    );
    const first = pullResultSchema.parse(
      await (
        await api.handle(
          apiRequest("/sync/learner-settings/pull", {
            method: "POST",
            token,
            body: { checkpoint: null, limit: 10 },
          }),
        )
      ).json(),
    );
    const second = pullResultSchema.parse(
      await (
        await api.handle(
          apiRequest("/sync/learner-settings/pull", {
            method: "POST",
            token,
            body: { checkpoint: first.checkpoint, limit: 10 },
          }),
        )
      ).json(),
    );

    expect(await pushed.json()).toEqual([]);
    expect(first).toEqual({
      documents: [krap],
      checkpoint: { id: "default", updatedAt: fixedNow.getTime() },
    });
    expect(second).toEqual({ documents: [], checkpoint: first.checkpoint });
  });

  test("returns the server document as a conflict when the assumed master state is stale", async () => {
    const api = createTestApi();
    const token = await signAccessToken();
    const push = (body: unknown) =>
      api.handle(apiRequest("/sync/learner-settings/push", { method: "POST", token, body }));

    await push([{ newDocumentState: krap }]);
    const accepted = await push([{ assumedMasterState: krap, newDocumentState: ka }]);
    const stale = await push([
      { assumedMasterState: krap, newDocumentState: { ...krap, _deleted: true } },
    ]);
    const blind = await push([{ newDocumentState: krap }]);

    expect(await accepted.json()).toEqual([]);
    expect(await stale.json()).toEqual([ka]);
    expect(await blind.json()).toEqual([ka]);
  });

  test("scopes documents to the signed-in Learner", async () => {
    const api = createTestApi();
    const [alice, bob] = await Promise.all([
      signAccessToken({ sub: "alice" }),
      signAccessToken({ sub: "bob" }),
    ]);

    await api.handle(
      apiRequest("/sync/learner-settings/push", {
        method: "POST",
        token: alice,
        body: [{ newDocumentState: ka }],
      }),
    );
    const bobPull = await api.handle(
      apiRequest("/sync/learner-settings/pull", {
        method: "POST",
        token: bob,
        body: { checkpoint: null, limit: 10 },
      }),
    );

    expect(await bobPull.json()).toEqual({ documents: [], checkpoint: null });
  });

  test("gives every write a strictly increasing updatedAt even when the clock stands still", async () => {
    const store = createMemoryLearnerSettingsStore({ now: () => fixedNow });

    await store.push("learner-1", [{ newDocumentState: krap }]);
    const afterFirst = await store.pull("learner-1", null, 10);
    await store.push("learner-1", [{ assumedMasterState: krap, newDocumentState: ka }]);
    const afterSecond = await store.pull("learner-1", afterFirst.checkpoint, 10);

    expect(afterSecond.documents).toEqual([ka]);
    expect(afterSecond.checkpoint?.updatedAt).toBe(fixedNow.getTime() + 1);
  });

  test("streams a ready event, then each pushed batch as an SSE change event", async () => {
    const api = createTestApi();
    const token = await signAccessToken();
    const abort = new AbortController();
    const streamRequest = new Request(apiRequest("/sync/learner-settings/stream", { token }), {
      signal: abort.signal,
    });

    const response = await api.handle(streamRequest);
    const reader = response.body?.pipeThrough(new TextDecoderStream()).getReader();
    if (reader === undefined) throw new Error("expected a streamed body");
    const ready = await reader.read();
    await api.handle(
      apiRequest("/sync/learner-settings/push", {
        method: "POST",
        token,
        body: [{ newDocumentState: ka }],
      }),
    );
    const change = await reader.read();
    abort.abort();
    await reader.cancel();

    expect(response.headers.get("content-type")).toContain("text/event-stream");
    expect(ready.value).toContain("event: ready");
    expect(change.value).toContain("event: change");
    expect(change.value).toContain(
      `data: ${JSON.stringify({ documents: [ka], checkpoint: { id: "default", updatedAt: fixedNow.getTime() } })}`,
    );
  });
});
