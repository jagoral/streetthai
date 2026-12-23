import { join } from "node:path";

/** The pack every pipeline command works on, and its gitignored draft folder. */
export const packId = "thin-slice";
export const repoRoot = join(import.meta.dirname, "../../..");
/** Where the approved pack is committed. */
export const committedPack = join(repoRoot, "src/content/packs", `${packId}.json`);
export const draftDir = join(repoRoot, ".content-drafts", packId);
