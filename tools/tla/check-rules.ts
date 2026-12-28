import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import {
  isBroken,
  modelProofs,
  onlyInvariant,
  partOf,
  rulesIn,
  withBounds,
  withoutRule,
} from "./rule-proofs.ts";

const specPath = resolve(process.argv[2] ?? "");
const model = basename(specPath, ".tla");
const isWide = process.argv.includes("--wide");
/** `--part 2/4` does every fourth check from the second one on, so that jobs can share them. */
const inPart = partOf(process.argv);
const proofs = modelProofs[model];
if (proofs === undefined) {
  console.error(
    `Usage: bun tools/tla/check-rules.ts <spec.tla> [--wide]. No proofs for "${model}".`,
  );
  process.exit(1);
}

const spec = await readFile(specPath, "utf8");
const config = await readFile(specPath.replace(/\.tla$/, ".cfg"), "utf8");
const folder = await mkdtemp(join(tmpdir(), "streetthai-rules-"));
const failures: string[] = [];

try {
  const proven = proofs.rules.map(({ rule }) => rule);
  const named = rulesIn(spec);
  for (const rule of named.filter((name) => !proven.includes(name))) {
    failures.push(`No proof for the rule "${rule}".`);
  }
  for (const rule of proven.filter((name) => !named.includes(name))) {
    failures.push(`The model has no rule "${rule}".`);
  }

  for (const bounds of inPart(isWide ? proofs.holdsWidely : proofs.holdsWithin)) {
    const { exitCode, output } = await runTlc(withBounds(config, bounds));
    const label = `${model} holds within ${JSON.stringify(bounds)}`;
    const states = /([\d,]+) distinct states found, 0 states left/.exec(output)?.[1];
    if (exitCode === 0 && states !== undefined) {
      console.log(`ok    ${label}: ${states} states`);
    } else {
      console.log(output);
      failures.push(`${label}: TLC ended with ${exitCode}.`);
    }
  }

  for (const never of inPart(isWide ? [] : proofs.reaches)) {
    const { exitCode, output } = await runTlc(onlyInvariant(config, never));
    const label = `${model} breaks ${never}, so this end can be reached`;
    if (isBroken(exitCode, output, never)) {
      console.log(`ok    ${label}`);
    } else {
      console.log(output);
      failures.push(`${label}: it does not. TLC ended with ${exitCode}.`);
    }
  }

  for (const proof of inPart(isWide ? [] : proofs.rules)) {
    const { exitCode, output } = await runTlc(withoutRule(config, proof));
    const label = `${model} without "${proof.rule}" breaks ${proof.breaks}`;
    if (isBroken(exitCode, output, proof.breaks)) {
      console.log(`ok    ${label}`);
    } else {
      console.log(output);
      failures.push(`${label}: it does not. TLC ended with ${exitCode}.`);
    }
  }
} finally {
  await rm(folder, { recursive: true, force: true });
}

for (const failure of failures) console.error(`FAIL  ${failure}`);
process.exitCode = failures.length === 0 ? 0 : 1;

interface TlcRun {
  exitCode: number;
  output: string;
}

async function runTlc(text: string): Promise<TlcRun> {
  const configPath = join(folder, `${model}.cfg`);
  await writeFile(configPath, text);
  const { status, stdout, stderr } = spawnSync(
    "bun",
    [join(import.meta.dirname, "run-tlc.ts"), specPath, "--config", configPath],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  return { exitCode: status ?? 1, output: `${stdout}${stderr}` };
}
