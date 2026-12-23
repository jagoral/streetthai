import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseStudioPack } from "@streetthai/content";
import {
  committedPack,
  createR2Uploader,
  draftDir,
  limited,
  packId,
  publishPack,
  requiredEnv,
} from "./index.ts";

const draft = parseStudioPack(JSON.parse(await readFile(join(draftDir, "pack.json"), "utf8")));
const pack = await publishPack(draft, requiredEnv("AUDIO_PUBLIC_BASE_URL"), {
  readClip: (path) => readFile(join(draftDir, path)),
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
});
await writeFile(committedPack, `${JSON.stringify(pack, null, 2)}\n`);
console.log(`Published ${packId} to ${committedPack}. Run bun fmt before committing.`);
