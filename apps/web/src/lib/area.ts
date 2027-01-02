import type { SessionStore } from "../billing/session-store.ts";
import type { InTurn } from "./in-turn.ts";

/** The part of `localStorage` that an area has for itself. */
export type AreaStorage = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

/**
 * The place of one owner in a browser that several people can use: their keys and their database. The first
 * area has the names from before there were areas. ADR-0008 has the rules.
 */
export interface Area {
  /** Throws when the browser blocks storage, as `localStorage` does, and a `StorageLostError` after a loss. */
  readonly openStorage: () => AreaStorage;
  readonly databaseName: () => string;
  /** What stands in front of its keys. Throws when the browser blocks storage. */
  readonly prefix: () => string;
  /** Whether the browser has dropped `localStorage` since this tab opened it. */
  readonly isLost: () => boolean;
}

/** Holds what stands in front of each key of the current area, such as `area-1f0c:`. The first one has none. */
export const areaKey = "streetthai.area.v1";

/** Holds the id of the account that an area belongs to. Without it, the area belongs to nobody yet. */
export const ownerKey = "streetthai.owner.v1";

/** Stands in an area whose owner removed their progress from this device. It is deleted and never opened again. */
export const removedKey = "streetthai.removed.v1";

/**
 * Says with which sign-in the record of an area goes on. After any other sign-in, also one in a tab with an older
 * version, the app cannot know who learned here meanwhile, and asks before it sends anything.
 */
export const vouchedKey = "streetthai.vouched.v1";

/**
 * Stands in an area without an owner and holds the id of the only account that is asked about it, because it may hold
 * progress of that account.
 */
export const offeredToKey = "streetthai.offered-to.v1";

/**
 * Stands in an area of an account that somebody left while the app did not know who had learned there last, as after its
 * session had ended. `partLeftAreas` then looks for what is not of the owner. With `ofOwner` it is known that all of it is
 * theirs, and only not noted yet.
 */
export const toPartKey = "streetthai.to-part.v1";
export const ofOwner = "owner";

/**
 * Stands in an area that belonged to nobody until its owner signed in there. So before the app notes anything for them, it
 * is known that they did not learn it while they were signed in. Where this is missing, and a record too, the area is from
 * a release that noted neither, and what lies there is the owner's as far as anybody can know.
 */
export const guestsFirstKey = "streetthai.guests-first.v1";

/**
 * Stands in an area whose owner has learned something there that could not be noted before their session ended. Nobody can
 * tell it from what is learned there later, so only the owner is asked about the area.
 */
export const onlyOwnerKey = "streetthai.only-owner.v1";

/**
 * Stands in an area whose session the server has ended, with a hint of the address of its owner. Nobody sees the area until
 * they sign in again, and it is deleted only when somebody removes it in Settings: `ended-area.ts`.
 */
export const endedKey = "streetthai.ended.v1";

/** Stands beside `endedKey` and holds the empty area in which the app asks whose account it was, until there is an answer. */
export const asksInKey = "streetthai.asks-in.v1";

/** Notes that, when everything here is known to be of whoever is signed in. */
export function leaveToOwner(area: Area, session: Pick<SessionStore, "read">): void {
  const signedIn = session.read();
  if (signedIn === null) return;
  const storage = area.openStorage();
  const isTheirs = storage.getItem(ownerKey) === signedIn.learnerId;
  if (isTheirs && isVouched(storage, signedIn.token)) storage.setItem(onlyOwnerKey, "1");
}

/** Notes that everything in this area is of the person who has just signed in with this token. */
export function vouch(storage: Pick<AreaStorage, "setItem">, token: string): void {
  storage.setItem(vouchedKey, markOf(token));
}

export function isVouched(storage: Pick<AreaStorage, "getItem">, token: string): boolean {
  return storage.getItem(vouchedKey) === markOf(token);
}

/** Tells two tokens apart. The mark outlives the session, so it must not hold the token. */
function markOf(token: string): string {
  let mark = 0x811c9dc5;
  for (const letter of token) mark = Math.imul(mark ^ (letter.codePointAt(0) ?? 0), 0x01000193);
  return (mark >>> 0).toString(36);
}

