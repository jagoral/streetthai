export type SignInReason = "paywall" | "restore" | "settings";

export interface SignInCopy {
  readonly title: string;
  readonly description: string;
}

/** The row in Settings that opens the sign-in: what an account is for. */
export const signInRowDetail = "An account keeps your Thailand Pass";

const passWorks = {
  phone: "Your pass is saved to your account, so it works on any phone.",
  device: "Your pass is saved to your account, so it works on any device.",
} as const;

const staysHere = {
  phone: "Your saved phrases and your progress stay on this phone.",
  device: "Your saved phrases and your progress stay on this device.",
} as const;

/** What an account keeps and what it does not, for as long as saves and progress do not sync. */
export const accountKeeps = {
  phone: `${passWorks.phone} ${staysHere.phone}`,
  device: `${passWorks.device} ${staysHere.device}`,
} as const;

/** What signing in says on a phone, by what the Learner wanted. */
export const signInCopy: Record<SignInReason, SignInCopy> = {
  paywall: {
    title: "Sign in to continue",
    description: passWorks.phone,
  },
  restore: {
    title: "Sign in to your pass",
    description: "Use the email you paid with.",
  },
  settings: {
    title: "Sign in",
    description: `${signInRowDetail}, so you can use it on another phone. ${staysHere.phone}`,
  },
};

/** The same at a computer, which is a device and not a phone. */
export const desktopSignInCopy: Record<SignInReason, SignInCopy> = {
  paywall: {
    title: signInCopy.paywall.title,
    description: passWorks.device,
  },
  restore: signInCopy.restore,
  settings: {
    title: signInCopy.settings.title,
    description: `${signInRowDetail}, so you can use it on another device. ${staysHere.device}`,
  },
};
