import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import {
  chatCuts,
  libraryFiles,
  ownerDecisions,
  PipelineSetupError,
  readLibrary,
  repoRoot,
  workingCopy,
  writeJson,
} from "./index.ts";

const { values, positionals } = parseArgs({
  options: { chat: { type: "boolean", default: false } },
  allowPositionals: true,
});
const [file] = positionals;
if (file === undefined) {
  throw new PipelineSetupError(
    [
      "Give the file the owner exported: bun run content:decide <file>",
      "Or phrases and dishes the owner cut in a chat: bun run content:decide --chat <file>, with",
      '{"kind":"owner-chat","date","thread","question","answer","cut":["<id>"]}',
    ].join("\n"),
  );
}
const library = await readLibrary(workingCopy(repoRoot));
const decide = values.chat ? chatCuts : ownerDecisions;
const decisions = decide(library, await readFile(file, "utf8"));
await writeJson(libraryFiles.decisions, decisions);
console.log(
  `Wrote ${libraryFiles.decisions}. Run content:topics and bun fmt, then open a PR: a decision counts once the owner merges it.`,
);
