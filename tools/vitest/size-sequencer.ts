import { statSync } from "node:fs";
import { BaseSequencer, type TestSpecification } from "vitest/node";

/**
 * Splits the test files over the parts of `--shard` by their size, so that each part has about the same work.
 * Vitest splits them by a hash of their path, and one part then had a quarter more. The size of a file says
 * well enough how long it takes, and every file has one, also a new file.
 */
export class SizeSequencer extends BaseSequencer {
  override async shard(files: TestSpecification[]): Promise<TestSpecification[]> {
    const { shard } = this.ctx.config;
    if (shard === undefined) return files;
    const parts = splitBySize(
      files.map((file) => ({ file, name: file.moduleId, size: statSync(file.moduleId).size })),
      shard.count,
    );
    return (parts[shard.index - 1] ?? []).map(({ file }) => file);
  }
}

export interface SizedFile {
  readonly name: string;
  readonly size: number;
}

/** Gives each file, the largest first, to the part that has the least so far. */
export function splitBySize<File extends SizedFile>(
  files: readonly File[],
  count: number,
): readonly (readonly File[])[] {
  const parts = Array.from({ length: count }, (): Part<File> => ({ files: [], size: 0 }));
  for (const file of files.toSorted(largestFirst)) {
    const smallest = parts.reduce((one, other) => (other.size < one.size ? other : one));
    smallest.files.push(file);
    smallest.size += file.size;
  }
  return parts.map(({ files: own }) => own);
}

interface Part<File> {
  readonly files: File[];
  size: number;
}

function largestFirst(one: SizedFile, other: SizedFile): number {
  return other.size - one.size || (one.name < other.name ? -1 : 1);
}
