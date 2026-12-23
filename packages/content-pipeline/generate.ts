import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { parseStudioPack, type StudioPack } from "@streetthai/content";
import {
  batched,
  clipReader,
  committedPack,
  createDraftAligner,
  createElevenLabsAligner,
  createElevenLabsSpeaker,
  createElevenLabsTranscriber,
  createGeminiWriter,
  createMaster,
  draftDir,
  itemsToKeep,
  limited,
  packId,
  parseItemReport,
  PipelineSetupError,
  requiredEnv,
  runPipeline,
  thinSliceBriefs,
  timeClips,
  type EarlierReport,
  type RunFfmpeg,
} from "./index.ts";

const { values: options } = parseArgs({
  options: { rewrite: { type: "string", multiple: true, default: [] } },
});
const gemini = { apiKey: requiredEnv("GEMINI_API_KEY"), fetch };
const elevenLabs = { apiKey: requiredEnv("ELEVENLABS_API_KEY"), fetch };

const keep = itemsToKeep(
  (await Promise.all([join(draftDir, "pack.json"), committedPack].map(readPack))).flat(),
  options.rewrite,
);
const { pack, reports } = await runPipeline(
  {
    packId,
    briefs: thinSliceBriefs,
    maxAttempts: 3,
    keep,
    earlierReports: await unfinishedReports(),
  },
  {
    write: batched(8, createGeminiWriter(gemini)),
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
const timed = await timeClips(pack, {
  readClip: limited(6, clipReader(draftDir, fetch)),
  align: createDraftAligner(
    join(draftDir, "alignments"),
    limited(6, createElevenLabsAligner(elevenLabs)),
  ),
});
await writeFile(join(draftDir, "pack.json"), `${JSON.stringify(timed, null, 2)}\n`);

async function readPack(file: string): Promise<StudioPack[]> {
  return existsSync(file) ? [parseStudioPack(JSON.parse(await readFile(file, "utf8")))] : [];
}

async function unfinishedReports(): Promise<EarlierReport[]> {
  const folder = join(draftDir, "reports");
  if (!existsSync(folder)) return [];
  const saved = await Promise.all(
    (await readdir(folder)).map(async (file) =>
      parseItemReport(await readFile(join(folder, file), "utf8")),
    ),
  );
  return saved.filter(({ id, failure }) => failure !== null && !options.rewrite.includes(id));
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
