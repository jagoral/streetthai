import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";

/**
 * Loads every file of the committed library. Await it before the first test of a file that shows this library. The app
 * loads each pack when something in it is asked for, and on a busy computer that can take longer than a test waits for a
 * page. The catalog of the test itself stays as it is: it still loads its packs, only from what the browser has by then.
 */
export async function libraryIsThere(): Promise<void> {
  const catalog = createContentCatalog("internal", committedLibrary);
  await Promise.all([
    ...committedLibrary.entries.map((pack) => pack.load()),
    catalog.loadLists(),
    catalog.loadTalkLines([]),
    catalog.loadReplyMeanings(),
    catalog.getTopicLines(),
    catalog.getOrderChanges(""),
    catalog.getVerbUses(""),
  ]);
}
