import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import {
  libraryFiles,
  linesToRead,
  PipelineSetupError,
  readLibrary,
  repoRoot,
  secondReaders,
  secondReadRules,
  takeSecondReads,
  workingCopy,
  writeJson,
} from "./index.ts";

const { values, positionals: topicIds } = parseArgs({
  options: { take: { type: "string" } },
  allowPositionals: true,
});
const library = await readLibrary(workingCopy(repoRoot));
if (values.take !== undefined) {
  const reads = takeSecondReads(library, await readFile(values.take, "utf8"));
  await writeJson(libraryFiles.secondReads, reads);
  console.log("Stored. Run content:approve and bun fmt.");
} else if (topicIds.length > 0) {
  for (const reader of ["street", "gemini"] as const) {
    const { name, first, firstFile } = secondReaders[reader];
    const lines = linesToRead(library, reader, topicIds);
    const thai = lines.map((line) => `${line.code} ${line.thai}`);
    const situations = lines.map(
      ({ code, situation, speaker, intent }) =>
        `${code} where: ${situation} | ${speaker}: ${intent}`,
    );
    const cards = lines.map(
      ({ code, situation, speaker, intent, meaning }) =>
        `${code} where: ${situation} | ${speaker}: ${intent} | meaning on the card: ${meaning}`,
    );
    const [firstLines, secondLines] =
      firstFile === "thai" ? [thai, cards] : [situations, [...thai, "", ...cards]];
    const folder = join(repoRoot, ".content-drafts/second-reads", reader);
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, "1.txt"), [first, "", ...firstLines, ""].join("\n"));
    await writeFile(join(folder, "2.txt"), [secondReadRules, "", ...secondLines, ""].join("\n"));
    console.log(`${name}: ${lines.length} lines in ${folder}`);
  }
} else {
  throw new PipelineSetupError(
    [
      "Usage: bun run content:second-read <topic>... or content:second-read --take <answer.json>",
      'An answer is {"reader","date","firsts","marks","problems"}: the last three go by the code of a line.',
      "`firsts` is what the reader wrote before the second file.",
    ].join("\n"),
  );
}
