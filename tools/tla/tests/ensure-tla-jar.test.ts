import { expect, test } from "vitest";
import { ensureTlaJar, sha256Hex, type JarFileStore } from "../ensure-tla-jar.ts";

const validBytes = new TextEncoder().encode("pinned-tla2tools-jar-bytes");
const validSha = sha256Hex(validBytes);
const corruptBytes = new TextEncoder().encode("corrupt-bytes");

test("returns a valid cached jar without hitting the network", async () => {
  const store = memoryStore({ "/cache/tla2tools.jar": validBytes });
  let fetchCalls = 0;

  const result = await ensureTlaJar({
    jarPath: "/cache/tla2tools.jar",
    explicitOverride: false,
    expectedSha256: validSha,
    downloadUrl: "https://example.invalid/tla2tools.jar",
    store,
    fetch: async () => {
      fetchCalls += 1;
      return new Response(validBytes);
    },
  });

  expect(result).toEqual({
    jarPath: "/cache/tla2tools.jar",
    source: "cache",
    sha256: validSha,
  });
  expect(fetchCalls).toBe(0);
});

test("downloads, verifies SHA-256, and caches on cache miss", async () => {
  const store = memoryStore({});

  const result = await ensureTlaJar({
    jarPath: "/cache/tla2tools.jar",
    explicitOverride: false,
    expectedSha256: validSha,
    downloadUrl: "https://example.invalid/tla2tools.jar",
    store,
    fetch: async () => new Response(validBytes, { status: 200 }),
  });

  expect(result).toEqual({
    jarPath: "/cache/tla2tools.jar",
    source: "downloaded",
    sha256: validSha,
  });
  expect(await store.readBytes("/cache/tla2tools.jar")).toEqual(validBytes);
});

test("re-downloads when an existing cached jar fails SHA-256 verification", async () => {
  const store = memoryStore({ "/cache/tla2tools.jar": corruptBytes });

  const result = await ensureTlaJar({
    jarPath: "/cache/tla2tools.jar",
    explicitOverride: false,
    expectedSha256: validSha,
    downloadUrl: "https://example.invalid/tla2tools.jar",
    store,
    fetch: async () => new Response(validBytes, { status: 200 }),
  });

  expect(result.source).toBe("downloaded");
  expect(await store.readBytes("/cache/tla2tools.jar")).toEqual(validBytes);
});

test("rejects a downloaded jar whose SHA-256 does not match and never caches it", async () => {
  const store = memoryStore({});

  await expect(
    ensureTlaJar({
      jarPath: "/cache/tla2tools.jar",
      explicitOverride: false,
      expectedSha256: validSha,
      downloadUrl: "https://example.invalid/tla2tools.jar",
      store,
      fetch: async () => new Response(corruptBytes, { status: 200 }),
    }),
  ).rejects.toThrow(/SHA-256 mismatch/);

  expect(await store.readBytes("/cache/tla2tools.jar")).toBeNull();
});

test("fails fast on a missing or mismatched explicit TLA2TOOLS_JAR override", async () => {
  const missingStore = memoryStore({});
  await expect(
    ensureTlaJar({
      jarPath: "/custom/tla2tools.jar",
      explicitOverride: true,
      expectedSha256: validSha,
      downloadUrl: "https://example.invalid/tla2tools.jar",
      store: missingStore,
      fetch: async () => new Response(validBytes),
    }),
  ).rejects.toThrow(/TLA2TOOLS_JAR.*not found/);

  const mismatchedStore = memoryStore({ "/custom/tla2tools.jar": corruptBytes });
  await expect(
    ensureTlaJar({
      jarPath: "/custom/tla2tools.jar",
      explicitOverride: true,
      expectedSha256: validSha,
      downloadUrl: "https://example.invalid/tla2tools.jar",
      store: mismatchedStore,
      fetch: async () => new Response(validBytes),
    }),
  ).rejects.toThrow(/SHA-256 mismatch/);
});

function memoryStore(initial: Readonly<Record<string, Uint8Array>>): JarFileStore {
  const files = new Map<string, Uint8Array>(Object.entries(initial));
  return {
    readBytes: async (path) => files.get(path) ?? null,
    writeBytes: async (path, bytes) => {
      files.set(path, bytes);
    },
  };
}
