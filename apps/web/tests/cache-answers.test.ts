import { spawn, type ChildProcess } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { askByTag, keepNoLonger } from "../src/server/cache-answers.ts";

const output = join(import.meta.dirname, "../.output");
const [askEachTime, forAYear, forADay] = [
  "no-cache",
  "public, max-age=31536000, immutable",
  "public, max-age=86400",
];

test("an answer without a word of its own is asked for each time, and a failed one is never kept", () => {
  expect([said(200), said(304), said(307)]).toEqual([askEachTime, askEachTime, askEachTime]);
  expect([said(200, "no-store"), said(200, forAYear)]).toEqual(["no-store", forAYear]);
  expect([said(404), said(404, forAYear), said(500)]).toEqual(["no-store", "no-store", "no-store"]);
});

test("only the tag says that a file is unchanged, also one that Cloudflare marked as weak", () => {
  const headers = new Headers({
    "if-modified-since": "Tue, 29 Dec 2026 00:00:00 GMT",
    "if-none-match": 'W/"tag"',
  });
  askByTag(headers);
  expect([...headers]).toEqual([["if-none-match", '"tag"']]);
});

describe("the built server", () => {
  let server: ChildProcess;
  let origin = "";
  beforeAll(async () => {
    server = spawn("bun", [join(output, "server/index.mjs")], {
      env: { ...process.env, PORT: "0", HOST: "127.0.0.1", NODE_ENV: "production" },
    });
    origin = await addressOf(server);
  });
  afterAll(() => {
    server.kill();
  });

  const ask = (path: string, headers = {}) => fetch(origin + path, { headers });
  const kept = async (path: string) => {
    const answer = await ask(path);
    return [answer.status, answer.headers.get("cache-control")];
  };

  test.each([
    "/",
    "/phrases",
    "/food",
    "/settings",
    "/phrases/hello",
    "/phrases/hello/replies",
    "/plans",
    "/sw.js",
    "/manifest.webmanifest",
  ])("%s is asked for each time", async (path) => {
    expect(await kept(path)).toEqual([200, askEachTime]);
  });

  test("a file with a hash in its name is kept for a year, and a picture without one for a day", async () => {
    const files = readdirSync(join(output, "public/assets"));
    const one = (ending: RegExp) => `/assets/${files.find((file) => ending.test(file))}`;
    const hashed = [/\.js$/, /\.css$/, /\.svg$/, /\.woff2$/, /^precache-.*\.json$/].map(one);
    expect(await Promise.all(hashed.map(kept))).toEqual(hashed.map(() => [200, forAYear]));
    const pictures = ["/pwa-192x192.png", "/apple-touch-icon.png", "/share-picture.png"];
    expect(await Promise.all(pictures.map(kept))).toEqual(pictures.map(() => [200, forADay]));
  });

  test("a file that is gone is neither answered with a page nor kept", async () => {
    const gone = ["/assets/gone-abcdef12.js", "/assets/precache-0-00000000.json"];
    for (const path of gone) {
      const answer = await ask(path);
      expect([answer.status, answer.headers.get("cache-control")]).toEqual([404, "no-store"]);
      expect(answer.headers.get("content-type")).not.toContain("text/html");
    }
    expect(await kept("/nothing-here")).toEqual([404, "no-store"]);
  });

  test.each(["/", "/sw.js"])(
    "%s is unchanged for its own tag alone, and a newer date brings the whole file",
    async (path) => {
      const tag = (await ask(path)).headers.get("etag") ?? "";
      expect(tag).not.toBe("");
      expect((await ask(path, { "if-none-match": tag })).status).toBe(304);
      expect((await ask(path, { "if-none-match": `W/${tag}` })).status).toBe(304);
      const newer = {
        "if-none-match": '"other"',
        "if-modified-since": "Fri, 01 Jan 2100 00:00:00 GMT",
      };
      const whole = await ask(path, newer);
      expect(whole.status).toBe(200);
      const file = path === "/" ? "index.html" : path;
      expect(await whole.text()).toBe(readFileSync(join(output, "public", file), "utf8"));
    },
  );
});

/** What an answer says of its own keeping after the server had its word. */
function said(status: number, own?: string): string | null {
  const headers = new Headers(own === undefined ? {} : { "cache-control": own });
  keepNoLonger({ status, headers });
  return headers.get("cache-control");
}

/** The address that the server says it listens on. The system gives it a free port. */
function addressOf(server: ChildProcess): Promise<string> {
  return new Promise((resolve, reject) => {
    let words = "";
    server.stdout?.on("data", (part) => {
      words += String(part);
      const [address] = /http:\/\/[\w.]+:\d+/.exec(words) ?? [];
      if (address !== undefined) resolve(address);
    });
    server.once("exit", (code) => reject(new ServerStoppedError(code)));
  });
}

class ServerStoppedError extends Error {
  constructor(code: number | null) {
    super(`The built server stopped with code ${code} before it listened.`);
    this.name = "ServerStoppedError";
  }
}
