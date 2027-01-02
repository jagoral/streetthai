import { fileURLToPath } from "node:url";
import { test as base, expect, type BrowserContext } from "@playwright/test";
import { playNoSound } from "./no-sound.ts";

export { expect };

export interface NetworkGuard {
  blockedOrigins: () => readonly string[];
  assertNoBlockedRequests: () => void;
}

interface SpecFixtures {
  networkGuard: NetworkGuard;
  /** Whether nobody has pressed Start on the device, so that `/` is the landing page. */
  isNew: boolean;
  /** Whether a started device has chosen a polite word, so that no page asks for it. */
  hasPoliteWord: boolean;
  started: void;
}

/**
 * Playwright `test` whose every browser context aborts requests to non-localhost origins and
 * fails the test when any was attempted. Audio Clips, which screens load on their own, are answered
 * from a local fixture. Its device has been started, unless `isNew` is set, and has a polite word, unless
 * `hasPoliteWord` is false. Specs import `test` and `expect` from here.
 */
export const test = base.extend<SpecFixtures>({
  isNew: [false, { option: true }],
  hasPoliteWord: [true, { option: true }],
  started: [
    async ({ context, isNew, hasPoliteWord }, use) => {
      if (!isNew) {
        await context.addInitScript((hasWord) => {
          const wordKey = "streetthai.polite-word.v1";
          try {
            localStorage.setItem("streetthai.started.v1", "1");
            if (!hasWord || localStorage.getItem(wordKey) !== null) return;
            localStorage.setItem(wordKey, "krap");
          } catch {
            return;
          }
        }, hasPoliteWord);
      }
      await use();
    },
    { auto: true },
  ],
  networkGuard: [
    async ({ context }, use) => {
      const guard = await guardNetwork(context);
      await use(guard);
      guard.assertNoBlockedRequests();
    },
    { auto: true },
  ],
});

/**
 * Aborts every request from `context` to a non-localhost origin and records its origin. Audio Clips are answered
 * from the local fixture, and nobody hears them.
 */
export async function guardNetwork(context: BrowserContext): Promise<NetworkGuard> {
  const blocked: string[] = [];
  await playNoSound(context);
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (isLocalOrigin(url)) {
      await route.fallback();
      return;
    }
    blocked.push(url.origin);
    await route.abort("blockedbyclient");
  });
  await context.route("https://audio.streetthai.app/**", (route) =>
    route.fulfill({
      contentType: "audio/mpeg",
      headers: { "access-control-allow-origin": "*" },
      path: fixtureClip,
    }),
  );
  return {
    blockedOrigins: () => [...blocked],
    assertNoBlockedRequests: () => {
      if (blocked.length > 0) {
        throw new Error(`Blocked request to non-localhost origin ${blocked.join(", ")}`);
      }
    },
  };
}

const fixtureClip = fileURLToPath(
  new URL("../src/content/fixtures/fixture-clip.mp3", import.meta.url),
);
const localHostnames = new Set(["localhost", "127.0.0.1", "[::1]"]);

function isLocalOrigin(url: URL): boolean {
  return !url.protocol.startsWith("http") || localHostnames.has(url.hostname);
}
