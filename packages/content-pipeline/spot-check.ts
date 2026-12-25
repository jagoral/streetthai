import { parseArgs } from "node:util";
import {
  libraryFiles,
  liveDoubts,
  packFile,
  PipelineSetupError,
  readLibrary,
  recordSpotCheck,
  repoRoot,
  spotCheckOf,
  UnknownTopicError,
  workingCopy,
  writeIndex,
  writeJson,
} from "./index.ts";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    reviewer: { type: "string" },
    date: { type: "string" },
    result: { type: "string" },
  },
});
const [topicId] = positionals;
const { reviewer, date, result } = values;
if (
  topicId === undefined ||
  reviewer === undefined ||
  date === undefined ||
  (result !== "passed" && result !== "failed")
) {
  throw new PipelineSetupError(
    "Usage: bun run content:spot-check <topic> --reviewer <initials> --date <YYYY-MM-DD> --result passed|failed",
  );
}
const library = await readLibrary(workingCopy(repoRoot));
const pack = library.published.find(({ id }) => id === topicId);
if (pack === undefined) throw new UnknownTopicError(topicId);
const doubts = result === "passed" ? liveDoubts(pack, library) : [];
if (doubts.length > 0) {
  throw new PipelineSetupError(`${topicId} cannot pass yet:\n  - ${doubts.join("\n  - ")}`);
}
const spotChecks = {
  ...library.spotChecks,
  [topicId]: recordSpotCheck(pack, { passed: result === "passed", reviewer, date }),
};
await writeJson(libraryFiles.spotChecks, spotChecks);
await writeJson(packFile(topicId), {
  ...pack,
  spotCheck: spotCheckOf(pack, { ...library, spotChecks }),
});
await writeIndex();
console.log(
  `Recorded the spot-check of ${topicId}. Run bun fmt, then open a PR: it counts once the owner merges it.`,
);
