import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { parseStudioPack, type StudioPack } from "@streetthai/content";
import {
  createElevenLabsSpeaker,
  createElevenLabsTranscriber,
  createGeminiWriter,
  createMaster,
  limited,
  runPipeline,
  thinSliceBriefs,
  type RunFfmpeg,
} from "./index.ts";

class PipelineSetupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PipelineSetupError";
  }
}

const { values: options } = parseArgs({
  options: { rewrite: { type: "string", multiple: true, default: [] } },
});
const packId = "thin-slice";
const draftDir = join(import.meta.dirname, "../../.content-drafts", packId);
const gemini = { apiKey: requiredKey("GEMINI_API_KEY"), fetch };
const elevenLabs = { apiKey: requiredKey("ELEVENLABS_API_KEY"), fetch };

const { pack, reports } = await runPipeline(
  { packId, briefs: thinSliceBriefs, maxAttempts: 3, keep: await earlierDraft() },
  {
    write: limited(10, createGeminiWriter(gemini)),
    speak: limited(3, createElevenLabsSpeaker(elevenLabs)),
    transcribe: limited(8, createElevenLabsTranscriber(elevenLabs)),
    master: limited(4, createMaster(runFfmpeg())),
    save: async (path, content) => {
      const target = join(draftDir, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, content);
    },
  },
);
for (const { id, failure } of reports) {
  if (failure !== null) console.log(`FAIL ${id}: ${failure}`);
}
console.log(
  `Made ${reports.length} items. The draft holds ${pack.phrases.length} phrases, ${pack.prices.length} prices and ${pack.dishes.length} dishes: ${draftDir}`,
);
if (!pack.automatedChecksPassed) process.exitCode = 1;

function stays(id: string): boolean {
  return !options.rewrite.includes(id);
}

async function earlierDraft(): Promise<StudioPack | undefined> {
  const file = join(draftDir, "pack.json");
  if (!existsSync(file)) return undefined;
  const draft = parseStudioPack(JSON.parse(await readFile(file, "utf8")));
  return {
    ...draft,
    phrases: draft.phrases.filter(({ id }) => stays(id)),
    prices: draft.prices.filter(({ id }) => stays(id)),
    dishes: draft.dishes.filter(({ slug }) => stays(slug)),
  };
}

function requiredKey(name: "GEMINI_API_KEY" | "ELEVENLABS_API_KEY"): string {
  const value = process.env[name]?.trim() ?? "";
  if (value === "") throw new PipelineSetupError(`${name} is not set. Add it to .env.local.`);
  return value;
}

function runFfmpeg(): RunFfmpeg {
  return (args, input) =>
    new Promise((resolve, reject) => {
      const child = spawn("ffmpeg", ["-hide_banner", "-nostdin", ...args]);
      const stdout: Uint8Array[] = [];
      let stderr = "";
      child.stdout.on("data", (chunk: Uint8Array) => stdout.push(chunk));
      child.stderr.on("data", (chunk: Uint8Array) => {
        stderr += Buffer.from(chunk).toString("utf8");
      });
      child.on("error", reject);
      child.on("close", (code) => {
        if (code === 0) resolve({ stdout: Buffer.concat(stdout), stderr });
        else reject(new PipelineSetupError(`ffmpeg exited with ${code}: ${stderr.slice(-500)}`));
      });
      child.stdin.on("error", reject);
      child.stdin.end(input);
    });
}
