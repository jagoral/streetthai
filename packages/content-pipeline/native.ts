import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import {
  libraryFiles,
  nativeList,
  nativeVerdicts,
  readLibrary,
  repoRoot,
  workingCopy,
  writeJson,
} from "./index.ts";

const [file] = parseArgs({ allowPositionals: true }).positionals;
let library = await readLibrary(workingCopy(repoRoot));
if (file !== undefined) {
  const verdicts = nativeVerdicts(library, await readFile(file, "utf8"));
  library = { ...library, nativeVerdicts: verdicts };
  await writeJson(libraryFiles.nativeVerdicts, verdicts);
}
const list = nativeList(library);
await writeJson(libraryFiles.nativeList, list);
console.log(
  `The native speaker must read ${Object.keys(list.required).length} items. Run bun fmt before committing.`,
);
