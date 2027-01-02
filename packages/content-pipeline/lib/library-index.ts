import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { indexOf, type LibraryIndex, type StudioPack } from "@streetthai/content";
import { listsOf } from "@streetthai/content/lists";
import { orderLinesOf } from "@streetthai/content/order-lines";
import { replyMeaningsOf } from "@streetthai/content/replies";
import { talkLinesOf } from "@streetthai/content/talk-lines";
import { topicLinesOf } from "@streetthai/content/topic-lines";
import { verbLinesOf } from "@streetthai/content/verb-lines";
import { repoRoot, writeJson } from "./draft.ts";
import { workingCopy } from "./library-source.ts";
import { readLibrary, type Library } from "./library.ts";

/** The index the app reads before it loads a pack, relative to the repository root. */
export const indexFile = "src/content/index.json";

/** The words of the Word Sets and the names of the dishes, relative to the repository root. */
export const listsFile = "src/content/lists.json";

/** What a Learner can say after ordering a dish, relative to the repository root. */
export const orderLinesFile = "src/content/order-lines.json";

/** How people use the verbs of a Word Set, relative to the repository root. */
export const verbLinesFile = "src/content/verb-lines.json";

/** The phrase that everybody hears of each Topic, relative to the repository root. */
export const topicLinesFile = "src/content/topic-lines.json";

export const talkLinesFile = "src/content/talk-lines.json";

/** The English of every Reply Variant, relative to the repository root. */
export const repliesFile = "src/content/replies.json";

/** The index of the published packs, in the order of the library map. */
export function publishedIndex(library: Library): LibraryIndex {
  return indexOf(inMapOrder(library));
}

/** Writes the index of the packs on disk, and the six files that load on demand. Every command that writes a pack ends with it. */
export async function writeIndex(): Promise<void> {
  const library = await readLibrary(workingCopy(repoRoot));
  await writeJson(indexFile, publishedIndex(library));
  await writeJson(listsFile, listsOf(inMapOrder(library)));
  await writeJson(orderLinesFile, orderLinesOf(inMapOrder(library)));
  await writeJson(verbLinesFile, verbLinesOf(inMapOrder(library)));
  await writeJson(topicLinesFile, topicLinesOf(inMapOrder(library)));
  await writeJson(talkLinesFile, talkLinesOf(inMapOrder(library)));
  await writeJson(repliesFile, replyMeaningsOf(inMapOrder(library)));
}

function inMapOrder({ manifest, published }: Library): readonly StudioPack[] {
  const packs = new Map(published.map((pack) => [pack.id, pack]));
  return manifest.topics.flatMap(({ id }) => packs.get(id) ?? []);
}

/**
 * What to do for each pack that the app does not load yet. It reads the list as text, because the list
 * imports the index, which may be broken while a command repairs it.
 */
export async function missingFromApp(ids: readonly string[]): Promise<readonly string[]> {
  const list = await readFile(join(repoRoot, registryFile), "utf8");
  return unlisted(ids, list).map(
    (id) => `The app does not load ${id} yet: add it to ${registryFile}, in the order of the map.`,
  );
}

/** The packs that the source of the list does not import. */
export function unlisted(ids: readonly string[], list: string): readonly string[] {
  return ids.filter((id) => !list.includes(`/packs/${id}.json`));
}

const registryFile = "packages/content/lib/packs.ts";
