import { describe, expect, test } from "vitest";
import * as z from "zod";
import { apiErrorCodes } from "../index.ts";
import { createTestApi } from "./fixtures.ts";

const operationSchema = z.object({
  responses: z.record(z.string(), z.unknown()).default({}),
  requestBody: z.unknown().optional(),
  security: z.array(z.record(z.string(), z.array(z.string()))).optional(),
});
const openApiDocumentSchema = z.object({
  openapi: z.string(),
  paths: z.record(z.string(), z.record(z.string(), operationSchema)),
  components: z.object({ securitySchemes: z.record(z.string(), z.unknown()) }),
});
const errorResponseSchema = z.object({
  content: z.object({
    "application/json": z.object({
      schema: z.object({
        properties: z.object({
          error: z.object({
            properties: z.object({ code: z.object({ enum: z.array(z.string()) }) }),
          }),
        }),
      }),
    }),
  }),
});

describe("OpenAPI document generated from the Zod schemas", () => {
  test("lists every route with each status it can answer, errors included", async () => {
    const document = await readOpenApiDocument();

    expect(document.openapi).toBe("3.1.2");
    expect(responseStatusesByOperation(document)).toEqual({
      "GET /api/v1/health": ["200", "422", "500"],
      "GET /api/v1/learner/": ["200", "401", "422", "500"],
      "GET /api/v1/learner/settings": ["200", "401", "422", "500"],
      "PUT /api/v1/learner/settings": ["200", "401", "422", "500"],
      "GET /api/v1/learner/entitlement": ["200", "401", "422", "500"],
      "GET /api/v1/memory-bank/phrase-cards/": ["200", "401", "422", "500"],
      "POST /api/v1/memory-bank/phrase-cards/": ["201", "401", "409", "422", "500"],
      "GET /api/v1/memory-bank/phrase-cards/{phraseCardId}": ["200", "401", "404", "422", "500"],
      "DELETE /api/v1/memory-bank/phrase-cards/{phraseCardId}": ["200", "401", "404", "422", "500"],
      "POST /api/v1/capture/decode/stream": ["422", "500"],
      "GET /api/v1/audio-clips/{audioClipId}": ["404", "422", "500"],
      "POST /api/v1/sync/learner-settings/pull": ["200", "401", "422", "500"],
      "POST /api/v1/sync/learner-settings/push": ["200", "401", "422", "500"],
      "GET /api/v1/sync/learner-settings/stream": ["401", "422", "500"],
      "POST /api/v1/auth-handoff/{handoffId}/complete": ["200", "401", "404", "422", "500"],
      "POST /api/v1/auth-handoff/{handoffId}/claim": ["200", "404", "422", "500"],
    });
  });

  test("renders the shared error body with its closed code union for every error status", async () => {
    const document = await readOpenApiDocument();
    const readCard = document.paths["/api/v1/memory-bank/phrase-cards/{phraseCardId}"]?.["get"];

    for (const status of ["401", "404", "422", "500"]) {
      const response = errorResponseSchema.parse(readCard?.responses[status]);
      expect(
        response.content["application/json"].schema.properties.error.properties.code.enum,
      ).toEqual([...apiErrorCodes]);
    }
  });

  test("marks every auth macro route with the bearer security scheme", async () => {
    const document = await readOpenApiDocument();

    expect(document.components.securitySchemes).toHaveProperty("bearerAuth");
    expect(document.paths["/api/v1/learner/"]?.["get"]?.security).toEqual([{ bearerAuth: [] }]);
    expect(document.paths["/api/v1/health"]?.["get"]?.security).toBeUndefined();
  });
});

async function readOpenApiDocument() {
  const response = await createTestApi().handle(
    new Request("http://localhost/api/v1/openapi/json"),
  );
  return openApiDocumentSchema.parse(await response.json());
}

function responseStatusesByOperation(document: z.infer<typeof openApiDocumentSchema>) {
  return Object.fromEntries(
    Object.entries(document.paths).flatMap(([path, operations]) =>
      Object.entries(operations).map(([method, operation]) => [
        `${method.toUpperCase()} ${path}`,
        Object.keys(operation.responses),
      ]),
    ),
  );
}
