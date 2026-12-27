/** The part of `localStorage` that an area has for itself. */
export type AreaStorage = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

/**
 * The place of one owner in a browser that several people can use: their keys and their database. The first
 * area has the names from before there were areas. ADR-0008 has the rules.
 */
export interface Area {
  /** Throws, as `localStorage` does, when the browser blocks storage. */
  readonly openStorage: () => AreaStorage;
  readonly databaseName: () => string;
  /** What stands in front of its keys. Throws when the browser blocks storage. */
  readonly prefix: () => string;
}

/** Holds what stands in front of each key of the current area, such as `area-1f0c:`. The first one has none. */
export const areaKey = "streetthai.area.v1";

/** Holds the id of the account that an area belongs to. Without it, the area belongs to nobody yet. */
export const ownerKey = "streetthai.owner.v1";

/** Stands in an area whose owner removed their progress from this device. It is deleted and never opened again. */
export const removedKey = "streetthai.removed.v1";

/** Holds the time at which the first area had no keys. What its database saved before that is from before a loss. */
export const sinceKey = "streetthai.since.v1";

/** Stands in the first area when a sign-in found something from before a loss in it, so that the app asks about it. */
export const unsureKey = "streetthai.unsure.v1";

/**
 * Notes the time in a first area without any key. Call it before anything else writes a key: a browser can drop
 * `localStorage` and keep the database, and nothing else tells such a device from a new one.
 */
export function noteSince(area: Area, now: () => Date): void {
  try {
    const storage = area.openStorage();
    if (area.prefix() !== "") return;
    for (let index = 0; index < storage.length; index += 1) {
      if (storage.key(index)?.startsWith("streetthai.") === true) return;
    }
    storage.setItem(sinceKey, now().toISOString());
  } catch {
    return;
  }
}

/**
 * The area that is the current one when this tab first asks. The tab stays in it until it loads anew, so what
 * it still remembers of one owner never reaches the area of the next.
 */
export function createArea(openAll: () => AreaStorage): Area {
  let known: string | undefined;
  const prefixIn = (all: AreaStorage) => (known ??= all.getItem(areaKey) ?? "");

  return {
    prefix: () => prefixIn(openAll()),
    openStorage() {
      const all = openAll();
      const prefix = prefixIn(all);
      return prefix === "" ? all : storageBehind(all, prefix);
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

/** Notes the owner of an area whose session is from before areas had owners. */
export function nameOwner(area: Area, learnerId: string | undefined): void {
  try {
    const storage = area.openStorage();
    if (learnerId !== undefined && storage.getItem(ownerKey) === null) {
      storage.setItem(ownerKey, learnerId);
    }
  } catch {
    return;
  }
}

/** Loads the app anew when another tab has made another area the current one, also after the browser's Back. */
export function followArea(
  tab: Pick<Window, "addEventListener">,
  area: Area,
  openAll: () => AreaStorage,
  loadAnew: () => void,
): void {
  const check = () => {
    try {
      if ((openAll().getItem(areaKey) ?? "") !== area.prefix()) loadAnew();
    } catch {
      return;
    }
  };
  tab.addEventListener("storage", ({ key }) => {
    if (key === areaKey || key === null) check();
  });
  tab.addEventListener("pageshow", ({ persisted }) => {
    if (persisted) check();
  });
}

/** For a script that runs before the first paint: the code that reads `key` in the current area. */
export function readInArea(key: string): string {
  return `localStorage.getItem((localStorage.getItem(${JSON.stringify(areaKey)})||"")+${JSON.stringify(key)})`;
}

/** The name of the database of the area with this prefix. */
export function databaseBehind(prefix: string): string {
  return `streetthai${prefix.replace(/^(.+):$/, "-$1")}`;
}

/** The storage of the area with this prefix. */
export function storageBehind(all: AreaStorage, prefix: string): AreaStorage {
  return {
    getItem: (key) => all.getItem(prefix + key),
    setItem: (key, value) => all.setItem(prefix + key, value),
    removeItem: (key) => all.removeItem(prefix + key),
    key(index) {
      const key = all.key(index);
      return key?.startsWith(prefix) === true ? key.slice(prefix.length) : null;
    },
    get length() {
      return all.length;
    },
  };
}
