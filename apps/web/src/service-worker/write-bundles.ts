import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { brotliCompressSync, constants } from "node:zlib";
import type { Bundle, BundledFile } from "./store-bundles.ts";

/**
 * Puts the files that the built `sw.js` stores into a few bundles, and the code that stores them from there
 * at the start of `sw.js`. Pages stand together, because they are nearly the same and compress to almost
 * nothing in one file, and because an update changes them all. Code, the pictures, fonts and sounds, and the
 * icons, which rarely change, have bundles of their own.
 */
export async function writePrecacheBundles(publicDir: string): Promise<void> {
  const swPath = join(publicDir, "sw.js");
  const worker = readFileSync(swPath, "utf8");
  const files = precachedFiles(worker, publicDir);
  const groups = [isPage, isCode, isMedia, isAtRoot].map((isOne) => files.filter(isOne));
  const bundles = groups.flatMap(bundlesOf).map((bundled, index): Bundle => {
    const json = JSON.stringify(Object.fromEntries(bundled.map(({ key, file }) => [key, file])));
    const hash = createHash("sha256").update(json).digest("hex").slice(0, 8);
    const address = `/assets/precache-${index}-${hash}.json`;
    writeFileSync(join(publicDir, address), json);
    writeFileSync(join(publicDir, `${address}.br`), inBrotli(json));
    return { address, keys: bundled.map(({ key }) => key) };
  });
  const built = await Bun.build({
    entrypoints: [join(import.meta.dirname, "install.ts")],
    define: { PRECACHE_BUNDLES: JSON.stringify(bundles) },
    format: "iife",
    minify: true,
  });
  const [install] = built.outputs;
  if (install === undefined) throw new PrecacheBundleError("the install code did not build");
  writeFileSync(swPath, `${await install.text()}\n${worker}`);
}

/**
 * The server sends this file to every browser that reads Brotli. The hosts in front of it only use gzip,
 * which looks back 32 kB and so never sees that one page is nearly the same as the last.
 */
function inBrotli(json: string): Buffer {
  return brotliCompressSync(json, {
    params: {
      [constants.BROTLI_PARAM_QUALITY]: 9,
      [constants.BROTLI_PARAM_LGWIN]: constants.BROTLI_MAX_WINDOW_BITS,
    },
  });
}

/** Bundles stay small enough that a phone reads one with ease, and that a lost signal costs little. */
const largestBundle = 2_000_000;

const textTypes: Readonly<Record<string, string>> = {
  "": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
};

const binaryTypes: Readonly<Record<string, string>> = {
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".woff2": "font/woff2",
};

interface KeyedFile {
  readonly key: string;
  readonly kind: string;
  readonly size: number;
  readonly file: BundledFile;
}

class PrecacheBundleError extends Error {
  constructor(reason: string) {
    super(`The files to store cannot be bundled: ${reason}`);
    this.name = "PrecacheBundleError";
  }
}

function isPage({ kind }: KeyedFile): boolean {
  return kind === "";
}

function isCode({ kind }: KeyedFile): boolean {
  return kind === ".css" || kind === ".js";
}

function isMedia(file: KeyedFile): boolean {
  return !isPage(file) && !isCode(file) && !isAtRoot(file);
}

/** The app icons and the manifest. Their address stays when they change, so they never come alone. */
function isAtRoot(file: KeyedFile): boolean {
  return !isPage(file) && !file.key.startsWith("assets/");
}

function precachedFiles(worker: string, publicDir: string): readonly KeyedFile[] {
  const entries = [...worker.matchAll(/\{url:"([^"]+)",revision:(?:"([^"]+)"|null)\}/g)];
  const listed = worker.match(/\brevision:/g)?.length ?? 0;
  if (entries.length === 0 || entries.length !== listed) {
    throw new PrecacheBundleError(`sw.js lists ${listed}, and ${entries.length} can be read`);
  }
  return entries
    .map(([, url = "", revision]) => {
      const kind = extname(url);
      const path = join(publicDir, kind === "" ? join(url, "index.html") : url);
      if (!existsSync(path)) throw new PrecacheBundleError(`${url} is not in the build`);
      const bytes = readFileSync(path);
      const key = revision === undefined ? url : `${url}?__WB_REVISION__=${revision}`;
      return { key, kind, size: bytes.length, file: bundledFile(url, kind, bytes) };
    })
    .toSorted((a, b) => (a.key < b.key ? -1 : 1));
}

function bundledFile(url: string, kind: string, bytes: Buffer): BundledFile {
  const text = textTypes[kind];
  if (text !== undefined) return { type: text, text: bytes.toString("utf8") };
  const binary = binaryTypes[kind];
  if (binary !== undefined) return { type: binary, base64: bytes.toString("base64") };
  throw new PrecacheBundleError(`${url} has an unknown type`);
}

function bundlesOf(files: readonly KeyedFile[]): readonly (readonly KeyedFile[])[] {
  const bundles: KeyedFile[][] = [];
  let room = 0;
  for (const file of files) {
    if (file.size > room) {
      bundles.push([]);
      room = largestBundle;
    }
    bundles.at(-1)?.push(file);
    room -= file.size;
  }
  return bundles;
}
