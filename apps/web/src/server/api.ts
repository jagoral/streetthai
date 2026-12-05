import {
  createApi,
  createScriptedLanguageModel,
  createSupabaseAccessTokenVerifier,
  InvalidAccessTokenError,
  type AccessTokenVerifier,
} from "@streetthai/api";
import { env } from "elysia";
import * as z from "zod";

const supabaseEnvSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_JWT_SECRET: z.string().min(32),
});

/**
 * Server composition root: the API with its production adapters, served by `routes/api/$.ts`.
 */
export const api = createApi({
  now: () => new Date(),
  generateId: () => crypto.randomUUID(),
  // SHORTCUT: a scripted 3-chunk fake model, no real decode; replace when the Capture decoder ships.
  languageModel: createScriptedLanguageModel({
    chunks: ["Sa", "wat", "dee"],
    waitBetweenChunks: () => new Promise((resolve) => setTimeout(resolve, 300)),
  }),
  verifyAccessToken: accessTokenVerifierFromEnv(),
});

function accessTokenVerifierFromEnv(): AccessTokenVerifier {
  const parsed = supabaseEnvSchema.safeParse(env);
  if (!parsed.success) {
    return async () => {
      throw new InvalidAccessTokenError();
    };
  }
  return createSupabaseAccessTokenVerifier({
    key: new TextEncoder().encode(parsed.data.SUPABASE_JWT_SECRET),
    issuer: `${parsed.data.SUPABASE_URL}/auth/v1`,
    now: () => new Date(),
  });
}
