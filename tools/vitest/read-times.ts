/**
 * Writes the times that `even-sequencer.ts` splits the browser tests by, from the logs of a few green runs on CI:
 * `for id in <id> <id> <id>; do gh run view $id --log; done | bun tools/vitest/read-times.ts`
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { text } from "node:stream/consumers";
import { readTimes } from "./test-times.ts";

const times = readTimes(await text(process.stdin));
const count = Object.keys(times).length;
if (count === 0) throw new Error("The log has no times of browser tests.");
writeFileSync(
  join(import.meta.dirname, "browser-test-times.json"),
  `${JSON.stringify(times, null, 2)}\n`,
);
console.log(`Wrote the times of ${count} files.`);
