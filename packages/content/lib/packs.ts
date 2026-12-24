/** Lazy loader for one committed Studio Pack JSON file. */
export interface PackEntry {
  readonly id: string;
  load(): Promise<unknown>;
}

/**
 * Committed Studio Packs, loaded on demand so routes and builds parse only the packs they need. Topics
 * stand in the order of the library map, which is the order Learners see them in.
 */
export const committedPackEntries: readonly PackEntry[] = [
  {
    id: "first-days",
    async load() {
      const module = await import("../../../src/content/packs/first-days.json");
      return module.default;
    },
  },
  {
    id: "street-food",
    async load() {
      const module = await import("../../../src/content/packs/street-food.json");
      return module.default;
    },
  },
  {
    id: "shopping",
    async load() {
      const module = await import("../../../src/content/packs/shopping.json");
      return module.default;
    },
  },
  {
    id: "getting-around",
    async load() {
      const module = await import("../../../src/content/packs/getting-around.json");
      return module.default;
    },
  },
  {
    id: "out-and-about",
    async load() {
      const module = await import("../../../src/content/packs/out-and-about.json");
      return module.default;
    },
  },
  {
    id: "home",
    async load() {
      const module = await import("../../../src/content/packs/home.json");
      return module.default;
    },
  },
  {
    id: "muay-thai",
    async load() {
      const module = await import("../../../src/content/packs/muay-thai.json");
      return module.default;
    },
  },
  {
    id: "thin-slice",
    async load() {
      const module = await import("../../../src/content/packs/thin-slice.json");
      return module.default;
    },
  },
];
