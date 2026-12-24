import { join } from "node:path";

/** The pack every pipeline command works on, and its gitignored draft folder. */
export const packId = "thin-slice";
export const repoRoot = join(import.meta.dirname, "../../..");
/** Where the approved pack is committed. */
export const committedPack = join(repoRoot, "src/content/packs", `${packId}.json`);
export const draftDir = join(repoRoot, ".content-drafts", packId);

/** Where checked text is committed, one file per Topic. The app cannot import it. */
export const libraryDir = join(repoRoot, "packages/content-pipeline/lib/data/library");
/** The gitignored folder where writing subagents find requests and leave answers. */
export const deskDir = join(repoRoot, ".content-drafts/library");
