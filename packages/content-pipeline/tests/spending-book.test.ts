import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
  LibraryFileError,
  libraryFiles,
  openSpendingBook,
  parseSpending,
  RecordingInProgressError,
  type LibrarySource,
  type Spending,
} from "../index.ts";

let folder = "";
let root = "";
let worktree = "";

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), "spending-"));
  root = join(folder, "main");
  worktree = join(folder, "other");
  const who = ["-c", "user.name=t", "-c", "user.email=t@t.test"];
  execFileSync("git", ["init", "--quiet", root]);
  const commit = ["commit", "--quiet", "--allow-empty", "--no-gpg-sign", "--message", "start"];
  execFileSync("git", ["-C", root, ...who, ...commit]);
  execFileSync("git", ["-C", root, "worktree", "add", "--quiet", "--detach", worktree]);
  for (const each of [root, worktree]) {
    await mkdir(dirname(join(each, libraryFiles.spending)), { recursive: true });
  }
});

afterAll(async () => {
  await rm(folder, { recursive: true });
});

test("a second worktree sees what an unmerged run spent, each run once with its higher count", async () => {
  const main = holding({ a: count(10), b: count(20) });
  const first = await openSpendingBook(root, "taxi", [main, holding({ b: count(25) })]);
  expect(first.spent).toEqual({ a: count(10), b: count(25) });
  await first.save({ ...first.spent, taxi: count(300) });
  await first.close();
  const written = parseSpending(await readFile(join(root, libraryFiles.spending), "utf8"));
  expect(written).toEqual({ a: count(10), b: count(25), taxi: count(300) });
  const second = await openSpendingBook(worktree, "market", [main]);
  expect(second.spent).toEqual(written);
  await second.close();
});

test("a second recording is refused until the first one ends, also from another worktree", async () => {
  const first = await openSpendingBook(root, "taxi", [holding({})]);
  const second = openSpendingBook(worktree, "market", [holding({})]);
  await expect(second).rejects.toBeInstanceOf(RecordingInProgressError);
  await expect(second).rejects.toThrow("This recording is running: taxi.");
  await first.close();
  await (await openSpendingBook(worktree, "market", [holding({})])).close();
});

test("a missing or damaged count is an error, not nothing, and leaves the way free", async () => {
  const missing = { read: async () => undefined, list: async () => [] };
  await expect(openSpendingBook(root, "taxi", [missing])).rejects.toBeInstanceOf(LibraryFileError);
  const damaged = join(root, ".git/content-spending/spending.json");
  await writeFile(damaged, "{");
  await expect(openSpendingBook(root, "taxi", [holding({})])).rejects.toBeInstanceOf(SyntaxError);
  await rm(damaged);
  await (await openSpendingBook(root, "taxi", [holding({})])).close();
});

function count(credits: number) {
  return { characters: credits, credits };
}

function holding(spending: Spending): LibrarySource {
  return { read: async () => JSON.stringify(spending), list: async () => [] };
}
