/** One save of a phrase, as the account holds it. A phrase is saved while one of its saves is not removed. */
export interface AccountSave {
  /** Random, given by the device that saved. */
  readonly id: string;
  /** The id of the Phrase Card when it was saved. */
  readonly phraseId: string;
  /** Orders the phrases, and nothing else: a clock can be wrong. */
  readonly savedAt: string;
  /** Only ever becomes true. */
  readonly isRemoved: boolean;
}

/**
 * What a device knows of a save. `arrived`: the account has it, and the Memory Bank may not show it yet.
 * `shown`: the Memory Bank shows it, so a removal means it too. `hiding`: another device removed it, and the
 * Memory Bank may still show it. `ended`: it is removed here as well.
 */
export type KnownSaveState = "arrived" | "shown" | "hiding" | "ended";

/** A save in the record of one device. */
export interface KnownSave extends Omit<AccountSave, "isRemoved"> {
  readonly state: KnownSaveState;
}

/** The document of a phrase in the Memory Bank, removed ones included. */
export interface BankPhrase {
  readonly id: string;
  readonly savedAt: string;
  readonly isRemoved: boolean;
}

/** What the Memory Bank must change so that it shows what the record says. */
export interface BankChanges {
  /** Phrases to save with exactly this time, also in place of a document with another one. */
  readonly save: readonly Pick<BankPhrase, "id" | "savedAt">[];
  /** The ids of phrases to remove. */
  readonly remove: readonly string[];
}

/** Everything that is known on one side or on the other. A save that is removed on one side is removed. */
export function joinSaves(
  one: readonly AccountSave[],
  other: readonly AccountSave[],
): readonly AccountSave[] {
  const joined = new Map(one.map((save) => [save.id, save]));
  for (const save of other) {
    const known = joined.get(save.id);
    joined.set(
      save.id,
      known === undefined ? save : { ...known, isRemoved: known.isRemoved || save.isRemoved },
    );
  }
  return [...joined.values()];
}

/**
 * The record once an answer of the account came. `settleSaves` goes before it, because an Undo that is not in the
 * record yet has the time of an old save, and would be taken for one that arrives. `toShow` follows.
 */
export function receiveSaves(
  known: readonly KnownSave[],
  answer: readonly AccountSave[],
): readonly KnownSave[] {
  const record = new Map(known.map((save) => [save.id, save]));
  for (const { isRemoved, ...save } of answer) {
    const before = record.get(save.id);
    record.set(save.id, { ...save, state: stateAfter(before?.state, isRemoved) });
  }
  return [...record.values()];
}

/**
 * The record once it has read the Memory Bank, where the Learner saves and removes. A removal ends every save that
 * was shown and none that only arrived. A document with the time of a save that arrived shows that save. A document that is missing ends nothing: the browser dropped it.
 * A phrase that is saved without a save in the record gets a new one, also after an Undo, which
 * brings back the old time. Call it before a request and before its answer is joined, once every tap that waits is
 * carried out, and while no other tap can change the Memory Bank. `newId` returns a random id.
 */
export function settleSaves(
  known: readonly KnownSave[],
  bank: readonly BankPhrase[],
  newId: () => string,
): readonly KnownSave[] {
  const documents = new Map(bank.map((phrase) => [phrase.id, phrase]));
  const settled = known.map((save) => {
    const state = settledState(save, documents.get(save.phraseId));
    return state === save.state ? save : { ...save, state };
  });
  const added = bank
    .filter(
      ({ id, savedAt, isRemoved }) =>
        !isRemoved &&
        !known.some(
          (save) => save.phraseId === id && save.savedAt === savedAt && save.state !== "ended",
        ),
    )
    .map(({ id, savedAt }): KnownSave => ({ id: newId(), phraseId: id, savedAt, state: "shown" }));
  return [...settled, ...added];
}

/** What the Memory Bank must change. It is written before `markShown`, so that a crash in between loses nothing. */
export function toShow(known: readonly KnownSave[], bank: readonly BankPhrase[]): BankChanges {
  const documents = new Map(bank.map((phrase) => [phrase.id, phrase]));
  const save: Pick<BankPhrase, "id" | "savedAt">[] = [];
  const remove: string[] = [];
  for (const [id, saves] of Map.groupBy(known, ({ phraseId }) => phraseId)) {
    const document = documents.get(id);
    const isShown = document !== undefined && !document.isRemoved;
    const times = saves.filter(({ state }) => isLive(state)).map(({ savedAt }) => savedAt);
    const newest = times.toSorted().at(-1);
    if (newest === undefined) {
      if (isShown && saves.some(({ state }) => state === "hiding")) remove.push(id);
    } else if (!isShown || !times.includes(document.savedAt)) {
      save.push({ id, savedAt: newest });
    }
  }
  return { save, remove };
}

/** The record once the Memory Bank shows it. */
export function markShown(known: readonly KnownSave[]): readonly KnownSave[] {
  return known.map((save) => {
    if (save.state === "arrived") return { ...save, state: "shown" };
    return save.state === "hiding" ? { ...save, state: "ended" } : save;
  });
}

function stateAfter(before: KnownSaveState | undefined, isRemoved: boolean): KnownSaveState {
  if (!isRemoved) return before ?? "arrived";
  return before === undefined || before === "ended" ? "ended" : "hiding";
}

function settledState(
  { state, savedAt }: KnownSave,
  document: BankPhrase | undefined,
): KnownSaveState {
  if (state === "ended") return state;
  if (document === undefined) return state === "hiding" ? "ended" : "arrived";
  if (state === "arrived") {
    return !document.isRemoved && document.savedAt === savedAt ? "shown" : state;
  }
  return document.isRemoved ? "ended" : state;
}

function isLive(state: KnownSaveState): boolean {
  return state === "arrived" || state === "shown";
}
