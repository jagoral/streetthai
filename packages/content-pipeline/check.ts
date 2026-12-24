import {
  briefedItems,
  clearAnswered,
  deskDir,
  libraryDir,
  packId,
  storeLibraryTexts,
  takeAnswers,
  thinSliceBriefs,
} from "./index.ts";

const desk = { folder: deskDir, items: briefedItems(thinSliceBriefs) };
const { accepted, rejected, stuck, unasked } = await takeAnswers(desk);
if (accepted.size > 0) await storeLibraryTexts(libraryDir, packId, accepted);
await clearAnswered(deskDir, accepted.keys());
for (const [id, problems] of rejected) console.log([`FAIL ${id}`, ...problems].join("\n  - "));
for (const id of stuck)
  console.log(
    `STUCK ${id}: change its brief, hold it or cut it. When a problem names the spelling table, extend that and ask with --rewrite.`,
  );
for (const id of unasked) console.log(`UNASKED ${id}: no request is open for this answer.`);
console.log(`Stored ${accepted.size} checked texts. Run bun fmt before committing.`);
if (rejected.size > 0 || unasked.length > 0) process.exitCode = 1;
