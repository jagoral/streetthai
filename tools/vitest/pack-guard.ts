import { afterAll, expect, inject } from "vitest";
import { isPackAddress } from "./pack-address.ts";

declare module "vitest" {
  export interface ProvidedContext {
    /** The files that also run with the whole library map. */
    packReaders: readonly string[];
  }
}

performance.setResourceTimingBufferSize(20_000);

afterAll(() => {
  const file = expect.getState().testPath ?? "";
  if (inject("packReaders").some((reader) => file.endsWith(reader))) return;
  const pack = performance.getEntriesByType("resource").find(({ name }) => isPackAddress(name));
  if (pack === undefined) return;
  throw new Error(
    `${file} reads ${pack.name}, but packReaders() does not find it, so it would not run with every phrase`,
  );
});
