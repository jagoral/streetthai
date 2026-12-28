/** The progress of one account whose session has ended, hidden or still in sight, as Settings needs it. */
export interface RemovableProgress {
  /** Tells it apart from the others here. */
  readonly id: string;
  /** A hint of the account, such as `to…n@gmail.com`. `undefined` where the session ended before the app kept one. */
  readonly hint: string | undefined;
  /** Whether the account holds all of it. It rejects when the device cannot tell. */
  readonly isAllSent: () => Promise<boolean>;
  /** Removes it, and loads the app anew, empty. It rejects when nothing was removed. */
  readonly remove: () => Promise<void>;
}

export interface RemovableOffer {
  /** One for each account. Where there is none, Settings shows no row, so somebody without an account never sees one. */
  readonly toRemove: () => readonly RemovableProgress[];
}

/** Progress of an account that its owner has left here, unseen. */
export interface HiddenProgress {
  readonly id: string;
  /** `undefined` after a sign-out, because the app then keeps nothing of the address. */
  readonly hint: string | undefined;
}

export interface ProgressHere {
  /**
   * Whether the account of whoever is signed in holds everything. `asked` while the app asks whose the phrases are, because
   * nothing is sent before the answer. `undefined` when nobody is signed in, or nobody can tell.
   */
  readonly isAllSent: boolean | "asked" | undefined;
  /** Hidden progress of others, without what `toRemove` has. */
  readonly others: readonly HiddenProgress[];
  /** How many phrases of nobody wait here, unseen, for a sign-in. 0 while somebody is signed in, who is asked instead. */
  readonly ofNobody: number;
}

/** What Settings shows of it. */
export type SettingsProgress = Pick<LeftProgress, "toRemove" | "look">;

export interface LeftProgress extends RemovableOffer {
  readonly look: () => Promise<ProgressHere>;
  /** Keeps it for its owner, unseen, and loads the app anew, empty. */
  readonly leave: () => Promise<void>;
  /** A hint of the account whose phrases the app has just hidden, until somebody has answered or signed in. */
  readonly hidden: () => string | undefined;
  /** It is not theirs, so the app is empty from now on. What is hidden stays for its owner. */
  readonly startEmpty: () => void;
  /** After a sign-out, until somebody has read it: whether the account held everything then. */
  readonly signedOut: () => "all" | "some" | undefined;
  readonly forgetSignOut: () => void;
  /**
   * Whether there is something to say: a sign-out that nobody has read about, or the question whose progress it is, until an
   * answer when it is hidden, and otherwise once a day.
   */
  readonly isToAsk: () => boolean;
  /** Notes that the question was closed today. */
  readonly noteAsked: () => void;
}
