import { SignJWT } from "jose";
import {
  createApi,
  createMemoryLearnerSettingsStore,
  createScriptedLanguageModel,
  createSupabaseAccessTokenVerifier,
  type ApiAdapters,
} from "../index.ts";

export const testIssuer = "https://test-project.supabase.co/auth/v1";
export const testSecret = new TextEncoder().encode("test-only-hs256-secret-32-bytes-long!");
export const fixedNow = new Date("2026-12-05T10:00:00.000Z");
export const decodeChunks = ["Sa", "wat", "dee"] as const;

export function createTestApi(overrides: Partial<ApiAdapters> = {}) {
  let nextId = 0;
  return createApi({
    now: () => fixedNow,
    generateId: () => `id-${++nextId}`,
    languageModel: createScriptedLanguageModel({
      chunks: decodeChunks,
      waitBetweenChunks: async () => {},
    }),
    verifyAccessToken: createSupabaseAccessTokenVerifier({
      key: testSecret,
      issuer: testIssuer,
      now: () => fixedNow,
    }),
    learnerSettingsStore: createMemoryLearnerSettingsStore({ now: () => fixedNow }),
    ...overrides,
  });
}

export async function signAccessToken({
  sub = "learner-1",
  issuer = testIssuer,
  expiresAt = new Date(fixedNow.getTime() + 3_600_000),
  secret = testSecret,
}: {
  sub?: string;
  issuer?: string;
  expiresAt?: Date;
  secret?: Uint8Array;
} = {}): Promise<string> {
  return new SignJWT({ role: "authenticated", is_anonymous: false })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setIssuer(issuer)
    .setAudience("authenticated")
    .setIssuedAt(Math.floor(fixedNow.getTime() / 1000))
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(secret);
}

export function apiRequest(
  path: string,
  { method = "GET", token, body }: { method?: string; token?: string; body?: unknown } = {},
): Request {
  const headers = new Headers();
  if (token !== undefined) headers.set("authorization", `Bearer ${token}`);
  if (body !== undefined) headers.set("content-type", "application/json");
  return new Request(`http://localhost/api/v1${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
