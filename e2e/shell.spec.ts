import type { APIRequestContext } from "@playwright/test";
import { designTokens } from "@streetthai/ui";
import { z } from "zod";
import { expect, test } from "./network-guard.ts";

test("the index route renders the installable app shell in the stored theme after hydration", async ({
  page,
}) => {
  const consoleMessages: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") {
      consoleMessages.push(message.text());
    }
  });
  page.on("pageerror", (error) => consoleMessages.push(error.message));
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => {
    localStorage.setItem("theme", "dark");
    const observer = new MutationObserver(() => {
      const main = document.querySelector("main");
      if (main === null) return;
      main.dataset["themeAtParse"] = document.documentElement.className;
      observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true });
  });

  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(page.locator("html")).toHaveClass("dark");
  await expect(page.locator("main")).toHaveAttribute("data-theme-at-parse", "dark");
  expect(
    await page.evaluate(() => ({
      colorScheme: getComputedStyle(document.documentElement).colorScheme,
      background: getComputedStyle(document.body).backgroundColor,
    })),
  ).toEqual({ colorScheme: "dark", background: rgb(designTokens.dark.color.background) });
  await expect(page.getByRole("heading", { level: 1, name: "StreetThai" })).toBeVisible();
  await expect(page.getByText("Works offline", { exact: true })).toBeVisible();

  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
    "content",
    "width=device-width, initial-scale=1, viewport-fit=cover",
  );
  expect(
    await page.locator("html").evaluate((html) => {
      const style = getComputedStyle(html);
      return {
        overscrollBehavior: style.overscrollBehaviorY,
        tapHighlight: style.getPropertyValue("-webkit-tap-highlight-color"),
      };
    }),
  ).toEqual({ overscrollBehavior: "none", tapHighlight: "rgba(0, 0, 0, 0)" });

  const appleTouchIcon = await page.locator('link[rel="apple-touch-icon"]').getAttribute("href");
  await expectSquarePng(page.request, appleTouchIcon, 180);
  for (const size of [16, 32]) {
    const favicon = page.locator(`link[rel="icon"][sizes="${size}x${size}"]`);
    await expectSquarePng(page.request, await favicon.getAttribute("href"), size);
  }

  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifestResponse = await page.request.get(manifestHref ?? "");
  expect(manifestResponse.ok()).toBe(true);
  const manifest = webManifest.parse(await manifestResponse.json());
  expect(manifest).toMatchObject({ start_url: "/", display: "standalone" });
  expect(manifest.icons).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ sizes: "192x192", purpose: "any" }),
      expect.objectContaining({ sizes: "512x512", purpose: "any" }),
      expect.objectContaining({ sizes: "512x512", purpose: "maskable" }),
    ]),
  );
  for (const icon of manifest.icons) {
    await expectSquarePng(page.request, icon.src, Number(icon.sizes.split("x")[0]));
  }
  expect(consoleMessages).toEqual([]);
});

const webManifest = z.object({
  name: z.literal("StreetThai"),
  short_name: z.string().min(1),
  start_url: z.string(),
  display: z.string(),
  icons: z.array(
    z.object({
      src: z.string(),
      sizes: z.string().regex(/^\d+x\d+$/),
      type: z.literal("image/png"),
      purpose: z.string(),
    }),
  ),
});

async function expectSquarePng(request: APIRequestContext, href: string | null, size: number) {
  const response = await request.get(href ?? "");
  expect(response.ok(), `${href} responds`).toBe(true);
  expect(response.headers()["content-type"]).toBe("image/png");
  const png = await response.body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)], `${href} dimensions`).toEqual([size, size]);
}

function rgb(hex: string): string {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16),
  );
  return `rgb(${red}, ${green}, ${blue})`;
}