/**
 * Stands in front of a random name, and the key says that this is still the same storage. A browser that drops
 * `localStorage` drops it too, so a tab that knew it notices. Two tabs that start at once can each write one. Neither
 * replaces the other, or that would look like a loss.
 */
export const storageKey = "streetthai.storage.v1:";

/**
 * Stands in front of the id of an account whose payment the server may not know of yet. It belongs to the device,
 * because it must outlive an area: a sign-out can lead to the deletion of the one in which somebody paid.
 */
export const paymentNoteKey = "streetthai.payment.v1:";

/** Stands on the device until somebody has looked for databases of later areas that a loss left without keys. */
export const laterAreasKey = "streetthai.look-around.v1";

/** Stands in a later area whose keys a loss took, so that something leads to its database again. */
export const foundKey = "streetthai.found.v1";

/**
 * Gives the storage its name. One without any key of a person belongs to a new device, or to one that has lost its keys and kept
 * its databases. Then somebody looks for databases of later areas. Call it before anything else reads or writes a key.
 */
export function noteStorage(openAll: () => AreaStorage, newName: () => string): void {
  try {
    const all = openAll();
    if (nameIn(all) !== null) return;
    if (keysOf(all).some(isOfFirstArea)) all.setItem(storageKey + newName(), "1");
    else beginStorage(all, newName);
  } catch {
    return;
  }
}

/** Marks a storage in which nothing is left. The name comes last, so that a stop in between begins again. */
export function beginStorage(all: AreaStorage, newName: () => string): void {
  all.setItem(laterAreasKey, "1");
  all.setItem(storageKey + newName(), "1");
}

/** The key with the name of this storage, or `null` when it has none. */
export function nameIn(all: AreaStorage): string | null {
  return keysOf(all).find((key) => key.startsWith(storageKey)) ?? null;
}

export function keysOf(all: AreaStorage): readonly string[] {
  return Array.from({ length: all.length }, (_, index) => all.key(index) ?? "");
}

/** The keys of the first area have nothing in front, like those that belong to the device. */
export function isOfFirstArea(key: string): boolean {
  return (
    key.startsWith("streetthai.") &&
    !key.startsWith(storageKey) &&
    !key.startsWith(paymentNoteKey) &&
    !ofTheDevice.has(key)
  );
}

/** What stays on the device, whoever uses it: the pointer, and the settings that the router opens for the device. */
const ofTheDevice: ReadonlySet<string> = new Set([
  areaKey,
  laterAreasKey,
  "streetthai.click-sounds.v1",
  "streetthai.english-first.v1",
  "streetthai.letters-told.v1",
  "streetthai.never-speak.v1",
  "streetthai.numbers-first.v1",
  "streetthai.slow-voices.v1",
  "streetthai.sound-off.v1",
  "streetthai.talk-length.v1",
  "streetthai.word-by-word.v1",
  "streetthai.write-voices.v1",
]);

/** The browser has dropped `localStorage` while this tab was open. */
export class StorageLostError extends Error {
  constructor() {
    super("The storage that this tab opened is gone");
    this.name = "StorageLostError";
  }
}

/**
 * The area that is the current one when this tab first asks. The tab stays in it until it loads anew, so what
 * it still remembers of one owner never reaches the area of the next. After a loss of the storage nothing tells any
 * more whose memory this is, so the tab writes nothing, and calls `onLost`, which must load the app anew.
 */
export function createArea(openAll: () => AreaStorage, onLost: () => void = () => {}): Area {
  let known: string | undefined;
  let name: string | null = null;
  let isTold = false;

  function prefixIn(all: AreaStorage): string {
    if (known === undefined) {
      name = nameIn(all);
      known = all.getItem(areaKey) ?? "";
    }
    return known;
  }

  const isGone = (all: AreaStorage) => name !== null && all.getItem(name) === null;

  function check(all: AreaStorage): void {
    if (!isGone(all)) return;
    if (!isTold) onLost();
    isTold = true;
    throw new StorageLostError();
  }

  return {
    prefix: () => prefixIn(openAll()),
    openStorage() {
      const all = openAll();
      const prefix = prefixIn(all);
      check(all);
      return name === null && prefix === "" ? all : storageBehind(all, prefix, () => check(all));
    },
    isLost() {
      try {
        const all = openAll();
        prefixIn(all);
        return isGone(all);
      } catch {
        return false;
      }
    },
    databaseName() {
      try {
        return databaseBehind(prefixIn(openAll()));
      } catch {
        return "streetthai";
      }
    },
  };
}

