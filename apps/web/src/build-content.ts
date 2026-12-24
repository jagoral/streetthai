import {
  checkLibrary,
  committedPackEntries,
  createContentCatalog,
  parseStudioPack,
  type BuildMode,
  type ContentCatalog,
  type PackEntry,
} from "@streetthai/content";

/**
 * The content a build may show. The Vite config gets its routes only from here, so no build skips the
 * check of the whole library (`checkLibrary`).
 */
export async function loadBuildContent(
  mode: BuildMode,
  entries: readonly PackEntry[] = committedPackEntries,
): Promise<ContentCatalog> {
  const packs = await Promise.all(
    entries.map(async (entry) => parseStudioPack(await entry.load())),
  );
  checkLibrary(mode, packs);
  return createContentCatalog(mode, entries);
}
