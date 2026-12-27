/** The progress of an account that this device still shows although nobody is signed in. */
export interface LeftProgress {
  /** Whether there is any. Without it Settings shows no row, so somebody without an account never sees one. */
  readonly isThere: () => boolean;
  /** Whether the account holds all of it. It rejects when the device cannot tell. */
  readonly isAllSent: () => Promise<boolean>;
  /** Removes it, and loads the app anew, empty. It rejects when nothing was removed. */
  readonly remove: () => Promise<void>;
}
