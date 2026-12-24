import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";

/** Where the library is read from. Paths are relative to the repository root. */
export interface LibrarySource {
  /** The content of a file, or `undefined` when there is none. */
  readonly read: (path: string) => Promise<string | undefined>;
  /** The names of the files in a folder, sorted. */
  readonly list: (folder: string) => Promise<readonly string[]>;
}

/** The files on disk, for everything that records nothing. */
export function workingCopy(root: string): LibrarySource {
  return {
    async read(path) {
      const file = join(root, path);
      return existsSync(file) ? readFile(file, "utf8") : undefined;
    },
    async list(folder) {
      const path = join(root, folder);
      return existsSync(path) ? (await readdir(path)).toSorted() : [];
    },
  };
}

/**
 * The files as they are on `main` at the origin, fetched now. Recording and publishing read only this,
 * so nothing in a working copy, committed or not, can approve an item (ADR-0009).
 */
export async function mergedMain(root: string): Promise<LibrarySource> {
  await git(root, ["fetch", "--quiet", "origin", "+refs/heads/main:refs/remotes/origin/main"]);
  const commit = (await git(root, ["rev-parse", "refs/remotes/origin/main"])).trim();

  async function list(folder: string): Promise<readonly string[]> {
    const names = await git(root, ["ls-tree", "--name-only", "-z", commit, `${folder}/`]);
    return names
      .split("\0")
      .filter((name) => name !== "")
      .map((name) => name.slice(folder.length + 1))
      .toSorted();
  }

  return {
    list,
    async read(path) {
      const cut = path.lastIndexOf("/");
      const isThere = (await list(path.slice(0, cut))).includes(path.slice(cut + 1));
      return isThere ? git(root, ["show", `${commit}:${path}`]) : undefined;
    },
  };
}

async function git(root: string, args: readonly string[]): Promise<string> {
  const { stdout } = await promisify(execFile)("git", ["-C", root, ...args], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  return stdout;
}
