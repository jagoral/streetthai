import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import {
  libraryFiles,
  nativeList,
  nativeVerdicts,
  readLibrary,
  refusedClips,
  repoRoot,
  workingCopy,
  writeJson,
} from "./index.ts";

const [file] = parseArgs({ allowPositionals: true }).positionals;
let library = await readLibrary(workingCopy(repoRoot));
if (file !== undefined) {
  const { verdicts, remarks } = nativeVerdicts(library, await readFile(file, "utf8"));
  for (const remark of remarks) console.log(remark.replaceAll("\n", "\n  "));
  library = { ...library, nativeVerdicts: verdicts };
  await writeJson(libraryFiles.nativeVerdicts, verdicts);
}
const list = nativeList(library);
await writeJson(libraryFiles.nativeList, list);
for (const [url, { id, note }] of refusedClips(library.nativeVerdicts)) {
  console.log(`Record again: ${id} ${url}\n  ${note?.replaceAll("\n", "\n  ") ?? "No note."}`);
}
console.log(
  `The native speaker must read ${Object.keys(list.required).length} items. Run bun fmt before committing.`,
);
