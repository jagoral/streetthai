import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import viteConfig, {
  nitroOptions,
  prerenderedRoutes,
  pwaOptions,
  tanstackStartOptions,
} from "../vite.config.ts";

const webDir = new URL("../", import.meta.url);

test("vite-plugin-pwa and workbox-window are pinned exactly in the catalog as web dependencies", () => {
  const rootManifest: { workspaces: { catalog: Record<string, string> } } = JSON.parse(
    readFileSync(new URL("../../package.json", webDir), "utf8"),
  );
  const { catalog } = rootManifest.workspaces;
  expect(catalog).toMatchObject({ "vite-plugin-pwa": "2.0.0", "workbox-window": "7.4.1" });
  expect(catalog).not.toHaveProperty("@vite-pwa/tanstack");

  const manifest: { devDependencies: Record<string, string> } = JSON.parse(
    readFileSync(new URL("package.json", webDir), "utf8"),
  );
  expect(manifest.devDependencies).toMatchObject({
    "vite-plugin-pwa": "catalog:",
    "workbox-window": "catalog:",
  });
});

test("the PWA plugin generates a claiming Workbox service worker without manifest icons", () => {
  const names = (viteConfig.plugins ?? [])
    .flat()
    .map((plugin) => (plugin && "name" in plugin ? plugin.name : undefined));
  expect(names).toContain("vite-plugin-pwa");
  expect(pwaOptions).toMatchObject({
    strategies: "generateSW",
    registerType: "autoUpdate",
    includeManifestIcons: false,
    workbox: { clientsClaim: true, skipWaiting: true, navigateFallback: null },
  });
});

test("the nested index.html workaround keys index.html by route (/ and a/b) under a PLATFORM comment", async () => {
  const [transform] = pwaOptions.workbox.manifestTransforms;
  assert.ok(transform, "a manifest transform is configured");
  const entries = ["index.html", "settings/index.html", "a/b/index.html", "assets/x.js"].map(
    (url) => ({ url, revision: null, size: 0 }),
  );

  const result = await transform(entries);

  expect(result.manifest.map(({ url }) => url)).toEqual(["/", "settings", "a/b", "assets/x.js"]);
  expect(readFileSync(new URL("vite.config.ts", webDir), "utf8")).toMatch(
    /\/\/ PLATFORM: workbox-build@7\.4\.1 .*\n.*\n\s+manifestTransforms:/,
  );
});

test("/ and /settings are prerendered through both Nitro routeRules and tanstackStart pages", () => {
  expect(prerenderedRoutes).toEqual(["/", "/settings"]);
  expect(tanstackStartOptions).toEqual({
    prerender: { enabled: true, crawlLinks: false },
    pages: [{ path: "/" }, { path: "/settings" }],
  });
  expect(nitroOptions.routeRules).toEqual({
    "/": { prerender: true },
    "/settings": { prerender: true },
    "/sw.js": { headers: { "cache-control": "no-cache" } },
  });
});
