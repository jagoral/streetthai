export type SignInReason = "paywall" | "restore" | "settings";

export interface SignInCopy {
  readonly title: string;
  readonly description: string;
}

/** The row in Settings that opens the sign-in: what an account is for. */
export const signInRowDetail = "An account keeps your Thailand Pass and your progress";

const passWorks = {
  phone: "Your pass is saved to your account, so it works on any phone.",
  device: "Your pass is saved to your account, so it works on any device.",
} as const;

/** What an account keeps, for somebody who is signed in. */
const keeps =
  "If you have a Thailand Pass, it is in your account. Your saved phrases and your progress go there when you have a signal. On other devices, sign in, and you find them there.";

/** What the account page says. It is true without a signal too. */
export const accountCopy = {
  phone: {
    keeps,
    cannotRead:
      "This phone cannot read your saved phrases right now, so nothing is sent to your account. What you have saved stays on this phone. Close the app and open it again.",
    signOut:
      "After you sign out, the app starts empty. Your phrases, progress and pass come back when you sign in again. You may have to enter your name, country, work and food choices again. If the app cannot send everything first, it tells you and keeps your progress here, hidden.",
    deletion:
      "When we delete your account, you also lose your saved phrases, progress and Thailand Pass. A copy of your progress can stay on devices where you used the app. After the deletion, choose “Remove progress from this phone” in Settings there, or delete the website data of StreetThai in the browser. We answer within one month.",
  },
  device: {
    keeps,
    cannotRead:
      "This device cannot read your saved phrases right now, so nothing is sent to your account. What you have saved stays on this device. Close the app and open it again.",
    signOut:
      "After you sign out, the app starts empty. Your phrases, progress and pass come back when you sign in again. You may have to enter your name, country, work and food choices again. If the app cannot send everything first, it tells you and keeps your progress here, hidden.",
    deletion:
      "When we delete your account, you also lose your saved phrases, progress and Thailand Pass. A copy of your progress can stay on devices where you used the app. After the deletion, choose “Remove progress from this device” in Settings there, or delete the website data of StreetThai in the browser. We answer within one month.",
  },
} as const;

const keepsForYou =
  "An account keeps your Thailand Pass, your saved phrases and your progress. You find them on every phone and computer where you sign in.";

/** Somebody who shares a device must know this before they sign in. */
const isAdded = {
  phone:
    "What was learned on this phone without an account is added only if you say that it is yours.",
  device:
    "What was learned on this device without an account is added only if you say that it is yours.",
} as const;

const paidEmail = "Use the email that you started it with.";

/** What signing in says on a phone, by what the Learner wanted. */
export const signInCopy: Record<SignInReason, SignInCopy> = {
  paywall: {
    title: "Sign in to continue",
    description: `${passWorks.phone} ${isAdded.phone}`,
  },
  restore: {
    title: "Sign in to your pass",
    description: `${paidEmail} ${isAdded.phone}`,
  },
  settings: {
    title: "Sign in",
    description: `${keepsForYou} ${isAdded.phone}`,
  },
};

/** The same at a computer, which is a device and not a phone. */
export const desktopSignInCopy: Record<SignInReason, SignInCopy> = {
  paywall: {
    title: signInCopy.paywall.title,
    description: `${passWorks.device} ${isAdded.device}`,
  },
  restore: {
    title: signInCopy.restore.title,
    description: `${paidEmail} ${isAdded.device}`,
  },
  settings: {
    title: signInCopy.settings.title,
    description: `${keepsForYou} ${isAdded.device}`,
  },
};
