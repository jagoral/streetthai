export const buildModes = ["internal", "user-testing", "live"] as const;

export type BuildMode = (typeof buildModes)[number];

/** Thrown when a configured content build mode is not one of the ADR-0009 build modes. */
export class InvalidBuildModeError extends Error {
  readonly value: string;

  constructor(value: string) {
    super(`Invalid content build mode "${value}". Expected one of: ${buildModes.join(", ")}.`);
    this.name = "InvalidBuildModeError";
    this.value = value;
  }
}

/**
 * Parses an optional build-mode string (e.g. from `VITE_CONTENT_BUILD_MODE`), defaulting to
 * `fallback` when unset or blank and throwing `InvalidBuildModeError` on an unknown mode.
 */
export function parseBuildMode(
  raw: string | undefined,
  fallback: BuildMode = "internal",
): BuildMode {
  const trimmed = raw?.trim();
  if (trimmed === undefined || trimmed === "") return fallback;
  const matched = buildModes.find((candidate) => candidate === trimmed);
  if (matched === undefined) throw new InvalidBuildModeError(trimmed);
  return matched;
}
