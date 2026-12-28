export const savedTitle = "Saved";

/**
 * Where saves live. Without an account that is one device. Safari deletes what a page stored after seven days of
 * use without a tap on that page. An app on the Home Screen is not Safari, so the sentence holds there too.
 */
export const savedNotice = {
  onDevice:
    "Saved on this device only. Clearing your browser data removes them, and Safari can remove them after seven days without a visit. When you sign in, you can have them in your account too.",
  inAccount:
    "Saved on this device and, when you have a signal, in your account. You find them when you open the app on another phone or computer and sign in there.",
  /** The session of an account has ended by itself, and its progress is still here. */
  ofLastAccount:
    "This list is from the account that was last signed in on this device. What is learned here now is added to an account only when somebody signs in here and says that it is theirs.",
} as const;

/** What the first save says. */
export const savedWords = {
  onDevice: "Saved on this device",
  inAccount: "Saved. It goes to your account too.",
  ofLastAccount: "Saved on this device",
} as const;

export type SavedPlace = keyof typeof savedNotice;

export const nothingSavedTitle = "Nothing saved yet.";
export const nothingSavedHelp = "Tap the bookmark on a phrase to keep it here.";

/** The same on a desktop, where Save is a button above the phrase. */
export const nothingSavedHelpOnStage = "Press Save above a phrase to keep it here.";
