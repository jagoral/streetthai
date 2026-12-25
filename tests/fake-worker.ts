import { existsSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { createContext, runInContext } from "node:vm";

const origin = "https://streetthai.test";

class FetchEvent extends Event {}

/** Runs the built `sw.js` with a phone and a server that a test controls, and never with a clock. */
export function startWorker(publicDir: string, stored = new Map<string, Response>()) {
  const target = new EventTarget();
  const asked: string[] = [];
  let answer = (path: string) => answerFromBuild(publicDir, path);
  let waiting: (() => void)[] = [];
  const cache = createFakeCache(stored);
  const context = createContext({
    URL,
    FetchEvent,
    Request,
    Response,
    Headers,
    Uint8Array,
    atob,
    console,
    setTimeout,
    location: new URL("/sw.js", origin),
    registration: { scope: `${origin}/` },
    clients: { claim: async () => {} },
    skipWaiting: async () => {},
    addEventListener: target.addEventListener.bind(target),
    caches: { open: async () => cache, match: cache.match },
    importScripts: (url: string) =>
      runInContext(readFileSync(join(publicDir, new URL(url, origin).pathname), "utf8"), context),
    fetch: async (request: Request | string) => {
      const { pathname } = new URL(typeof request === "string" ? request : request.url, origin);
      asked.push(pathname);
      await new Promise<void>((resolve) => waiting.push(resolve));
      return answer(pathname);
    },
  });
  runInContext("self = globalThis", context);
  runInContext(readFileSync(join(publicDir, "sw.js"), "utf8"), context);

  return {
    asked,
    stored,
    answerWith: (next: typeof answer) => {
      answer = next;
    },
    /** Installs with three requests at a time, as Chromium does, and counts the round trips. */
    install: async () => {
      let roundTrips = 0;
      const results: ("stored" | "failed")[] = [];
      await nextTask();
      const promises: Promise<unknown>[] = [];
      target.dispatchEvent(
        Object.assign(new Event("install", { cancelable: true }), {
          waitUntil: (promise: Promise<unknown>) => promises.push(promise),
        }),
      );
      void Promise.all(promises).then(
        () => results.push("stored"),
        () => results.push("failed"),
      );
      for (await nextTask(); results.length === 0; await nextTask()) {
        if (waiting.length === 0) continue;
        roundTrips += 1;
        const answered = waiting.slice(0, 3);
        waiting = waiting.slice(3);
        for (const go of answered) go();
      }
      return { result: results[0], roundTrips };
    },
    /** What the worker answers a page, or nothing when it leaves the request to the network. */
    open: async (path: string): Promise<Response | undefined> => {
      let response: Promise<Response> | undefined;
      const request = new Request(new URL(path, origin));
      target.dispatchEvent(
        Object.assign(new FetchEvent("fetch"), {
          request,
          waitUntil: () => {},
          respondWith: (promise: Promise<Response>) => {
            response = promise;
          },
        }),
      );
      return response;
    },
  };
}

function createFakeCache(stored: Map<string, Response>) {
  return {
    keys: async () => [...stored.keys()].map((url) => new Request(url)),
    match: async (request: Request | string) => stored.get(keyOf(request))?.clone(),
    put: async (request: Request | string, response: Response) => {
      stored.set(keyOf(request), response);
    },
  };
}

function answerFromBuild(publicDir: string, path: string): Response {
  const file = join(publicDir, extname(path) === "" ? join(path, "index.html") : path);
  return existsSync(file) ? new Response(readFileSync(file)) : new Response("", { status: 404 });
}

function nextTask(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

function keyOf(request: Request | string): string {
  return new URL(typeof request === "string" ? request : request.url, origin).href;
}
