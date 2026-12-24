import { join } from "node:path";
import { parseArgs } from "node:util";
import {
  askReviewer,
  askWriters,
  briefedItems,
  clearAnswered,
  deskDir,
  missingTexts,
  readLibrary,
  repoRoot,
  workingCopy,
} from "./index.ts";

const { values: options } = parseArgs({
  options: { rewrite: { type: "string", multiple: true, default: [] } },
});
const library = await readLibrary(workingCopy(repoRoot));
const desk = { folder: deskDir, items: briefedItems(library.manifest) };
await clearAnswered(deskDir, options.rewrite);
const { asked, stuck } = await askWriters(desk, missingTexts(library, options.rewrite));
for (const id of stuck)
  console.log(
    `STUCK ${id}: change its brief, hold it or cut it. When a problem names the spelling table, extend that and ask with --rewrite.`,
  );
console.log(`${asked.length} items wait for a writer in ${join(deskDir, "requests")}.`);
const reviews = join(deskDir, "reviews");
const { toTranslate, toScore } = await askReviewer(reviews, library);
console.log(
  `${toTranslate.length} texts wait to be translated back and ${toScore.length} to be scored in ${reviews}.`,
);
