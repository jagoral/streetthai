import { stat } from "node:fs/promises";
import { join } from "node:path";
import {
  briefedItems,
  clearAnswered,
  clearReviews,
  deskDir,
  libraryFiles,
  libraryItems,
  readLibrary,
  repoRoot,
  storeLibraryTexts,
  takeAnswers,
  takeReviews,
  workingCopy,
  writeJson,
} from "./index.ts";

const source = workingCopy(repoRoot);
const { manifest } = await readLibrary(source);
const { accepted, rejected, stuck, unasked } = await takeAnswers({
  folder: deskDir,
  items: briefedItems(manifest),
});
for (const { id, items } of manifest.topics) {
  const own = new Map([...accepted].filter(([item]) => items.some((each) => each.id === item)));
  if (own.size > 0) await storeLibraryTexts(repoRoot, id, own);
}
await clearAnswered(deskDir, accepted.keys());

const library = await readLibrary(source);
const reviewsDir = join(deskDir, "reviews");
const { reviews, taken, refused } = await takeReviews(reviewsDir, library, async (file) =>
  (await stat(file)).mtime.toISOString().slice(0, 10),
);
if (taken.length > 0) await writeJson(libraryFiles.reviews, reviews);
await clearReviews(reviewsDir, taken);

for (const [id, problems] of [...rejected, ...refused]) {
  console.log([`FAIL ${id}`, ...problems].join("\n  - "));
}
for (const id of stuck)
  console.log(
    `STUCK ${id}: change its brief, hold it or cut it. When a problem names the spelling table, extend that and ask with --rewrite.`,
  );
for (const id of unasked) console.log(`UNASKED ${id}: no request is open for this answer.`);
for (const { id, tones } of libraryItems(library).filter((item) => accepted.has(item.id))) {
  for (const { word, written, derived } of tones) {
    console.log(`TONE ${id}: "${word}" is written ${written}, its letters say ${derived}.`);
  }
}
console.log(
  `Stored ${accepted.size} checked texts and ${taken.length} reviews. Run bun fmt before committing.`,
);
if (rejected.size + refused.size + unasked.length > 0) process.exitCode = 1;
