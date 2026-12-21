import { parseBuildMode, type BuildMode } from "@streetthai/content";

/**
 * Resolves the ADR-0009 content build mode from an environment string (`internal` |
 * `user-testing` | `live`), defaulting to `internal` when unset.
 */
export function resolveBuildMode(raw: string | undefined): BuildMode {
  return parseBuildMode(raw, "internal");
}

/**
 * The content this build shows (ADR-0009), configured via `VITE_CONTENT_BUILD_MODE`.
 */
export const BUILD_MODE: BuildMode = resolveBuildMode(readBuildModeEnv());

function readBuildModeEnv(): string | undefined {
  const fromVite: unknown = import.meta.env?.["VITE_CONTENT_BUILD_MODE"];
  if (typeof fromVite === "string") return fromVite;
  return typeof process === "undefined" ? undefined : process.env["VITE_CONTENT_BUILD_MODE"];
}
