import { treaty } from "@elysia/eden";
import { describe, expect, test } from "vitest";
import type { ApiErrorBody, App } from "../index.ts";
import { createTestApi, decodeChunks, fixedNow, signAccessToken } from "./fixtures.ts";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Client = ReturnType<typeof treaty<App>>;
type Result<Call extends (...args: never[]) => unknown> = Awaited<ReturnType<Call>>;
type ErrorOf<R extends { error: unknown }> = NonNullable<R["error"]>;
type ValueAt<R extends { error: unknown }, Status> =
  Extract<ErrorOf<R>, { status: Status }> extends { value: infer Value } ? Value : never;

type PhraseCards = Client["api"]["v1"]["memory-bank"]["phrase-cards"];
type ReadCard = Result<ReturnType<PhraseCards>["get"]>;
type SaveCard = Result<PhraseCards["post"]>;
type Health = Result<Client["api"]["v1"]["health"]["get"]>;
type PutSettings = Client["api"]["v1"]["learner"]["settings"]["put"];
type DecodeStream = Result<Client["api"]["v1"]["capture"]["decode"]["stream"]["post"]>;
type AudioClip = Result<ReturnType<Client["api"]["v1"]["audio-clips"]>["get"]>;

const typeAssertions: [
  Equal<ReadCard["data"], { id: string; phraseCardId: string; savedAt: string } | null>,
  Equal<ErrorOf<ReadCard>["status"], 401 | 404 | 422 | 500>,
  Equal<ValueAt<ReadCard, 401>, ApiErrorBody>,
  Equal<ValueAt<ReadCard, 404>, ApiErrorBody>,
  Equal<ErrorOf<SaveCard>["status"], 401 | 409 | 422 | 500>,
  Equal<Health["data"], { status: "ok"; checkedAt: string } | null>,
  Equal<Parameters<PutSettings>[0], { politeParticle: "krap" | "ka" }>,
  Equal<DecodeStream["data"], AsyncGenerator<string, void, unknown> | null>,
  Equal<AudioClip["data"], Blob | null>,
] = [true, true, true, true, true, true, true, true, true];

describe("Eden Treaty client", () => {
  test("infers success and error types for every route shape", () => {
    expect(typeAssertions.every(Boolean)).toBe(true);
  });

  test("narrows the typed error by status when the auth macro rejects the request", async () => {
    const client = treaty(createTestApi());

    const { data, error } = await client.api.v1.learner.get();

    expect(data).toBeNull();
    if (error?.status !== 401) throw new Error(`expected a 401 error, got ${error?.status}`);
    expect(error.value.error.code).toBe("unauthorized");
  });

  test("sends the bearer token as a typed header and receives typed data", async () => {
    const client = treaty(createTestApi());
    const authorization = `Bearer ${await signAccessToken()}`;

    const phraseCards = client.api.v1["memory-bank"]["phrase-cards"];

    const saved = await phraseCards.post({ phraseCardId: "pc-1" }, { headers: { authorization } });
    const read = await phraseCards({ phraseCardId: "pc-1" }).get({ headers: { authorization } });
    const missing = await phraseCards({ phraseCardId: "pc-2" }).get({ headers: { authorization } });

    expect(saved.status).toBe(201);
    expect(read.data?.phraseCardId).toBe("pc-1");
    if (missing.error?.status !== 404) throw new Error(`expected a 404 error`);
    expect(missing.error.value.error.code).toBe("not-found");
  });

  test("revives ISO datetime strings into Date objects although the inferred type is string", async () => {
    const client = treaty(createTestApi());

    const { data } = await client.api.v1.health.get();

    expect(data?.checkedAt).toEqual(fixedNow);
    expect(typeof data?.checkedAt).toBe("object");
  });

  test("iterates the streaming route as an async generator", async () => {
    const client = treaty(createTestApi());

    const { data } = await client.api.v1.capture.decode.stream.post({ text: "hello" });
    const received: string[] = [];
    if (data) for await (const delta of data) received.push(delta);

    expect(received.join("")).toBe(decodeChunks.join(""));
  });
});
