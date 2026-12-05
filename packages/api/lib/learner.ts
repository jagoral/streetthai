import { Elysia } from "elysia";
import * as z from "zod";
import type { authMacro } from "./auth.ts";

export const politeParticles = ["krap", "ka"] as const;

export const learnerSettingsSchema = z.object({
  politeParticle: z.enum(politeParticles),
});

export type LearnerSettings = z.infer<typeof learnerSettingsSchema>;

export type LearnerRoutesOptions = {
  auth: ReturnType<typeof authMacro>;
  now: () => Date;
};

/**
 * Learner routes: identity, settings, and the current Entitlement.
 */
export function learnerRoutes({ auth, now }: LearnerRoutesOptions) {
  const settingsByLearner = new Map<string, LearnerSettings>();

  return new Elysia({ prefix: "/learner" })
    .use(auth)
    .get(
      "/",
      {
        auth: true,
        response: { 200: z.object({ learnerId: z.string(), isAnonymous: z.boolean() }) },
      },
      ({ learner }) => learner,
    )
    .get(
      "/settings",
      { auth: true, response: { 200: learnerSettingsSchema } },
      ({ learner }) =>
        settingsByLearner.get(learner.learnerId) ?? { politeParticle: politeParticles[0] },
    )
    .put(
      "/settings",
      { auth: true, body: learnerSettingsSchema, response: { 200: learnerSettingsSchema } },
      ({ learner, body }) => {
        settingsByLearner.set(learner.learnerId, body);
        return body;
      },
    )
    .get(
      "/entitlement",
      {
        auth: true,
        response: {
          200: z.object({ kind: z.literal("free"), checkedAt: z.iso.datetime() }),
        },
      },
      () => ({ kind: "free" as const, checkedAt: now().toISOString() }),
    );
}
