import { join } from "node:path";

export const MIN_JAVA_MAJOR = 17;

export interface JavaResolution {
  javaBin: string;
  majorVersion: number;
}

export interface CommandOutput {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export type RunCommandSync = (command: string, args: readonly string[]) => CommandOutput;

export interface ResolveJavaOptions {
  env: Readonly<Record<string, string | undefined>>;
  platform: NodeJS.Platform;
  fileExists: (path: string) => boolean;
  runCommand: RunCommandSync;
}

export function parseJavaMajorVersion(versionOutput: string): number | null {
  const match = /version\s+"(\d+)(?:\.(\d+))?/.exec(versionOutput);
  if (!match) {
    return null;
  }
  const majorToken = match[1];
  const minorToken = match[2];
  if (majorToken === undefined) {
    return null;
  }
  if (majorToken === "1" && minorToken !== undefined) {
    return Number(minorToken);
  }
  return Number(majorToken);
}

export function resolveJava(options: ResolveJavaOptions): JavaResolution {
  const checked: string[] = [];
  const javaExe = options.platform === "win32" ? "java.exe" : "java";

  const javaHome = options.env["JAVA_HOME"]?.trim();
  if (javaHome) {
    const candidate = join(javaHome, "bin", javaExe);
    const resolved = checkCandidate(candidate, "JAVA_HOME", options, checked, true);
    if (resolved) {
      return resolved;
    }
  }

  const pathResolved = checkCandidate("java", "java", options, checked, false);
  if (pathResolved) {
    return pathResolved;
  }

  if (options.platform === "darwin") {
    const macHome = options.runCommand("/usr/libexec/java_home", ["-v", `${MIN_JAVA_MAJOR}+`]);
    const homeDir = macHome.stdout.trim();
    if (macHome.exitCode === 0 && homeDir !== "") {
      const candidate = join(homeDir, "bin", "java");
      const resolved = checkCandidate(
        candidate,
        "/usr/libexec/java_home -v 17+",
        options,
        checked,
        true,
      );
      if (resolved) {
        return resolved;
      }
    } else {
      checked.push("/usr/libexec/java_home -v 17+ (not found)");
    }
  }

  throw new Error(
    [
      `JDK ${MIN_JAVA_MAJOR}+ is required to run TLC, but no compatible Java runtime was found.`,
      `Checked: ${checked.join(", ")}.`,
      `Install JDK ${MIN_JAVA_MAJOR}+ (e.g. Eclipse Temurin 21) or set JAVA_HOME to a JDK ${MIN_JAVA_MAJOR}+ directory.`,
    ].join(" "),
  );
}

function checkCandidate(
  javaBin: string,
  label: string,
  options: ResolveJavaOptions,
  checked: string[],
  requireFileExists: boolean,
): JavaResolution | null {
  if (requireFileExists && !options.fileExists(javaBin)) {
    checked.push(`${label} (${javaBin} missing)`);
    return null;
  }
  const output = options.runCommand(javaBin, ["-version"]);
  if (output.exitCode !== 0) {
    checked.push(`${label} (unavailable)`);
    return null;
  }
  const majorVersion = parseJavaMajorVersion(`${output.stderr}\n${output.stdout}`);
  if (majorVersion === null) {
    checked.push(`${label} (unparseable version)`);
    return null;
  }
  if (majorVersion < MIN_JAVA_MAJOR) {
    checked.push(`${label} (found JDK ${majorVersion})`);
    return null;
  }
  return { javaBin, majorVersion };
}
