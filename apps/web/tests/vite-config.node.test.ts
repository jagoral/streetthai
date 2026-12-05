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

test("@vite-pwa/tanstack is pinned exactly in the catalog with its undeclared peers as devDependencies", () => {
  const rootManifest: { workspaces: { catalog: Record<string, string> } } = JSON.parse(
    readFileSync(new URL("../../package.json", webDir), "utf8"),
  );
  const { catalog } = rootManifest.workspaces;
  for (const name of ["@vite-pwa/tanstack", "@unplugin-pwa/core", "magicast"]) {
    expect(catalog[name], `catalog pins ${name}`).toMatch(/^\d+\.\d+\.\d+$/);
  }
  expect(catalog["@vite-pwa/tanstack"]).toBe("0.0.5");

  const manifest: { devDependencies: Record<string, string> } = JSON.parse(
    readFileSync(new URL("package.json", webDir), "utf8"),
  );
  expect(manifest.devDependencies).toMatchObject({
    "@vite-pwa/tanstack": "catalog:",
    "@unplugin-pwa/core": "catalog:",
    magicast: "catalog:",
  });
});

test("the PWA plugin bundles into SSR and generates a Workbox service worker without manifest icons", () => {
  expect(viteConfig.ssr?.noExternal).toEqual(["@vite-pwa/tanstack"]);
  expect(pwaOptions).toMatchObject({
    strategies: "generateSW",
    registerType: "autoUpdate",
    includeManifestIcons: false,
  });
});

test("the nested index.html workaround maps a/b/index.html to a/b under a PLATFORM comment", async () => {
  const [transform] = pwaOptions.generateSW.manifestTransforms;
  assert.ok(transform, "a manifest transform is configured");
  const entries = ["index.html", "settings/index.html", "a/b/index.html", "assets/x.js"].map(
    (url) => ({ url, revision: null, size: 0 }),
  );

  const result = await transform(entries);

  expect(result.manifest.map(({ url }) => url)).toEqual([
    "index.html",
    "settings",
    "a/b",
    "assets/x.js",
  ]);
  expect(readFileSync(new URL("vite.config.ts", webDir), "utf8")).toMatch(
    /\/\/ PLATFORM: @vite-pwa\/tanstack@0\.0\.5 .*\n.*\n\s+manifestTransforms:/,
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
  });
});
