/** Lazy loader for one committed Studio Pack JSON file. */
export interface PackEntry {
  readonly id: string;
  load(): Promise<unknown>;
}

/** Committed Studio Packs, loaded on demand so routes and builds parse only the packs they need. */
export const committedPackEntries: readonly PackEntry[] = [
  {
    id: "thin-slice",
    async load() {
      const module = await import("../../../src/content/packs/thin-slice.json");
      return module.default;
    },
  },
];
