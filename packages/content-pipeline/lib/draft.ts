import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { packsFolder } from "./library.ts";

export const repoRoot = join(import.meta.dirname, "../../..");

/** The gitignored folder where subagents find requests and leave answers. */
export const deskDir = join(repoRoot, ".content-drafts/library");

/** The published pack of a Topic, relative to the repository root. */
export function packFile(topicId: string): string {
  return `${packsFolder}/${topicId}.json`;
}

/** The gitignored folder that holds a Topic's recorded pack, its clips and its paid alignments. */
export function draftDir(topicId: string): string {
  return join(repoRoot, ".content-drafts", topicId);
}

/** Writes a value as JSON to a path relative to the repository root. */
export async function writeJson(path: string, value: object): Promise<void> {
  const file = join(repoRoot, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`);
}
