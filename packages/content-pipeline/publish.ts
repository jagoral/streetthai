import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { committedPackEntries, parseStudioPack } from "@streetthai/content";
import {
  approvedOnMain,
  createR2Uploader,
  draftDir,
  limited,
  packFile,
  PipelineSetupError,
  publishPack,
  repoRoot,
  requiredEnv,
  writeJson,
} from "./index.ts";

const [topicId] = parseArgs({ allowPositionals: true }).positionals;
if (topicId === undefined) {
  throw new PipelineSetupError("Name a Topic: bun run content:publish <topic>");
}
const library = await approvedOnMain(repoRoot);
const folder = draftDir(library.topic(topicId).id);
const pack = await publishPack(
  {
    library,
    draft: parseStudioPack(JSON.parse(await readFile(join(folder, "pack.json"), "utf8"))),
    publicBaseUrl: requiredEnv("AUDIO_PUBLIC_BASE_URL"),
  },
  {
    readClip: (path) => readFile(join(folder, path)),
    upload: limited(
      8,
      createR2Uploader({
        accountId: requiredEnv("CLOUDFLARE_ACCOUNT_ID"),
        bucket: requiredEnv("R2_BUCKET"),
        jurisdiction: requiredEnv("R2_JURISDICTION"),
        apiToken: requiredEnv("CLOUDFLARE_API_TOKEN"),
        fetch,
      }),
    ),
  },
);
await writeJson(packFile(pack.id), pack);
console.log(`Published ${pack.id} to ${packFile(pack.id)}. Run bun fmt before committing.`);
if (!committedPackEntries.some(({ id }) => id === pack.id)) {
  console.log("The app does not load it yet: add it to packages/content/lib/packs.ts.");
}
