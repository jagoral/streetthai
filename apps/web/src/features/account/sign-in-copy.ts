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
  "Your pass, your saved phrases and your progress are in your account. You find them on every phone and computer where you sign in.";

/** What the account page says. It is true without a signal too. */
export const accountCopy = {
  phone: {
    keeps,
    cannotRead:
      "This phone cannot read your saved phrases right now, so nothing is sent to your account. What you have saved stays on this phone. Close the app and open it again.",
    signOut:
      "After you sign out, the app starts empty. Your progress is removed from this phone once all of it is in your account. Until then it waits here, unseen. Your phrases, progress and pass come back when you sign in again. You may have to enter your name, country, work and food choices again.",
    deletion:
      "When we delete your account, you also lose your saved phrases, your progress and your Thailand Pass. A copy of your progress can stay on phones and computers where you used the app. After the deletion, open Settings there and choose “Remove progress from this phone”, or delete the website data of StreetThai in the browser.",
  },
  device: {
    keeps,
    cannotRead:
      "This device cannot read your saved phrases right now, so nothing is sent to your account. What you have saved stays on this device. Close the app and open it again.",
    signOut:
      "After you sign out, the app starts empty. Your progress is removed from this device once all of it is in your account. Until then it waits here, unseen. Your phrases, progress and pass come back when you sign in again. You may have to enter your name, country, work and food choices again.",
    deletion:
      "When we delete your account, you also lose your saved phrases, your progress and your Thailand Pass. A copy of your progress can stay on phones and computers where you used the app. After the deletion, open Settings there and choose “Remove progress from this device”, or delete the website data of StreetThai in the browser.",
  },
} as const;

const keepsForYou =
  "An account keeps your Thailand Pass, your saved phrases and your progress. You find them on every phone and computer where you sign in.";

/** Somebody who shares a device must know this before they sign in. */
const isAdded = {
  phone:
    "If nobody has signed in on this phone before, what was learned here is added to your account, also if somebody else learned it. Otherwise, the app asks you first.",
  device:
    "If nobody has signed in on this device before, what was learned here is added to your account, also if somebody else learned it. Otherwise, the app asks you first.",
} as const;

const paidEmail = "Use the email you paid with.";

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
