import { rm } from "node:fs/promises";
import { join } from "node:path";
import {
  accessChanges,
  missingFromApp,
  packFile,
  readLibrary,
  refreshedPacks,
  refusedCards,
  repoRoot,
  storedMeanings,
  storeReplyMeanings,
  waitingCuts,
  writeIndex,
  workingCopy,
  writeJson,
} from "./index.ts";

const read = await readLibrary(workingCopy(repoRoot));
const library = { ...read, replyMeanings: storedMeanings(read, {}) };
const packs = refreshedPacks(library);
await Promise.all(packs.map((pack) => writeJson(packFile(pack.id), pack)));
const kept = new Set(packs.map(({ id }) => id));
for (const { id } of library.published.filter((pack) => !kept.has(pack.id))) {
  await rm(join(repoRoot, packFile(id)));
  console.log(
    `${id} has no published item left, so its pack is gone. Remove it from packages/content/lib/packs.ts.`,
  );
}
await storeReplyMeanings(repoRoot, library);
await writeIndex();
for (const id of refusedCards(library)) {
  console.log(`${id} left the app, because the native speaker refused its Thai.`);
}
for (const { id, waitsFor } of waitingCuts(library)) {
  console.log(
    `${id} is cut and stays until ${waitsFor} is published. If it is wrong, set leavesAtOnce in the map and run content:manifest first.`,
  );
}
for (const line of await missingFromApp(packs.map(({ id }) => id))) console.log(line);
for (const line of accessChanges(library.published, packs)) console.log(line);
console.log(`Refreshed ${packs.length} packs. Run bun fmt before committing.`);
