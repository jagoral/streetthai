import { describe, expect, test } from "vitest";
import { apiErrorBodySchema } from "../index.ts";
import { apiRequest, createTestApi, decodeChunks, fixedNow, signAccessToken } from "./fixtures.ts";

describe("health", () => {
  test("answers ok with the injected clock time", async () => {
    const response = await createTestApi().handle(apiRequest("/health"));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok", checkedAt: fixedNow.toISOString() });
  });
});

describe("auth macro", () => {
  test("rejects a request with no bearer token as unauthorized", async () => {
    const response = await createTestApi().handle(apiRequest("/learner"));

    expect(response.status).toBe(401);
    expect(apiErrorBodySchema.parse(await response.json()).error.code).toBe("unauthorized");
  });

  test("rejects an expired, foreign-issuer or wrongly signed token as unauthorized", async () => {
    const api = createTestApi();
    const tokens = await Promise.all([
      signAccessToken({ expiresAt: new Date(fixedNow.getTime() - 1_000) }),
      signAccessToken({ issuer: "https://other.supabase.co/auth/v1" }),
      signAccessToken({ secret: new TextEncoder().encode("another-secret-another-secret-123") }),
    ]);

    for (const token of tokens) {
      const response = await api.handle(apiRequest("/learner", { token }));
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({
        error: {
          code: "unauthorized",
          message: "Sign in again: the access token is invalid or expired.",
          issues: [],
        },
      });
    }
  });

  test("masks an unmapped adapter failure as internal without leaking its message", async () => {
    const api = createTestApi({
      verifyAccessToken: async () => {
        throw new TypeError("connection to auth database refused");
      },
    });

    const response = await api.handle(apiRequest("/learner", { token: "any" }));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: {
        code: "internal",
        message: "Something went wrong on our side. Try again later.",
        issues: [],
      },
    });
  });

  test("derives the Learner identity from a valid Supabase access token", async () => {
    const token = await signAccessToken({ sub: "learner-42" });
    const response = await createTestApi().handle(apiRequest("/learner", { token }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ learnerId: "learner-42", isAnonymous: false });
  });
});

describe("memory bank", () => {
  test("saves, lists, reads and removes a Phrase Card with injected IDs and clock", async () => {
    const api = createTestApi();
    const token = await signAccessToken();

    const saved = await api.handle(
      apiRequest("/memory-bank/phrase-cards", {
        method: "POST",
        token,
        body: { phraseCardId: "pc-1" },
      }),
    );
    expect(saved.status).toBe(201);
    expect(await saved.json()).toEqual({
      id: "id-1",
      phraseCardId: "pc-1",
      savedAt: fixedNow.toISOString(),
    });

    const listed = await api.handle(apiRequest("/memory-bank/phrase-cards?limit=5", { token }));
    expect(await listed.json()).toMatchObject({ items: [{ phraseCardId: "pc-1" }] });

    const read = await api.handle(apiRequest("/memory-bank/phrase-cards/pc-1", { token }));
    expect(read.status).toBe(200);

    const removed = await api.handle(
      apiRequest("/memory-bank/phrase-cards/pc-1", { method: "DELETE", token }),
    );
    expect(await removed.json()).toEqual({ removed: "pc-1" });

    const missing = await api.handle(apiRequest("/memory-bank/phrase-cards/pc-1", { token }));
    expect(missing.status).toBe(404);
    expect(apiErrorBodySchema.parse(await missing.json()).error.code).toBe("not-found");
  });

  test("answers conflict when the Phrase Card is already saved", async () => {
    const api = createTestApi();
    const token = await signAccessToken();
    const save = () =>
      api.handle(
        apiRequest("/memory-bank/phrase-cards", {
          method: "POST",
          token,
          body: { phraseCardId: "pc-1" },
        }),
      );

    await save();
    const second = await save();

    expect(second.status).toBe(409);
    expect(apiErrorBodySchema.parse(await second.json()).error.code).toBe("conflict");
  });

  test("never shows one Learner's Memory Bank to another", async () => {
    const api = createTestApi();
    const [owner, stranger] = await Promise.all([
      signAccessToken({ sub: "owner" }),
      signAccessToken({ sub: "stranger" }),
    ]);
    await api.handle(
      apiRequest("/memory-bank/phrase-cards", {
        method: "POST",
        token: owner,
        body: { phraseCardId: "pc-1" },
      }),
    );

    const response = await api.handle(
      apiRequest("/memory-bank/phrase-cards/pc-1", { token: stranger }),
    );

    expect(response.status).toBe(404);
  });
});

describe("Zod validation", () => {
  test("answers 422 with field issues when the body breaks the Zod schema", async () => {
    const token = await signAccessToken();
    const response = await createTestApi().handle(
      apiRequest("/learner/settings", { method: "PUT", token, body: { politeParticle: "kha" } }),
    );

    expect(response.status).toBe(422);
    const body = apiErrorBodySchema.parse(await response.json());
    expect(body.error.code).toBe("validation");
    expect(body.error.issues).toEqual([
      { path: "politeParticle", message: expect.stringContaining("krap") },
    ]);
  });

  test("coerces and bounds query parameters through Zod", async () => {
    const token = await signAccessToken();
    const response = await createTestApi().handle(
      apiRequest("/memory-bank/phrase-cards?limit=500", { token }),
    );

    expect(response.status).toBe(422);
  });

  test("answers bad-request when the JSON body cannot be parsed", async () => {
    const token = await signAccessToken();
    const response = await createTestApi().handle(
      new Request("http://localhost/api/v1/learner/settings", {
        method: "PUT",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: "{not json",
      }),
    );

    expect(response.status).toBe(400);
    expect(apiErrorBodySchema.parse(await response.json()).error.code).toBe("bad-request");
  });

  test("answers not-found in the wire shape for an unknown API route", async () => {
    const response = await createTestApi().handle(apiRequest("/nope"));

    expect(response.status).toBe(404);
    expect(apiErrorBodySchema.parse(await response.json()).error.code).toBe("not-found");
  });
});

describe("streaming and binary responses", () => {
  test("streams the injected language model's text deltas through streamText", async () => {
    const response = await createTestApi().handle(
      apiRequest("/capture/decode/stream", { method: "POST", body: { text: "hello" } }),
    );

    expect(response.status).toBe(200);
    const reader = response.body?.getReader();
    const received: string[] = [];
    const decoder = new TextDecoder();
    for (let read = await reader?.read(); read && !read.done; read = await reader?.read()) {
      received.push(decoder.decode(read.value));
    }
    expect(received.join("")).toBe(decodeChunks.join(""));
    expect(received.length).toBeGreaterThanOrEqual(decodeChunks.length);
  });

  test("serves an Audio Clip as binary WAV and a missing one as not-found", async () => {
    const api = createTestApi();

    const clip = await api.handle(apiRequest("/audio-clips/silence"));
    expect(clip.status).toBe(200);
    expect(clip.headers.get("content-type")).toBe("audio/wav");
    const bytes = new Uint8Array(await clip.arrayBuffer());
    expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe("RIFF");

    const missing = await api.handle(apiRequest("/audio-clips/unknown"));
    expect(missing.status).toBe(404);
  });
});
