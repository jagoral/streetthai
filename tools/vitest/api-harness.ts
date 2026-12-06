import { spawn, type ChildProcess } from "node:child_process";
import { request } from "node:http";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vitest/config";

/**
 * Serves `/api/v1/*` on the Vitest browser origin by proxying to a real Bun server running
 * `packages/api/tests/harness/api-server.ts`, started on the first API request. Same origin
 * keeps the page's localhost-only Content-Security-Policy intact.
 */
export function apiHarness(): Plugin {
  let server: Promise<{ port: number; child: ChildProcess }> | undefined;

  return {
    name: "streetthai:api-harness",
    configureServer(vite) {
      vite.httpServer?.on("close", () => {
        void server?.then(({ child }) => child.kill());
      });
      vite.middlewares.use("/api/v1", (incoming, outgoing) => {
        server ??= startHarness();
        void server.then(({ port }) => {
          const upstream = request(
            {
              host: "127.0.0.1",
              port,
              method: incoming.method,
              path: `/api/v1${incoming.url ?? ""}`,
              headers: incoming.headers,
            },
            (response) => {
              outgoing.writeHead(response.statusCode ?? 502, response.headers);
              response.pipe(outgoing);
            },
          );
          outgoing.on("close", () => upstream.destroy());
          upstream.on("error", () => outgoing.destroy());
          incoming.pipe(upstream);
        });
      });
    },
  };
}

function startHarness(): Promise<{ port: number; child: ChildProcess }> {
  const child = spawn("bun", [harnessEntry], { stdio: ["ignore", "pipe", "inherit"] });
  process.once("exit", () => child.kill());
  return new Promise((resolve, reject) => {
    child.once("error", reject);
    child.stdout?.setEncoding("utf8").on("data", (chunk: string) => {
      const match = /listening (\d+)/.exec(chunk);
      if (match?.[1] !== undefined) resolve({ port: Number(match[1]), child });
    });
  });
}

const harnessEntry = fileURLToPath(
  new URL("../../packages/api/tests/harness/api-server.ts", import.meta.url),
);
