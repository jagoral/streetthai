import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseStudioPack } from "@streetthai/content";
import {
  clipReader,
  committedPack,
  createDraftAligner,
  createElevenLabsAligner,
  draftDir,
  limited,
  requiredEnv,
  timeClips,
} from "./index.ts";

const elevenLabs = { apiKey: requiredEnv("ELEVENLABS_API_KEY"), fetch };
const pack = parseStudioPack(JSON.parse(await readFile(committedPack, "utf8")));
const timed = await timeClips(pack, {
  readClip: limited(6, clipReader(draftDir, fetch)),
  align: createDraftAligner(
    join(draftDir, "alignments"),
    limited(6, createElevenLabsAligner(elevenLabs)),
  ),
});
await writeFile(committedPack, `${JSON.stringify(timed, null, 2)}\n`);
console.log(`Timed the clips of ${committedPack}. Run bun fmt before committing.`);
