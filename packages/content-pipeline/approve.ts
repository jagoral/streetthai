import { parseArgs } from "node:util";
import {
  aiApprovals,
  libraryFiles,
  PipelineSetupError,
  readLibrary,
  repoRoot,
  workingCopy,
  writeJson,
} from "./index.ts";

const { values } = parseArgs({ options: { date: { type: "string" } } });
if (values.date === undefined) {
  throw new PipelineSetupError("Give the day: bun run content:approve --date <YYYY-MM-DD>");
}
const library = await readLibrary(workingCopy(repoRoot));
const approvals = aiApprovals(library, values.date);
await writeJson(libraryFiles.aiApprovals, approvals);
const all = Object.entries(approvals);
for (const [id, { verdict, reasons }] of all) {
  if (verdict === "hold") console.log([`HOLD ${id}`, ...reasons].join("\n  - "));
}
for (const risk of ["low", "medium", "high"] as const) {
  console.log(`${all.filter(([, approval]) => approval.risk === risk).length} with a ${risk} risk`);
}
console.log(
  "These approvals are for testers only. Run content:topics and bun fmt, then open a PR.",
);
