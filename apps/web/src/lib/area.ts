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
}

/** Holds what stands in front of each key of the current area, such as `area-1f0c:`. The first one has none. */
export const areaKey = "streetthai.area.v1";

/**
 * The area that is the current one when this tab first asks. The tab stays in it until it loads anew, so what
 * it still remembers of one owner never reaches the area of the next.
 */
export function createArea(openAll: () => AreaStorage): Area {
  let known: string | undefined;
  const prefixIn = (all: AreaStorage) => (known ??= all.getItem(areaKey) ?? "");

  return {
    openStorage() {
      const all = openAll();
      const prefix = prefixIn(all);
      return prefix === "" ? all : storageBehind(all, prefix);
    },
    databaseName() {
      try {
        return `streetthai${prefixIn(openAll()).replace(/^(.+):$/, "-$1")}`;
      } catch {
        return "streetthai";
      }
    },
  };
}

/** For a script that runs before the first paint: the code that reads `key` in the current area. */
export function readInArea(key: string): string {
  return `localStorage.getItem((localStorage.getItem(${JSON.stringify(areaKey)})||"")+${JSON.stringify(key)})`;
}

function storageBehind(all: AreaStorage, prefix: string): AreaStorage {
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
