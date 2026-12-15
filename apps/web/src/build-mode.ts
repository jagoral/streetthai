import type { BuildMode } from "@streetthai/content";

/**
 * The content this build shows (ADR-0009). `internal` admits the committed `placeholder` packs
 * while no generated pack has passed its checks.
 */
export const BUILD_MODE: BuildMode = "internal";
