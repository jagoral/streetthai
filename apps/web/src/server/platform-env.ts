import * as z from "zod";

/**
 * The server keys the platform spike needs. `authBaseUrl` falls back to the Railway public
 * domain, so a PR environment works without a per-PR `BETTER_AUTH_URL`.
 */
export function parsePlatformEnv(source: Readonly<Record<string, string | undefined>>) {
  const env = platformEnvSchema.parse(source);
  const authBaseUrl =
    env.BETTER_AUTH_URL ??
    (env.RAILWAY_PUBLIC_DOMAIN === undefined ? undefined : `https://${env.RAILWAY_PUBLIC_DOMAIN}`);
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
  BETTER_AUTH_SECRET: z.string().min(32),
  RESEND_API_KEY: z.string().startsWith("re_"),
  EMAIL_FROM: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
});
