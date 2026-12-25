import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import type { Pack, PackedFile } from "./store-packs.ts";

/**
 * Puts the files that the built `sw.js` stores into a few packs, and the code that stores them from there
 * at the start of `sw.js`. Pages stand together, because they are nearly the same and compress to almost
 * nothing in one file, and because an update changes them all. Code, and the pictures, fonts and sounds,
 * which rarely change, have packs of their own.
 */
export async function writePrecachePacks(publicDir: string): Promise<void> {
  const swPath = join(publicDir, "sw.js");
  const worker = readFileSync(swPath, "utf8");
  const files = precachedFiles(worker, publicDir);
  const groups = [isPage, isCode, isRest].map((isOne) => files.filter(isOne));
  const packs = groups.flatMap(packsOf).map((packed, index): Pack => {
    const json = JSON.stringify(Object.fromEntries(packed.map(({ key, file }) => [key, file])));
    const hash = createHash("sha256").update(json).digest("hex").slice(0, 8);
    const address = `/assets/precache-${index}-${hash}.json`;
    writeFileSync(join(publicDir, address), json);
    return { address, keys: packed.map(({ key }) => key) };
  });
  const built = await Bun.build({
    entrypoints: [join(import.meta.dirname, "install.ts")],
    define: { PRECACHE_PACKS: JSON.stringify(packs) },
    format: "iife",
    minify: true,
  });
  const [install] = built.outputs;
  if (install === undefined) throw new PrecachePackError("the install code did not build");
  writeFileSync(swPath, `${await install.text()}\n${worker}`);
}

/** Packs stay small enough that a phone reads one with ease, and that a lost signal costs little. */
const largestPack = 2_000_000;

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
  readonly file: PackedFile;
}

class PrecachePackError extends Error {
  constructor(reason: string) {
    super(`The files to store cannot be packed: ${reason}`);
    this.name = "PrecachePackError";
  }
}

function isPage({ kind }: KeyedFile): boolean {
  return kind === "";
}

function isCode({ kind }: KeyedFile): boolean {
  return kind === ".css" || kind === ".js";
}

function isRest(file: KeyedFile): boolean {
  return !isPage(file) && !isCode(file);
}

function precachedFiles(worker: string, publicDir: string): readonly KeyedFile[] {
  const entries = [...worker.matchAll(/\{url:"([^"]+)",revision:(?:"([^"]+)"|null)\}/g)];
  if (entries.length === 0) throw new PrecachePackError("sw.js lists none");
  return entries
    .map(([, url = "", revision]) => {
      const kind = extname(url);
      const path = join(publicDir, kind === "" ? join(url, "index.html") : url);
      if (!existsSync(path)) throw new PrecachePackError(`${url} is not in the build`);
      const bytes = readFileSync(path);
      const key = revision === undefined ? url : `${url}?__WB_REVISION__=${revision}`;
      return { key, kind, size: bytes.length, file: packedFile(url, kind, bytes) };
    })
    .toSorted((a, b) => (a.key < b.key ? -1 : 1));
}

function packedFile(url: string, kind: string, bytes: Buffer): PackedFile {
  const text = textTypes[kind];
  if (text !== undefined) return { type: text, text: bytes.toString("utf8") };
  const binary = binaryTypes[kind];
  if (binary !== undefined) return { type: binary, base64: bytes.toString("base64") };
  throw new PrecachePackError(`${url} has an unknown type`);
}

function packsOf(files: readonly KeyedFile[]): readonly (readonly KeyedFile[])[] {
  const packs: KeyedFile[][] = [];
  let room = 0;
  for (const file of files) {
    if (file.size > room) {
      packs.push([]);
      room = largestPack;
    }
    packs.at(-1)?.push(file);
    room -= file.size;
  }
  return packs;
}
