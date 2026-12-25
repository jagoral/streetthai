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
    /** Installs this version, and rejects when the worker would never start. */
    install: async () => {
      const promises: Promise<unknown>[] = [];
      target.dispatchEvent(
        Object.assign(new Event("install", { cancelable: true }), {
          waitUntil: (promise: Promise<unknown>) => promises.push(promise),
        }),
      );
      await Promise.all(promises);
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

function keyOf(request: Request | string): string {
  return new URL(typeof request === "string" ? request : request.url, origin).href;
}
