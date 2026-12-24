import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import {
  libraryFiles,
  ownerDecisions,
  PipelineSetupError,
  readLibrary,
  repoRoot,
  workingCopy,
  writeJson,
} from "./index.ts";

const [file] = parseArgs({ allowPositionals: true }).positionals;
if (file === undefined) {
  throw new PipelineSetupError("Give the file the owner exported: bun run content:decide <file>");
}
const library = await readLibrary(workingCopy(repoRoot));
const decisions = ownerDecisions(library, await readFile(file, "utf8"));
await writeJson(libraryFiles.decisions, decisions);
console.log(
  `Wrote ${libraryFiles.decisions}. Run content:topics and bun fmt, then open a PR: a decision counts once the owner merges it.`,
);
