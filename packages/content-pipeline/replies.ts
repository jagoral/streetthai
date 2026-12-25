import { join } from "node:path";
import {
  deskDir,
  deskOfReplies,
  libraryFiles,
  PipelineSetupError,
  readLibrary,
  repoRoot,
  storedMeanings,
  workingCopy,
  writeJson,
  type ReplyMeanings,
} from "./index.ts";

const topicIds = process.argv.slice(2);
if (topicIds.length === 0) {
  throw new PipelineSetupError("Usage: bun run content:replies <topic>...");
}
const folder = join(deskDir, "replies");
const date = new Date().toISOString().slice(0, 10);
const library = await readLibrary(workingCopy(repoRoot));
let accepted: ReplyMeanings = {};
for (const topicId of topicIds) {
  const desk = await deskOfReplies(folder, library, { topicId, date });
  accepted = { ...accepted, ...desk.accepted };
  console.log(`${topicId}: ${desk.waiting} replies, next step: ${desk.step}.`);
  for (const problem of desk.problems) console.log(`  - ${problem}`);
  if (desk.problems.length > 0) process.exitCode = 1;
}
const count = Object.keys(accepted).length;
if (count > 0) await writeJson(libraryFiles.replyMeanings, storedMeanings(library, accepted));
console.log(
  `Stored ${count} replies in ${folder}. Run content:topics and bun fmt before committing.`,
);
