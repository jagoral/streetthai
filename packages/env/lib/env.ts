import { z } from "zod";

export type Env = z.infer<typeof envSchema>;

export type EnvSource = Readonly<Record<string, string | undefined>>;

export class EnvError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(
      `Refusing to start, the environment is invalid:\n${problems.map((p) => `  - ${p}`).join("\n")}`,
    );
    this.name = "EnvError";
    this.problems = problems;
  }
}

/**
 * Validates the server environment once at boot. Throws an EnvError that names
 * each missing or malformed key, and never includes a value.
 */
export function parseEnv(source: EnvSource): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new EnvError(result.error.issues.map(describeIssue));
  }
  return result.data;
}

export const envKeys = (): readonly (keyof Env)[] => Object.keys(envShape) as (keyof Env)[];

const required = (prefix?: string) => {
  const base = z
    .string({ error: "is missing" })
    .trim()
    .min(1, { error: "is missing", abort: true });
  return prefix === undefined
    ? base
    : base.startsWith(prefix, { error: `must start with ${prefix}` });
};

const url = () => z.url({ error: "is missing or not a URL", protocol: /^https?$/ });

const envShape = {
  DATABASE_URL: z.url({ error: "is missing or not a postgres URL", protocol: /^postgres(ql)?$/ }),
  BETTER_AUTH_URL: url(),
  BETTER_AUTH_SECRET: required().min(32, { error: "must be at least 32 characters" }),
  RESEND_API_KEY: required("re_"),
  EMAIL_FROM: required(),
  PADDLE_ENVIRONMENT: z.enum(["sandbox", "production"], { error: "must be sandbox or production" }),
  PADDLE_API_KEY: required("pdl_"),
  PADDLE_CLIENT_TOKEN: required(),
  PADDLE_WEBHOOK_SECRET: required(),
  PADDLE_PRICE_PASS_90D: required("pri_"),
  PADDLE_PRICE_MONTHLY: required("pri_"),
  PADDLE_PRICE_ANNUAL: required("pri_"),
  AUDIO_PUBLIC_BASE_URL: url(),
  /** Railway writes it itself. Only `staging` and `production` work on subscriptions, never a preview. */
  RAILWAY_ENVIRONMENT_NAME: z.string().optional(),
};

const PADDLE_PREFIXES = {
  sandbox: { apiKey: "pdl_sdbx_", clientToken: "test_" },
  production: { apiKey: "pdl_live_", clientToken: "live_" },
} as const;

const envSchema = z.object(envShape).superRefine((env, ctx) => {
  const expected = PADDLE_PREFIXES[env.PADDLE_ENVIRONMENT];
  if (!env.PADDLE_API_KEY.startsWith(expected.apiKey)) {
    ctx.addIssue({
      code: "custom",
      path: ["PADDLE_API_KEY"],
      message: `must start with ${expected.apiKey} when PADDLE_ENVIRONMENT is ${env.PADDLE_ENVIRONMENT}`,
    });
  }
  if (!env.PADDLE_CLIENT_TOKEN.startsWith(expected.clientToken)) {
    ctx.addIssue({
      code: "custom",
      path: ["PADDLE_CLIENT_TOKEN"],
      message: `must start with ${expected.clientToken} when PADDLE_ENVIRONMENT is ${env.PADDLE_ENVIRONMENT}`,
    });
  }
});

function describeIssue(issue: z.core.$ZodIssue): string {
  const key = issue.path.join(".") || "(root)";
  return `${key} ${issue.message}`;
}
