import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  createElevenLabsSpeaker,
  createElevenLabsTranscriber,
  createGeminiWriter,
  createMaster,
  runPipeline,
  samplerBriefs,
  type RunFfmpeg,
} from "./index.ts";

class PipelineSetupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PipelineSetupError";
  }
}

const packId = "sampler";
const draftDir = join(import.meta.dirname, "../../.content-drafts", packId);
const gemini = { apiKey: requiredKey("GEMINI_API_KEY"), fetch };
const elevenLabs = { apiKey: requiredKey("ELEVENLABS_API_KEY"), fetch };

if (existsSync(draftDir)) {
  throw new PipelineSetupError(`${draftDir} already holds drafts. Move or delete it first.`);
}
const { pack, reports } = await runPipeline(
  { packId, briefs: samplerBriefs, maxAttempts: 3 },
  {
    write: createGeminiWriter(gemini),
    speak: createElevenLabsSpeaker(elevenLabs),
    transcribe: createElevenLabsTranscriber(elevenLabs),
    master: createMaster(runFfmpeg()),
    save: async (path, content) => {
      const target = join(draftDir, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, content);
    },
  },
);
for (const report of reports) {
  const clips = Object.entries(report.clips).map(([voice, takes]) => `${voice} ${takes.length}`);
  console.log(
    `${report.passed ? "pass" : "FAIL"} ${report.id}: ${report.attempts.length} generation(s), takes: ${clips.join(", ")}`,
  );
}
console.log(`Drafts are in ${draftDir}`);
if (!pack.automatedChecksPassed) process.exitCode = 1;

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
