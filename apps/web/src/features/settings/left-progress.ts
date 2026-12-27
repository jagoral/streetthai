/** The progress of an account that this device still shows although nobody is signed in, as Settings needs it. */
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
  /** Whether nobody has closed the question whose it is today. */
  readonly isToAsk: () => boolean;
  /** Notes that the question was closed today. */
  readonly noteAsked: () => void;
}
