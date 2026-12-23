import { readFile, writeFile } from "node:fs/promises";
import { parseStudioPack } from "@streetthai/content";
import { committedPack, createClipTimer, requiredEnv } from "./index.ts";

const elevenLabs = { apiKey: requiredEnv("ELEVENLABS_API_KEY"), fetch };
const pack = parseStudioPack(JSON.parse(await readFile(committedPack, "utf8")));
const timed = await createClipTimer(elevenLabs)(pack);
await writeFile(committedPack, `${JSON.stringify(timed, null, 2)}\n`);
console.log(`Timed the clips of ${committedPack}. Run bun fmt before committing.`);
