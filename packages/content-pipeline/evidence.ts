import { parseArgs } from "node:util";
import {
  gatherEvidence,
  libraryFiles,
  PipelineSetupError,
  readLibrary,
  readLines,
  repoRoot,
  workingCopy,
  writeJson,
} from "./index.ts";

const { values } = parseArgs({
  options: { dictionary: { type: "string" }, subtitles: { type: "string" } },
});
const { dictionary, subtitles } = values;
if (dictionary === undefined || subtitles === undefined) {
  throw new PipelineSetupError(
    [
      "Usage: bun run content:evidence --dictionary <file.jsonl> --subtitles <file.txt.gz>",
      "Dictionary: https://kaikki.org/dictionary/Thai/kaikki.org-dictionary-Thai.jsonl",
      "Subtitles: https://object.pouta.csc.fi/OPUS-OpenSubtitles/v2018/mono/th.txt.gz",
      "Keep both in .content-drafts/. Their licences are in ADR-0009.",
    ].join("\n"),
  );
}
const library = await readLibrary(workingCopy(repoRoot));
const evidence = await gatherEvidence(library, {
  dictionary: readLines(dictionary),
  subtitles: readLines(subtitles),
});
await writeJson(libraryFiles.evidence, evidence);
const words = Object.values(evidence.words);
console.log(
  `Looked up ${words.length} words and parts of words, found ${words.filter((readings) => readings.length > 0).length}, and counted ${Object.keys(evidence.lines).length} lines. Run content:approve and bun fmt.`,
);
