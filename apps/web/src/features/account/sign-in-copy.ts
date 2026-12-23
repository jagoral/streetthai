export type SignInReason = "paywall" | "restore" | "settings";

export interface SignInCopy {
  readonly title: string;
  readonly description: string;
}

/** What signing in says on a phone, by what the Learner wanted. */
export const signInCopy: Record<SignInReason, SignInCopy> = {
  paywall: {
    title: "Sign in to continue",
    description: "Your pass is saved to your account, so it works on any phone.",
  },
  restore: {
    title: "Sign in to your pass",
    description: "Use the email you paid with.",
  },
  settings: {
    title: "Sign in",
    description: "Keep your progress and use it on another phone.",
  },
};

/** The same at a computer, which is a device and not a phone. */
export const desktopSignInCopy: Record<SignInReason, SignInCopy> = {
  paywall: {
    title: signInCopy.paywall.title,
    description: "Your pass is saved to your account, so it works on any device.",
  },
  restore: signInCopy.restore,
  settings: {
    title: signInCopy.settings.title,
    description: "Keep your progress and use it on another device.",
  },
};
