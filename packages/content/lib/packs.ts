import placeholderThinSlice from "../../../src/content/packs/placeholder-thin-slice.json" with { type: "json" };
import { parseStudioPack } from "./parse/studio-pack.ts";
import type { StudioPack } from "./schema.ts";

export const committedPacks: readonly StudioPack[] = [parseStudioPack(placeholderThinSlice)];
