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
 * so nothing in a working copy, committed or not, can approve an item (ADR-0009). All files are listed
 * once, by the hash of their content, so every later read is of the same commit.
 */
export async function mergedMain(root: string): Promise<LibrarySource> {
  await git(root, ["fetch", "--quiet", "origin", "+refs/heads/main:refs/remotes/origin/main"]);
  const blobs = blobsByFolder(
    await git(root, ["ls-tree", "-r", "-z", "--full-tree", "refs/remotes/origin/main"]),
  );

  const folders = new Map<string, Promise<ReadonlyMap<string, string>>>();
  const filesOf = (folder: string): Promise<ReadonlyMap<string, string>> => {
    const files = folders.get(folder) ?? contentOf(root, blobs.get(folder) ?? []);
    folders.set(folder, files);
    return files;
  };
  return {
    async list(folder) {
      return [...(await filesOf(folder)).keys()].toSorted();
    },
    async read(path) {
      const { folder, name } = placeOf(path);
      return (await filesOf(folder)).get(name);
    },
  };
}

interface Blob {
  readonly hash: string;
  readonly name: string;
}

function blobsByFolder(listed: string): ReadonlyMap<string, readonly Blob[]> {
  const folders = new Map<string, Blob[]>();
  for (const entry of listed.split("\0")) {
    const [, hash, path] = /^\d+ blob (\w+)\t(.+)$/su.exec(entry) ?? [];
    if (hash === undefined || path === undefined) continue;
    const { folder, name } = placeOf(path);
    const blobs = folders.get(folder) ?? [];
    blobs.push({ hash, name });
    folders.set(folder, blobs);
  }
  return folders;
}

function placeOf(path: string) {
  const cut = path.lastIndexOf("/");
  return { folder: path.slice(0, Math.max(cut, 0)), name: path.slice(cut + 1) };
}

/** Reads the files of a folder with one git process, however many there are. */
async function contentOf(
  root: string,
  blobs: readonly Blob[],
): Promise<ReadonlyMap<string, string>> {
  if (blobs.length === 0) return new Map();
  const hashes = blobs.map(({ hash }) => `${hash}\n`).join("");
  const content = Buffer.from(await git(root, ["cat-file", "--batch"], hashes));
  let at = 0;
  return new Map(
    blobs.map(({ name }) => {
      const start = content.indexOf("\n", at) + 1;
      const size = Number(content.toString("utf8", at, start).trim().split(" ").at(-1));
      at = start + size + 1;
      return [name, content.toString("utf8", start, start + size)];
    }),
  );
}

async function git(root: string, args: readonly string[], input = ""): Promise<string> {
  const running = promisify(execFile)("git", ["-C", root, ...args], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  running.child.stdin?.end(input);
  const { stdout } = await running;
  return stdout;
}
