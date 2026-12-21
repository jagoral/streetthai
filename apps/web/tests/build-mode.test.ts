import { InvalidBuildModeError } from "@streetthai/content";
import { expect, test } from "vitest";
import { resolveBuildMode } from "../src/build-mode.ts";

test("resolveBuildMode defaults to internal and parses configured ADR-0009 build modes", () => {
  expect(resolveBuildMode(undefined)).toBe("internal");
  expect(resolveBuildMode("")).toBe("internal");
  expect(resolveBuildMode("internal")).toBe("internal");
  expect(resolveBuildMode("user-testing")).toBe("user-testing");
  expect(resolveBuildMode("live")).toBe("live");
  expect(() => resolveBuildMode("prod")).toThrow(InvalidBuildModeError);
});
