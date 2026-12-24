import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { parseStudioPack } from "@streetthai/content";
import {
  askWriters,
  briefedItems,
  clearAnswered,
  committedPack,
  deskDir,
  libraryDir,
  missingTexts,
  readLibraryTexts,
  thinSliceBriefs,
} from "./index.ts";

const { values: options } = parseArgs({
  options: { rewrite: { type: "string", multiple: true, default: [] } },
});
const items = briefedItems(thinSliceBriefs);
const { phrases, prices, dishes } = parseStudioPack(
  JSON.parse(await readFile(committedPack, "utf8")),
);
const wanted = missingTexts(items, {
  texts: await readLibraryTexts(libraryDir),
  published: [...[...phrases, ...prices].map(({ id }) => id), ...dishes.map(({ slug }) => slug)],
  rewrite: options.rewrite,
});
await clearAnswered(deskDir, options.rewrite);
const { asked, stuck } = await askWriters({ folder: deskDir, items }, wanted);
for (const id of stuck)
  console.log(
    `STUCK ${id}: change its brief, hold it or cut it. When a problem names the spelling table, extend that and ask with --rewrite.`,
  );
console.log(`${asked.length} items wait for a writer in ${deskDir}/requests.`);
