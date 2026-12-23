import { createHash } from "node:crypto";

export const TLA_VERSION = "v1.8.0";
export const TLA_JAR_URL =
  "https://github.com/tlaplus/tlaplus/releases/download/v1.8.0/tla2tools.jar";
export const TLA_JAR_SHA256 = "b6cd3c359d6b9f5ee8af6699fb8e0e87606cbbff644954fbe79fd8f4b68da6f7";

export interface JarFileStore {
  readBytes: (path: string) => Promise<Uint8Array | null>;
  writeBytes: (path: string, bytes: Uint8Array) => Promise<void>;
}

export interface EnsureTlaJarOptions {
  jarPath: string;
  explicitOverride: boolean;
  fetch: (url: string) => Promise<Response>;
  store: JarFileStore;
  expectedSha256?: string;
  downloadUrl?: string;
}

export interface EnsureTlaJarResult {
  jarPath: string;
  source: "cache" | "downloaded";
  sha256: string;
}

export function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export async function ensureTlaJar(options: EnsureTlaJarOptions): Promise<EnsureTlaJarResult> {
  const expectedSha256 = options.expectedSha256 ?? TLA_JAR_SHA256;
  const downloadUrl = options.downloadUrl ?? TLA_JAR_URL;

  const existing = await options.store.readBytes(options.jarPath);
  if (existing !== null) {
    const existingSha = sha256Hex(existing);
    if (existingSha === expectedSha256) {
      return { jarPath: options.jarPath, source: "cache", sha256: existingSha };
    }
    if (options.explicitOverride) {
      throw new Error(
        `TLA2TOOLS_JAR at ${options.jarPath} failed SHA-256 verification (SHA-256 mismatch: expected ${expectedSha256}, got ${existingSha}).`,
      );
    }
  } else if (options.explicitOverride) {
    throw new Error(`TLA2TOOLS_JAR not found at ${options.jarPath}.`);
  }

  const response = await options.fetch(downloadUrl);
  if (!response.ok) {
    throw new Error(
      `Failed to download tla2tools.jar (${TLA_VERSION}) from ${downloadUrl}: HTTP ${response.status}.`,
    );
  }

  const bytes = new Uint8Array(await response.arrayBuffer());
  const downloadedSha = sha256Hex(bytes);
  if (downloadedSha !== expectedSha256) {
    throw new Error(
      `Downloaded tla2tools.jar (${TLA_VERSION}) failed SHA-256 verification (SHA-256 mismatch: expected ${expectedSha256}, got ${downloadedSha}).`,
    );
  }

  await options.store.writeBytes(options.jarPath, bytes);
  return { jarPath: options.jarPath, source: "downloaded", sha256: downloadedSha };
}
