import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { writePrecacheBundles } from "../src/service-worker/write-bundles.ts";

test.each([
  ["lists no file", "precache([])", "sw.js lists 0, and 0 can be read"],
  [
    "lists a file in a form that is not known",
    'precache([{url:"a.txt",revision:null},{revision:null,url:"b.js"}])',
    "sw.js lists 2, and 1 can be read",
  ],
  ["lists a file that was not built", '[{url:"b.js",revision:null}]', "b.js is not in the build"],
  ["lists a file of a new type", '[{url:"a.txt",revision:null}]', "a.txt has an unknown type"],
])("the build stops when the worker %s", async (_name, worker, reason) => {
  const publicDir = mkdtempSync(join(tmpdir(), "bundles-"));
  writeFileSync(join(publicDir, "sw.js"), worker);
  writeFileSync(join(publicDir, "a.txt"), "text");
  await expect(writePrecacheBundles(publicDir)).rejects.toThrow(
    `The files to store cannot be bundled: ${reason}`,
  );
});
