import { statSync } from "node:fs";
import { relative } from "node:path";
import { BaseSequencer, type TestSpecification } from "vitest/node";
import measured from "./browser-test-times.json" with { type: "json" };

/**
 * Splits the browser test files over the parts of `--shard`, so that each part has the same work. Vitest splits
 * them by a hash of their path, and one part then had a quarter more. The times are from a run on CI
 * (`read-times.ts`). They may be old: that makes the parts less even, but every file runs in exactly one. A part
 * starts with its longest file. Vitest starts with the largest one, and then a short file of long tests ran alone at
 * the end.
 */
export class EvenSequencer extends BaseSequencer {
  override async shard(files: TestSpecification[]): Promise<TestSpecification[]> {
    const { shard, root } = this.ctx.config;
    if (shard === undefined) return files;
    const weighed = files.map((file) => ({
      file,
      ...weigh(relative(root, file.moduleId), statSync(file.moduleId).size),
    }));
    return (splitEvenly(weighed, shard.count)[shard.index - 1] ?? []).map(({ file }) => file);
  }

  override async sort(files: TestSpecification[]): Promise<TestSpecification[]> {
    if (this.ctx.config.shard !== undefined) return files;
    return BaseSequencer.prototype.sort.call(this, files);
  }
}

export interface WeighedFile {
  readonly name: string;
  readonly seconds: number;
}

/** A file with its measured time. A new one has none yet, so its size in bytes stands for it. */
export function weigh(name: string, size: number, times: TestTimes = measured): WeighedFile {
  return { name, seconds: times[name] ?? size / bytesPerSecond };
}

export type TestTimes = Readonly<Record<string, number>>;

/** Gives each file, the longest first, to the part that has the least so far. So each part has its longest file first. */
export function splitEvenly<File extends WeighedFile>(
  files: readonly File[],
  count: number,
): readonly (readonly File[])[] {
  const parts = Array.from({ length: count }, (): Part<File> => ({ files: [], seconds: 0 }));
  for (const file of files.toSorted(longestFirst)) {
    const shortest = parts.reduce((one, other) => (other.seconds < one.seconds ? other : one));
    shortest.files.push(file);
    shortest.seconds += file.seconds;
  }
  return parts.map(({ files: own }) => own);
}

interface Part<File> {
  readonly files: File[];
  seconds: number;
}

const bytesPerSecond = 2_500;

function longestFirst(one: WeighedFile, other: WeighedFile): number {
  return other.seconds - one.seconds || (one.name < other.name ? -1 : 1);
}
