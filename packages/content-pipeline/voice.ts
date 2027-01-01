import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import {
  createClipTimer,
  createElevenLabsSpeaker,
  createElevenLabsTranscriber,
  createMaster,
  createCutter,
  createElevenLabsAligner,
  creditLimit,
  draftDir,
  estimateTopic,
  libraryFiles,
  limited,
  parseItemReport,
  PipelineSetupError,
  recordTopic,
  repoRoot,
  requiredEnv,
  type CreditMeter,
  type EarlierReport,
  type RecordedTopic,
  type Recorder,
  type RunFfmpeg,
} from "./index.ts";

const {
  positionals: [topicId, ...only],
  values: { retake: retakes = [], estimate: isEstimate = false },
} = parseArgs({
  allowPositionals: true,
  options: { retake: { type: "string", multiple: true }, estimate: { type: "boolean" } },
});
if (topicId === undefined) {
  throw new PipelineSetupError(
    "Name a Topic: bun run content:voice <topic>, and items for a sample: <topic> <id>..., or a published clip to record again: <topic> --retake <clip>. With --estimate it only says what that costs, from this checkout.",
  );
}
if (retakes.length > 0 && only.length > 0) {
  throw new PipelineSetupError("A sample and a retake are two runs. Name items or --retake clips.");
}
const folder = draftDir(topicId);
const run = {
  topicId,
  earlierReports: await savedReports(join(folder, "reports")),
  retakes,
  ...(only.length > 0 && { only }),
};
if (isEstimate) await estimate();
else await record();

async function estimate(): Promise<void> {
  const { spoken, later, held, credits } = await estimateTopic(repoRoot, run);
  let sum = 0;
  for (const [index, { id, voices, credits: cost }] of spoken.entries()) {
    sum += cost;
    console.log([index + 1, id, voices.join(" + "), cost, sum].join("\t"));
  }
  printWaiting(held, later);
  printCredits(credits);
}

async function record(): Promise<void> {
  const startedAt = new Date().toISOString();
  const { pack, reports, held, later, credits } = await recordTopic(
    repoRoot,
    { ...run, startedAt },
    createRecorder,
  ).finally(() =>
    console.log(`If ${libraryFiles.spending} changed, commit it: it counts the credits.`),
  );
  for (const { id, failure } of reports) {
    if (failure !== null) console.log(`FAIL ${id}: ${failure}`);
  }
  printWaiting(held, later);
  console.log(`Recorded ${reports.length} items of ${run.topicId}: ${folder}`);
  printCredits(credits);
  if (!pack.automatedChecksPassed) process.exitCode = 1;
}

function printWaiting(held: RecordedTopic["held"], later: RecordedTopic["later"]): void {
  for (const { id, reasons } of held) console.log([`HELD ${id}`, ...reasons].join("\n  - "));
  for (const { id, credits: cost } of later) {
    console.log(`LATER ${id}: its ${cost} credits no longer fit.`);
  }
}

function printCredits({ estimated, spent }: RecordedTopic["credits"]): void {
  console.log(`Expected ${estimated} credits. All runs together cost ${spent} of ${creditLimit}.`);
}

async function createRecorder(meter: CreditMeter): Promise<Recorder> {
  const elevenLabs = { apiKey: requiredEnv("ELEVENLABS_API_KEY"), fetch, meter };
  return {
    adapters: {
      speak: limited(3, createElevenLabsSpeaker(elevenLabs)),
      align: limited(6, createElevenLabsAligner(elevenLabs)),
      cutFrom: limited(4, createCutter(runFfmpeg())),
      transcribe: limited(8, createElevenLabsTranscriber(elevenLabs)),
      master: limited(4, createMaster(runFfmpeg())),
      save: async (path, content) => {
        const target = join(folder, path);
        await mkdir(dirname(target), { recursive: true });
        await writeFile(`${target}.new`, content);
        await rename(`${target}.new`, target);
      },
    },
    time: createClipTimer({ ...elevenLabs, folder, run: runFfmpeg() }),
  };
}

async function savedReports(reportsDir: string): Promise<readonly EarlierReport[]> {
  if (!existsSync(reportsDir)) return [];
  return Promise.all(
    (await readdir(reportsDir))
      .filter((file) => file.endsWith(".json"))
      .map(async (file) => parseItemReport(await readFile(join(reportsDir, file), "utf8"))),
  );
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
