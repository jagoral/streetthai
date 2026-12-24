import {
  libraryFiles,
  manifestOfMap,
  parseManifest,
  PipelineSetupError,
  repoRoot,
  workingCopy,
  writeJson,
} from "./index.ts";

const current = await workingCopy(repoRoot).read(libraryFiles.manifest);
if (current === undefined) throw new PipelineSetupError(`There is no ${libraryFiles.manifest}.`);
const manifest = manifestOfMap(parseManifest(current));
await writeJson(libraryFiles.manifest, manifest);
const count = manifest.topics.reduce((total, { items }) => total + items.length, 0);
console.log(
  `The library has ${count} items. Run content:native, content:topics and bun fmt before committing.`,
);
