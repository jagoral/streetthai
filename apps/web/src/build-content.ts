import {
  checkLibrary,
  createContentCatalog,
  indexOf,
  parseStudioPack,
  type BuildMode,
  type ContentCatalog,
  type PackLibrary,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { listsOf } from "@streetthai/content/lists";
import { isDeepStrictEqual } from "node:util";

/** Thrown when the index or the lists and the packs say different things, so a screen could name a missing phrase. */
export class StaleIndexError extends Error {
  constructor() {
    super(
      "src/content/index.json or lists.json differs from the packs. Run bun run content:topics.",
    );
    this.name = "StaleIndexError";
  }
}

/** Thrown when `packs.ts` lists other packs than the index has, or in another order. */
export class PackRegistryError extends Error {
  constructor(inIndex: readonly string[], listed: readonly string[]) {
    super(
      `packages/content/lib/packs.ts must list these packs in this order: ${inIndex.join(", ")}. It lists ${listed.join(", ")}.`,
    );
    this.name = "PackRegistryError";
  }
}

/**
 * The content a build may show. The Vite config gets its routes only from here, so no build skips the
 * check of the whole library (`checkLibrary`) or of its index.
 */
export async function loadBuildContent(
  mode: BuildMode,
  library: PackLibrary = committedLibrary,
): Promise<ContentCatalog> {
  const inIndex = library.index.map(({ id }) => id);
  const listed = library.entries.map(({ id }) => id);
  if (!isDeepStrictEqual(inIndex, listed)) throw new PackRegistryError(inIndex, listed);
  const packs = await Promise.all(
    library.entries.map(async (entry) => parseStudioPack(await entry.load())),
  );
  const isFresh =
    isDeepStrictEqual(library.index, indexOf(packs)) &&
    isDeepStrictEqual(await library.loadLists(), listsOf(packs));
  if (!isFresh) throw new StaleIndexError();
  checkLibrary(mode, packs);
  return createContentCatalog(mode, library);
}
