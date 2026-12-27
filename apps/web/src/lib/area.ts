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
