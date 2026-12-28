/** The progress of an account whose session has ended, hidden or still in sight, as Settings needs it. */
export interface RemovableProgress {
  /** Whether there is any. Without it Settings shows no row, so somebody without an account never sees one. */
  readonly isThere: () => boolean;
  /** Whether the account holds all of it. It rejects when the device cannot tell. */
  readonly isAllSent: () => Promise<boolean>;
  /** Removes it, and loads the app anew, empty. It rejects when nothing was removed. */
  readonly remove: () => Promise<void>;
}

export interface LeftProgress extends RemovableProgress {
  /** Keeps it for its owner, unseen, and loads the app anew, empty. */
  readonly leave: () => Promise<void>;
  /** A hint of the account whose phrases the app has just hidden, until somebody has answered or signed in. */
  readonly hidden: () => string | undefined;
  /** It is not theirs, so the app is empty from now on. What is hidden stays for its owner. */
  readonly startEmpty: () => void;
  /** Whether there is a question whose it is: until an answer when it is hidden, and otherwise once a day. */
  readonly isToAsk: () => boolean;
  /** Notes that the question was closed today. */
  readonly noteAsked: () => void;
}
