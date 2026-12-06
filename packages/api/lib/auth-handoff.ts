import { Elysia, status } from "elysia";
import * as z from "zod";
import type { authMacro } from "./auth.ts";
import { apiErrorBodySchema, type ApiErrorBody } from "./errors.ts";

/**
 * Hands a signed-in session from one browser (a Safari tab) to another that shares no storage
 * (the installed home-screen app). The app picks a secret handoff ID, the signed-in tab completes
 * it, and the app claims a one-time token exactly once.
 */
export type AuthHandoff = {
  complete(input: { handoffId: string; accessToken: string }): Promise<void>;
  claim(handoffId: string): Promise<string | undefined>;
};

export type AuthHandoffRoutesOptions = {
  auth: ReturnType<typeof authMacro>;
  authHandoff: AuthHandoff | undefined;
};

/**
 * `POST /auth-handoff/:handoffId/complete` (signed in) and `POST /auth-handoff/:handoffId/claim`.
 */
export function authHandoffRoutes({ auth, authHandoff }: AuthHandoffRoutesOptions) {
  const params = z.object({ handoffId: z.string().regex(/^[A-Za-z0-9_-]{32,128}$/) });

  return new Elysia({ prefix: "/auth-handoff" })
    .use(auth)
    .post(
      "/:handoffId/complete",
      {
        auth: true,
        params,
        response: { 200: z.object({ completed: z.literal(true) }), 404: apiErrorBodySchema },
      },
      async ({ params: { handoffId }, accessToken }) => {
        if (authHandoff === undefined) return notFound("Handoff is not configured.");
        await authHandoff.complete({ handoffId, accessToken });
        return { completed: true as const };
      },
    )
    .post(
      "/:handoffId/claim",
      {
        params,
        response: { 200: z.object({ oneTimeToken: z.string() }), 404: apiErrorBodySchema },
      },
      async ({ params: { handoffId } }) => {
        const oneTimeToken = await authHandoff?.claim(handoffId);
        if (oneTimeToken === undefined) return notFound("Sign-in has not finished yet.");
        return { oneTimeToken };
      },
    );
}

function notFound(message: string) {
  const body: ApiErrorBody = { error: { code: "not-found", message, issues: [] } };
  return status(404, body);
}
