/**
 * The packs of this repository. They have their own entry point, because the pipeline writes the index
 * and has to run while the committed one is broken.
 */
export { committedLibrary } from "./lib/packs.ts";
