import {
  cultureNoteHash,
  libraryFiles,
  manifestOfMap,
  parseManifest,
  PipelineSetupError,
  repoRoot,
  workingCopy,
  writeJson,
} from "./index.ts";
import { topics } from "./library-map.ts";

const current = await workingCopy(repoRoot).read(libraryFiles.manifest);
if (current === undefined) throw new PipelineSetupError(`There is no ${libraryFiles.manifest}.`);
const manifest = manifestOfMap(parseManifest(current));
parseManifest(JSON.stringify(manifest));
await writeJson(libraryFiles.manifest, manifest);
for (const { id, cultureNotes } of topics) {
  for (const note of cultureNotes.filter(({ confirmed }) => confirmed === undefined)) {
    console.log(
      `The culture note "${note.title}" in ${id} is not confirmed, so Learners do not get it. Its textHash is ${cultureNoteHash(note)}.`,
    );
  }
}
const count = manifest.topics.reduce((total, { items }) => total + items.length, 0);
console.log(
  `The library has ${count} items. Run content:native, content:topics and bun fmt before committing.`,
);
