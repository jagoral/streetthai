import { createWideEventLogger } from "@streetthai/logging";
import { describe, expect, test } from "vitest";
import { z } from "zod";
import { ApiError, apiErrorBodySchema, createTestApi } from "../index.ts";

const fixedNow = new Date("2026-12-12T09:30:00.000Z");

const recordingLogger = () => {
  const lines: string[] = [];
  const logger = createWideEventLogger({ now: () => fixedNow, write: (line) => lines.push(line) });
  return { logger, events: () => lines.map((line) => JSON.parse(line)) };
};

interface ApiRequestInit {
  method?: string;
  body?: string;
}

const apiRequest = (path: string, init: ApiRequestInit = {}) =>
  new Request(`http://localhost/api/v1${path}`, {
    method: init.method ?? "GET",
    ...(init.body === undefined
      ? {}
      : { headers: { "content-type": "application/json" }, body: init.body }),
  });

const testApiWithProbeRoutes = (overrides: Parameters<typeof createTestApi>[0] = {}) =>
  createTestApi(overrides)
    .post(
      "/probe/echo",
      { body: z.object({ politeParticle: z.enum(["krap", "ka"]), name: z.string().min(1) }) },
      ({ body }) => body,
    )
    .get("/probe/conflict", () => {
      throw new ApiError("conflict", "Phrase Card pc-1 is already in your Memory Bank.");
    })
    .get("/probe/phrase-cards/:phraseCardId", ({ params }) => {
      throw new ApiError(
        "not-found",
        `Phrase Card ${params.phraseCardId} is not in your Memory Bank.`,
      );
    })
    .get("/probe/crash", () => {
      throw new TypeError("connection to postgres://admin:hunter2@db refused");
    });

describe("health", () => {
  test("answers ok with the injected clock time", async () => {
    const response = await createTestApi({ now: () => fixedNow }).handle(apiRequest("/health"));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok", checkedAt: "2026-12-12T09:30:00.000Z" });
  });
});

describe("error shape", () => {
  test("an unknown route is not-found", async () => {
    const response = await createTestApi().handle(apiRequest("/nope"));

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: { code: "not-found", message: "No API route matches this path.", issues: [] },
    });
  });

  test("a body failing its Zod schema is a validation error listing each issue", async () => {
    const response = await testApiWithProbeRoutes().handle(
      apiRequest("/probe/echo", {
        method: "POST",
        body: JSON.stringify({ politeParticle: "kha", name: "" }),
      }),
    );

    expect(response.status).toBe(422);
    const body = apiErrorBodySchema.parse(await response.json());
    expect(body.error.code).toBe("validation");
    expect(body.error.message).toBe("The request does not match the route schema.");
    expect(body.error.issues.map((issue) => issue.path).toSorted()).toEqual([
      "name",
      "politeParticle",
    ]);
    for (const issue of body.error.issues) expect(issue.message).not.toBe("");
  });

  test("a body that is not JSON is a bad request", async () => {
    const response = await testApiWithProbeRoutes().handle(
      apiRequest("/probe/echo", { method: "POST", body: "{not json" }),
    );

    expect(response.status).toBe(400);
    expect(apiErrorBodySchema.parse(await response.json()).error.code).toBe("bad-request");
  });

  test("a thrown ApiError answers with its own code", async () => {
    const response = await testApiWithProbeRoutes().handle(apiRequest("/probe/conflict"));

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: {
        code: "conflict",
        message: "Phrase Card pc-1 is already in your Memory Bank.",
        issues: [],
      },
    });
  });

  test("an unmapped throw is masked as internal without leaking its message or stack", async () => {
    const response = await testApiWithProbeRoutes().handle(apiRequest("/probe/crash"));

    expect(response.status).toBe(500);
    const text = await response.text();
    expect(JSON.parse(text)).toEqual({
      error: {
        code: "internal",
        message: "Something went wrong on our side. Try again later.",
        issues: [],
      },
    });
    expect(text).not.toContain("hunter2");
    expect(text).not.toContain("TypeError");
    expect(text).not.toContain(".ts:");
  });
});

describe("wide event per request", () => {
  test("a successful request emits one event with its route and status", async () => {
    const { logger, events } = recordingLogger();

    await createTestApi({ logger }).handle(apiRequest("/health?probe=1"));

    expect(events()).toEqual([
      {
        op: "api.request",
        startedAt: "2026-12-12T09:30:00.000Z",
        method: "GET",
        path: "/api/v1/health",
        status: 200,
        route: "/api/v1/health",
        durationMs: 0,
      },
    ]);
  });

  test("an unknown route emits one not-found event with no route", async () => {
    const { logger, events } = recordingLogger();

    await createTestApi({ logger }).handle(apiRequest("/nope"));

    expect(events()).toHaveLength(1);
    expect(events()[0]).toMatchObject({
      path: "/api/v1/nope",
      status: 404,
      errorCode: "not-found",
    });
    expect(events()[0]).not.toHaveProperty("route");
  });

  test("a route's own not-found keeps the route pattern, never the raw ID", async () => {
    const { logger, events } = recordingLogger();

    await testApiWithProbeRoutes({ logger }).handle(apiRequest("/probe/phrase-cards/pc-9"));

    expect(events()).toHaveLength(1);
    expect(events()[0]).toMatchObject({
      route: "/api/v1/probe/phrase-cards/:phraseCardId",
      status: 404,
      errorCode: "not-found",
    });
  });

  test("a validation failure emits its error code without the request body", async () => {
    const { logger, events } = recordingLogger();

    await testApiWithProbeRoutes({ logger }).handle(
      apiRequest("/probe/echo", {
        method: "POST",
        body: JSON.stringify({ politeParticle: "secret-particle", name: "Somchai" }),
      }),
    );

    expect(events()).toHaveLength(1);
    expect(events()[0]).toMatchObject({ status: 422, error: true, errorCode: "validation" });
    expect(JSON.stringify(events())).not.toContain("secret-particle");
    expect(JSON.stringify(events())).not.toContain("Somchai");
  });

  test("a masked crash emits internal with the original error as its cause", async () => {
    const { logger, events } = recordingLogger();

    await testApiWithProbeRoutes({ logger }).handle(apiRequest("/probe/crash"));

    expect(events()).toEqual([
      expect.objectContaining({
        route: "/api/v1/probe/crash",
        status: 500,
        error: true,
        errorName: "ApiError",
        errorCode: "internal",
        causeName: "TypeError",
      }),
    ]);
  });
});
