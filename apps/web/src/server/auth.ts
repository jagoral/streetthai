import { betterAuth, type BetterAuthOptions } from "better-auth";
import { bearer } from "better-auth/plugins/bearer";
import { emailOTP } from "better-auth/plugins/email-otp";
import { oneTimeToken } from "better-auth/plugins/one-time-token";
import type { PlatformEnv } from "./platform-env.ts";

/**
 * Better Auth for StreetThai: email code and Google sign-in, bearer sessions for the PWA and the
 * NitroUI app, and one-time tokens for the Safari-to-installed-app handoff.
 */
export function createAuth({
  env,
  database,
  sendEmail,
}: {
  env: Pick<
    PlatformEnv,
    "authBaseUrl" | "BETTER_AUTH_SECRET" | "GOOGLE_CLIENT_ID" | "GOOGLE_CLIENT_SECRET"
  >;
  database: BetterAuthOptions["database"];
  sendEmail: (message: { to: string; subject: string; text: string }) => Promise<void>;
}) {
  return betterAuth({
    baseURL: env.authBaseUrl,
    basePath: "/api/v1/auth",
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.authBaseUrl],
    database,
    socialProviders:
      env.GOOGLE_CLIENT_ID === undefined || env.GOOGLE_CLIENT_SECRET === undefined
        ? {}
        : {
            google: {
              clientId: env.GOOGLE_CLIENT_ID,
              clientSecret: env.GOOGLE_CLIENT_SECRET,
            },
          },
    plugins: [
      bearer(),
      oneTimeToken({ expiresIn: 3, storeToken: "hashed" }),
      emailOTP({
        otpLength: 6,
        expiresIn: 600,
        async sendVerificationOTP({ email, otp }) {
          await sendEmail({
            to: email,
            subject: `${otp} is your StreetThai code`,
            text: `Your StreetThai sign-in code is ${otp}. It expires in 10 minutes.`,
          });
        },
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
