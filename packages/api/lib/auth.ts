import { Elysia } from "elysia";
import { jwtVerify, type JWTVerifyGetKey } from "jose";
import * as z from "zod";
import { apiErrorBodySchema, InvalidAccessTokenError, MissingAccessTokenError } from "./errors.ts";

/**
 * The verified identity of the Learner behind a Supabase access token.
 */
export type LearnerIdentity = {
  learnerId: string;
  isAnonymous: boolean;
};

/**
 * Verifies a bearer access token, resolving the Learner identity or rejecting with
 * `InvalidAccessTokenError`.
 */
export type AccessTokenVerifier = (accessToken: string) => Promise<LearnerIdentity>;

export type SupabaseAccessTokenVerifierOptions = {
  /** HS256 shared secret bytes, or a JWKS key getter such as `createRemoteJWKSet`. */
  key: Uint8Array | JWTVerifyGetKey;
  /** Supabase Auth issuer, `https://<project-ref>.supabase.co/auth/v1`. */
  issuer: string;
  now: () => Date;
};

/**
 * Builds an `AccessTokenVerifier` for Supabase Auth access tokens (audience `authenticated`).
 */
export function createSupabaseAccessTokenVerifier({
  key,
  issuer,
  now,
}: SupabaseAccessTokenVerifierOptions): AccessTokenVerifier {
  return async (accessToken) => {
    try {
      const { payload } = await jwtVerify(accessToken, key, {
        issuer,
        audience: "authenticated",
        algorithms: ["HS256", "ES256", "RS256"],
        currentDate: now(),
      });
      const claims = supabaseClaimsSchema.parse(payload);
      return { learnerId: claims.sub, isAnonymous: claims.is_anonymous };
    } catch (error) {
      throw new InvalidAccessTokenError({ cause: error });
    }
  };
}

/**
 * Elysia plugin adding the `auth` route macro: `{ auth: true }` requires a valid
 * `Authorization: Bearer` access token, derives `learner`, and declares the 401 response.
 */
export function authMacro(verifyAccessToken: AccessTokenVerifier) {
  return new Elysia().macro({
    auth: {
      headers: z.object({ authorization: z.string().optional() }),
      response: { 401: apiErrorBodySchema },
      detail: { security: [{ bearerAuth: [] }] },
      derive: async ({ headers }) => ({
        learner: await verifyAccessToken(bearerToken(headers.authorization)),
      }),
    },
  });
}

const supabaseClaimsSchema = z.object({
  sub: z.string().min(1),
  role: z.literal("authenticated"),
  is_anonymous: z.boolean().default(false),
});

function bearerToken(authorization: string | undefined): string {
  const match = /^Bearer (\S+)$/i.exec(authorization ?? "");
  if (match?.[1] === undefined) throw new MissingAccessTokenError();
  return match[1];
}
