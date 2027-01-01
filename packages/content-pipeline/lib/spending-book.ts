import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import type { LibrarySource } from "./library-source.ts";
import { LibraryFileError, libraryFiles } from "./library.ts";
import { parseSpending, type Spending } from "./parse/spending.ts";

/** Thrown when another recording runs on this computer, because two would not see each other's cost. */
export class RecordingInProgressError extends Error {
  constructor(run: string, lock: string) {
    super(`This recording is running: ${run}. If it is not, delete ${lock}.`);
    this.name = "RecordingInProgressError";
  }
}

/** What every run cost, open for one recording at a time. */
export interface SpendingBook {
  readonly spent: Spending;
  /** Writes the count to the file to commit and to the one all worktrees share. */
  readonly save: (spending: Spending) => Promise<void>;
  readonly close: () => Promise<void>;
}

/**
 * Opens the count of credits. It adds up the committed files of `sources` and a copy in the git folder
 * that all worktrees and branches of this computer share, so a run counts before it is merged and after
 * its worktree is gone. Another computer knows only what is on `main`.
 */
export async function openSpendingBook(
  root: string,
  run: string,
  sources: readonly LibrarySource[],
): Promise<SpendingBook> {
  const folder = await sharedFolder(root);
  const shared = join(folder, sharedCount);
  const lock = join(folder, "lock");
  await mkdir(folder, { recursive: true });
  await writeFile(lock, run, { flag: "wx" }).catch(async (error: unknown) => {
    if (!existsSync(lock)) throw error;
    throw new RecordingInProgressError(await readFile(lock, "utf8"), lock);
  });
  const close = () => rm(lock, { force: true });
  try {
    return {
      spent: await readSpending(root, sources),
      close,
      async save(spending) {
        const text = `${JSON.stringify(spending, null, 2)}\n`;
        await writeWhole(shared, text);
        await writeWhole(join(root, libraryFiles.spending), text);
      },
    };
  } catch (error) {
    await close();
    throw error;
  }
}

/** What every run cost, as `openSpendingBook` counts it, for somebody who only looks. */
export async function readSpending(
  root: string,
  sources: readonly LibrarySource[],
): Promise<Spending> {
  const files = await Promise.all(sources.map(async (source) => committed(source)));
  const shared = join(await sharedFolder(root), sharedCount);
  if (existsSync(shared)) files.push(await readFile(shared, "utf8"));
  return allRuns(files.map(parseSpending));
}

const sharedCount = "spending.json";

async function committed(source: LibrarySource): Promise<string> {
  const file = await source.read(libraryFiles.spending);
  if (file === undefined) throw new LibraryFileError(libraryFiles.spending);
  return file;
}

/** A run that several files know counts once, with its highest count. */
function allRuns(files: readonly Spending[]): Spending {
  const runs = new Map<string, Spending[string]>();
  for (const [run, count] of files.flatMap((file) => Object.entries(file))) {
    const known = runs.get(run);
    if (known === undefined || known.credits < count.credits) runs.set(run, count);
  }
  return Object.fromEntries([...runs].toSorted(([one], [other]) => (one < other ? -1 : 1)));
}

/** Replaces a file at once, so a crash leaves the old count and never half a file. */
async function writeWhole(file: string, text: string): Promise<void> {
  await writeFile(`${file}.new`, text);
  await rename(`${file}.new`, file);
}

async function sharedFolder(root: string): Promise<string> {
  const args = ["-C", root, "rev-parse", "--git-common-dir"];
  const { stdout } = await promisify(execFile)("git", args);
  return join(resolve(root, stdout.trim()), "content-spending");
}
