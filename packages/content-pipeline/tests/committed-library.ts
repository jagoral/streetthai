import { readLibrary, repoRoot, workingCopy } from "../index.ts";

/**
 * The library as it is committed. Each process of `bun test` loads a module once for all its test files, so
 * they read it and work out its items together. No test changes it.
 */
export const committed = await readLibrary(workingCopy(repoRoot));
