import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { ensureTlaJar, TLA_VERSION, type JarFileStore } from "./ensure-tla-jar.ts";
import { resolveJava, type CommandOutput } from "./resolve-java.ts";

interface CliArgs {
  specPath: string;
  configPath: string;
  extraArgs: string[];
}

/** TLC may take a whole machine in CI. Elsewhere somebody works on it. */
const isCi = process.env["CI"] !== undefined;
const longestLocalRun = 5 * 60_000;

try {
  const cli = parseCliArgs(process.argv.slice(2));
  if (!existsSync(cli.specPath)) {
    throw new Error(`TLA+ spec not found: ${cli.specPath}`);
  }
  if (!existsSync(cli.configPath)) {
    throw new Error(`TLA+ config not found: ${cli.configPath}`);
  }

  const java = resolveJava({
    env: process.env,
    platform: process.platform,
    fileExists: existsSync,
    runCommand: runCommandSync,
  });

  const overridePath = process.env["TLA2TOOLS_JAR"]?.trim() ?? "";
  const defaultJarPath = join(
    homedir(),
    ".cache",
    "streetthai",
    "tla",
    `tla2tools-${TLA_VERSION}.jar`,
  );
  const jar = await ensureTlaJar({
    jarPath: overridePath !== "" ? resolve(overridePath) : defaultJarPath,
    explicitOverride: overridePath !== "",
    fetch,
    store: fileJarStore(),
  });

  console.log(
    `Running TLC ${TLA_VERSION} (${jar.source}) with JDK ${java.majorVersion} (${java.javaBin}) on ${basename(cli.specPath)}`,
  );

  const metadir = await mkdtemp(join(tmpdir(), "streetthai-tlc-"));
  try {
    process.exitCode = await runGently(java.javaBin, [
      "-XX:+UseParallelGC",
      "-cp",
      jar.jarPath,
      "tlc2.TLC",
      "-workers",
      isCi ? "auto" : "2",
      "-cleanup",
      "-noGenerateSpecTE",
      "-metadir",
      metadir,
      "-config",
      cli.configPath,
      ...cli.extraArgs,
      cli.specPath,
    ]);
  } finally {
    await rm(metadir, { recursive: true, force: true });
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exitCode = 1;
}

function parseCliArgs(argv: readonly string[]): CliArgs {
  let specArg: string | undefined;
  let configArg: string | undefined;
  const extraArgs: string[] = [];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === undefined) {
      continue;
    }
    if (arg === "--config") {
      configArg = argv[i + 1];
      i += 1;
      continue;
    }
    if (specArg === undefined && !arg.startsWith("-")) {
      specArg = arg;
      continue;
    }
    extraArgs.push(arg);
  }

  if (specArg === undefined) {
    throw new Error(
      "Usage: bun tools/tla/run-tlc.ts <spec.tla> [--config <spec.cfg>] [tlc-args...]",
    );
  }

  const specPath = resolve(specArg);
  const configPath =
    configArg !== undefined ? resolve(configArg) : specPath.replace(/\.tla$/, ".cfg");

  return { specPath, configPath, extraArgs };
}

/** Runs TLC until it ends, and ends it when this process is told to stop, so that none is left behind. */
async function runGently(command: string, args: readonly string[]): Promise<number> {
  const child = isCi
    ? spawn(command, args, { stdio: "inherit" })
    : spawn("nice", ["-n", "15", command, ...args], { stdio: "inherit", timeout: longestLocalRun });
  const stop = () => child.kill();
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) process.once(signal, stop);
  return new Promise((resolveExit, reject) => {
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === null) console.error("TLC was stopped before it had checked everything.");
      resolveExit(code ?? 1);
    });
  });
}

function runCommandSync(command: string, args: readonly string[]): CommandOutput {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.error) {
    return { exitCode: 1, stdout: "", stderr: result.error.message };
  }
  return {
    exitCode: result.status ?? 1,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

function fileJarStore(): JarFileStore {
  return {
    readBytes: async (path) => {
      try {
        return new Uint8Array(await readFile(path));
      } catch {
        return null;
      }
    },
    writeBytes: async (path, bytes) => {
      await mkdir(dirname(path), { recursive: true });
      const tmpPath = `${path}.tmp-${process.pid}`;
      await writeFile(tmpPath, bytes);
      await rename(tmpPath, path);
    },
  };
}
