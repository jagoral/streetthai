import * as z from "zod";

/**
 * The server keys the platform spike needs. A Railway PR environment inherits staging's
 * variables, so it always uses its own Railway domain as `authBaseUrl`.
 */
export function parsePlatformEnv(source: Readonly<Record<string, string | undefined>>) {
  const env = platformEnvSchema.parse(source);
  const railwayUrl =
    env.RAILWAY_PUBLIC_DOMAIN === undefined ? undefined : `https://${env.RAILWAY_PUBLIC_DOMAIN}`;
  const isPullRequest = /-pr-\d+$/.test(env.RAILWAY_ENVIRONMENT_NAME ?? "");
  const authBaseUrl = isPullRequest ? railwayUrl : (env.BETTER_AUTH_URL ?? railwayUrl);
  if (authBaseUrl === undefined) throw new MissingAuthBaseUrlError();
  return { ...env, authBaseUrl };
}

export type PlatformEnv = ReturnType<typeof parsePlatformEnv>;

export class MissingAuthBaseUrlError extends Error {
  override readonly name = "MissingAuthBaseUrlError";

  constructor() {
    super("Set BETTER_AUTH_URL, or run on Railway with a public domain.");
  }
}

const platformEnvSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  BETTER_AUTH_URL: z.url().optional(),
  RAILWAY_PUBLIC_DOMAIN: z.string().min(1).optional(),
  RAILWAY_ENVIRONMENT_NAME: z.string().optional(),
  BETTER_AUTH_SECRET: z.string().min(32),
  RESEND_API_KEY: z.string().startsWith("re_"),
  EMAIL_FROM: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
});
