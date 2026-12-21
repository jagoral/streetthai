import { expect, test } from "vitest";
import {
  parseJavaMajorVersion,
  resolveJava,
  type CommandOutput,
  type RunCommandSync,
} from "../resolve-java.ts";

test("parses major versions from modern and legacy java -version output", () => {
  expect(parseJavaMajorVersion('openjdk version "11.0.27" 2025-04-15')).toBe(11);
  expect(parseJavaMajorVersion('openjdk version "17.0.12" 2024-07-16')).toBe(17);
  expect(parseJavaMajorVersion('java version "24.0.1" 2025-04-15')).toBe(24);
  expect(parseJavaMajorVersion('openjdk version "21" 2023-09-19')).toBe(21);
  expect(parseJavaMajorVersion('openjdk version "25-ea" 2025-09-16')).toBe(25);
  expect(parseJavaMajorVersion('java version "1.8.0_411"')).toBe(8);
  expect(parseJavaMajorVersion("not java output")).toBeNull();
});

test("uses JAVA_HOME when it points to JDK 17+", () => {
  const result = resolveJava({
    env: { JAVA_HOME: "/opt/jdk-21" },
    platform: "linux",
    fileExists: (path) => path === "/opt/jdk-21/bin/java",
    runCommand: fakeCommands({
      "/opt/jdk-21/bin/java -version": ok("", 'openjdk version "21.0.4" 2024-07-16'),
    }),
  });

  expect(result).toEqual({ javaBin: "/opt/jdk-21/bin/java", majorVersion: 21 });
});

test("falls back from JDK 11 on JAVA_HOME and PATH to macOS java_home -v 17+", () => {
  const jdk24Home = "/Library/Java/JavaVirtualMachines/jdk-24.jdk/Contents/Home";
  const result = resolveJava({
    env: { JAVA_HOME: "/opt/jdk-11" },
    platform: "darwin",
    fileExists: (path) => path === "/opt/jdk-11/bin/java" || path === `${jdk24Home}/bin/java`,
    runCommand: fakeCommands({
      "/opt/jdk-11/bin/java -version": ok("", 'openjdk version "11.0.27" 2025-04-15'),
      "java -version": ok("", 'openjdk version "11.0.27" 2025-04-15'),
      "/usr/libexec/java_home -v 17+": ok(`${jdk24Home}\n`, ""),
      [`${jdk24Home}/bin/java -version`]: ok("", 'java version "24.0.1" 2025-04-15'),
    }),
  });

  expect(result).toEqual({ javaBin: `${jdk24Home}/bin/java`, majorVersion: 24 });
});

test("uses PATH java when it is JDK 17+ and JAVA_HOME is unset", () => {
  const result = resolveJava({
    env: {},
    platform: "linux",
    fileExists: () => false,
    runCommand: fakeCommands({
      "java -version": ok("", 'openjdk version "17.0.10" 2024-01-16'),
    }),
  });

  expect(result).toEqual({ javaBin: "java", majorVersion: 17 });
});

test("fails fast with a clear message when no JDK 17+ is available", () => {
  expect(() =>
    resolveJava({
      env: {},
      platform: "darwin",
      fileExists: () => false,
      runCommand: fakeCommands({
        "java -version": ok("", 'openjdk version "11.0.27" 2025-04-15'),
        "/usr/libexec/java_home -v 17+": fail("Unable to find any JVMs matching version 17+."),
      }),
    }),
  ).toThrow(/JDK 17\+ is required.*java \(found JDK 11\)/);
});

function fakeCommands(outputs: Readonly<Record<string, CommandOutput>>): RunCommandSync {
  return (command, args) => {
    const key = [command, ...args].join(" ");
    return outputs[key] ?? fail(`ENOENT: ${command}`);
  };
}

function ok(stdout: string, stderr: string): CommandOutput {
  return { exitCode: 0, stdout, stderr };
}

function fail(stderr: string): CommandOutput {
  return { exitCode: 1, stdout: "", stderr };
}
