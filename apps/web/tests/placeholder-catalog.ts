import { createContentCatalog, libraryFrom, parseStudioPack } from "@streetthai/content";
import placeholderPack from "../../../src/content/fixtures/placeholder-thin-slice.json";

/** A catalog over the placeholder fixture pack, whose lines have no clips. */
export const placeholderCatalog = createContentCatalog(
  "internal",
  libraryFrom([parseStudioPack(placeholderPack)]),
);