/**
 * Notes the owner of an area whose session is from before areas had owners. Answers whether the session is of somebody
 * else than the owner. A tab from before the areas can leave that, and the session must end then: the next sign-in opens
 * the area of that person.
 */
export function nameOwner(area: Area, learnerId: string | undefined): boolean {
  if (learnerId === undefined) return false;
  try {
    const storage = area.openStorage();
    const owner = storage.getItem(ownerKey);
    if (owner === null) storage.setItem(ownerKey, learnerId);
    return owner !== null && owner !== learnerId;
  } catch {
    return false;
  }
}

/**
 * Ends a session that is not the owner's. A tab from before the areas shares the session with the tabs of the first
 * area, so somebody can sign in there while the area belongs to somebody else.
 */
export function endForeignSession(area: Area, session: Pick<SessionStore, "read" | "write">): void {
  if (nameOwner(area, session.read()?.learnerId)) session.write(null);
}

/** Whether the progress here belongs to an account. When nobody is signed in then, its session has ended. */
export function isLeftHere(area: Area): boolean {
  try {
    return area.openStorage().getItem(ownerKey) !== null;
  } catch {
    return false;
  }
}

/** Lets a turn begin only while the storage of this tab is there, because the database has no owner without it. */
export function whileKept(area: Pick<Area, "isLost">, inTurn: InTurn): InTurn {
  return (work) =>
    inTurn(async () => {
      if (area.isLost()) throw new StorageLostError();
      await work();
    });
}

/**
 * Loads the app anew when another tab has made another area the current one, or when the storage was lost. In another
 * area it goes to the start: a phrase that was left open would count as opened by the next person. It looks
 * when another tab writes, and when somebody comes back to this one, also with the browser's Back. Answers the look, for
 * each new page: WebKit gives up the load after a sign-out when somebody goes to another page in that moment.
 * `whenHere` is called at each look that finds this tab in the current area.
 */
export function followArea(
  tab: Pick<Window, "addEventListener">,
  area: Area,
  openAll: () => AreaStorage,
  loadAnew: (address?: string) => void,
  whenHere: () => void = () => {},
): () => void {
  const check = () => {
    try {
      if (area.isLost()) loadAnew();
      else if ((openAll().getItem(areaKey) ?? "") !== area.prefix()) loadAnew("/");
      else whenHere();
    } catch {
      return;
    }
  };
  tab.addEventListener("storage", ({ key }) => {
    if (key === areaKey || key === null || key.startsWith(storageKey)) check();
  });
  tab.addEventListener("focus", check);
  tab.addEventListener("pageshow", ({ persisted }) => {
    if (persisted) check();
  });
  return check;
}

/** For a script that runs before the first paint: the code that reads `key` in the current area. */
export function readInArea(key: string): string {
  return `localStorage.getItem((localStorage.getItem(${JSON.stringify(areaKey)})||"")+${JSON.stringify(key)})`;
}

/** The name of the database of the area with this prefix. */
export function databaseBehind(prefix: string): string {
  return `streetthai${prefix.replace(/^(.+):$/, "-$1")}`;
}

/** The storage of the area with this prefix. `beforeWrite` may throw. */
export function storageBehind(
  all: AreaStorage,
  prefix: string,
  beforeWrite: () => void = () => {},
): AreaStorage {
  return {
    getItem: (key) => all.getItem(prefix + key),
    setItem(key, value) {
      beforeWrite();
      all.setItem(prefix + key, value);
    },
    removeItem(key) {
      beforeWrite();
      all.removeItem(prefix + key);
    },
    key(index) {
      const key = all.key(index);
      return key?.startsWith(prefix) === true ? key.slice(prefix.length) : null;
    },
    get length() {
      return all.length;
    },
  };
}
