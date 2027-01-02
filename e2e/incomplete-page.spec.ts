import { setTimeout } from "node:timers/promises";
import type { Page } from "@playwright/test";
import { landingTitle } from "./first-phrase.ts";
import { expect, test } from "./network-guard.ts";

const anyScript = /\/assets\/index-[\w-]+\.js$/;
const styles = /\/assets\/styles-[\w-]+\.css$/;

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });

/**
 * These flows keep the server silent or its files away. A page that hears at that moment that the computer has
 * lost its network holds the tap instead, so the state of the computer stays out.
 */
test.beforeEach(({ page }) =>
  page.addInitScript(() => {
    Object.defineProperty(navigator, "onLine", { get: () => true });
    window.addEventListener("offline", (event) => event.stopImmediatePropagation(), true);
  }),
);

test("a page whose script is missing loads again once, by itself, and works", async ({ page }) => {
  const pages = await openWithout(page, anyScript, { pages: 1 });
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  expect(pages()).toBe(2);
  await expect(alert(page)).toBeHidden();
});

test("a script that stays away brings one sentence and a button that loads the page again", async ({
  page,
}) => {
  const pages = await openWithout(page, anyScript, { pages: 3 });
  await expect(alert(page)).toContainText(
    "StreetThai did not load completely. Please reload the page.",
  );
  expect(pages()).toBe(2);
  await alert(page).getByRole("button", { name: "Reload" }).click();
  await expect.poll(pages).toBe(3);
  await expect(alert(page)).toBeVisible();
  expect(pages()).toBe(3);
  await alert(page).getByRole("button", { name: "Reload" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
});

test("a browser that blocks the storage of the site loads the page again only once too", async ({
  page,
}) => {
  await page.addInitScript(() => {
    for (const name of ["localStorage", "sessionStorage"]) {
      Object.defineProperty(window, name, {
        get: () => {
          throw new DOMException("blocked", "SecurityError");
        },
      });
    }
  });
  const pages = await openWithout(page, anyScript, { pages: 99 });
  await expect(alert(page)).toBeVisible();
  expect(pages()).toBe(2);
});

test("without a connection the page stays, and says why it is incomplete", async ({ page }) => {
  const pages = await openWithout(page, anyScript, { pages: 99, isOffline: true });
  await expect(alert(page)).toContainText("because there is no connection");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeAttached();
  expect(pages()).toBe(1);
});

test("a page without its styles loads again once, and the sentence can be read without them", async ({
  page,
}) => {
  const pages = await openWithout(page, styles, { pages: 99, isAppHeld: true });
  await expect(alert(page)).toBeVisible();
  expect(pages()).toBe(2);
  const box = await alert(page).boundingBox();
  expect(box?.width).toBeLessThanOrEqual(390 - 24);
});

test("styles that failed before the page could listen for it are noticed too", async ({ page }) => {
  await page.addInitScript(() => {
    addEventListener("error", (event) => event.stopImmediatePropagation(), true);
  });
  const pages = await openWithout(page, styles, { pages: 99, isAppHeld: true });
  await expect(alert(page)).toBeVisible();
  expect(pages()).toBe(2);
});

test("styles that come late, as on a slow line, bring no reload and no sentence", async ({
  page,
}) => {
  await page.route(styles, async (route) => {
    await setTimeout(slowAnswer);
    await route.fallback();
  });
  const pages = await openWithout(page, anyScript, { pages: 0 });
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  expect(await page.evaluate(() => performance.now())).toBeGreaterThan(slowAnswer);
  expect(pages()).toBe(1);
  await expect(alert(page)).toBeHidden();
});

test("a tap on Play before the app runs brings one line, which goes when Play works", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const app = Promise.withResolvers<void>();
  await page.route(/\/assets\/[^/]+\.js$/, async (route) => {
    await app.promise;
    await route.fallback();
  });
  await page.clock.install();
  await page.goto("/phrases/hello", { waitUntil: "commit" });
  const line = page.getByText("This page is still loading.");
  const play = page.getByRole("button", { name: "Play your line" });
  await expect(play).toBeVisible();
  await play.click();
  await play.click();
  await page.clock.fastForward(1000);
  await expect(line).toBeVisible();
  await expect(line).toHaveText("This page is still loading.");
  await page.clock.fastForward(7000);
  await expect(line).toHaveText(
    "This page is still loading. If nothing changes, close it and open it again.",
  );
  app.resolve();
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(line).toBeHidden();
  const plays = page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const start = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function playAndTell(this: HTMLMediaElement) {
          resolve();
          return start.call(this);
        };
      }),
  );
  await play.click();
  await plays;
});

test("a tap on More before the app runs opens its window as soon as the app runs", async ({
  page,
}) => {
  const app = Promise.withResolvers<void>();
  await page.route(/\/assets\/[^/]+\.js$/, async (route) => {
    await app.promise;
    await route.fallback();
  });
  await page.goto("/phrases/hello", { waitUntil: "commit" });
  const more = page.getByRole("button", { name: "More", exact: true });
  const sheet = page.getByRole("dialog", { name: "More" });
  await more.click();
  await expect(page.locator("html")).not.toHaveAttribute("data-hydrated", "true");
  app.resolve();
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(sheet).toBeHidden();
  await expect(more).toBeFocused();
  await page.getByRole("link", { name: "Next phrase" }).click();
  await expect(page).toHaveURL("/phrases/my-name-sam");
  await expect(sheet).toBeHidden();
});

for (const [button, address, viewport] of [
  ["on a phone", "/phrases/hello", { width: 390, height: 844 }],
  ["on a laptop", "/phrases/hello", { width: 1280, height: 800 }],
  ["on a page of its own on a phone", "/new/phrases/hello", { width: 390, height: 844 }],
  ["on a page of its own on a laptop", "/new/phrases/hello", { width: 1280, height: 800 }],
  ["on Home of a laptop", "/", { width: 1280, height: 800 }],
] as const) {
  test(`a tap on Save ${button} before the app runs saves the phrase, and a second one later keeps it saved`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await startedBefore(page);
    const save = page.getByRole("button", { name: "Save phrase" });
    for (const visit of ["first", "second"]) {
      const letGo = await holdApp(page);
      await page.goto(address, { waitUntil: "commit" });
      await save.click();
      await expect(page.locator("html")).not.toHaveAttribute("data-hydrated", "true");
      await expect(save).toHaveAttribute("aria-pressed", "false");
      await letGo();
      await expect(save, `the ${visit} tap`).toHaveAttribute("aria-pressed", "true");
      await expect
        .poll(() => page.evaluate(() => Object.keys(localStorage).join()))
        .not.toContain("saved-note");
      await expect(save, `the ${visit} tap`).toHaveAttribute("aria-pressed", "true");
    }
  });
}

test("a tap on Start of Today before the app runs opens the first visit of somebody who has held no talk yet", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startedBefore(page);
  await startEarly(page, "Start");
  await expect(page).toHaveURL("/new/start");
  await expect(page.getByRole("button", { name: "Spicy soup" })).toBeVisible();
});

test.describe("for somebody new", () => {
  test.use({ isNew: true });

  test("the landing page without its own code stays, loads again once by itself, and then says so", async ({
    page,
  }) => {
    const pages = await openWithout(page, /\/assets\/landing-here-[\w-]+\.js$/, { pages: 2 });
    await expect(alert(page)).toContainText("StreetThai did not load completely.");
    await expect(page.getByRole("heading", { level: 1, name: landingTitle })).toBeVisible();
    expect(pages()).toBe(2);
    await alert(page).getByRole("button", { name: "Reload" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await expect(page.getByRole("heading", { level: 1, name: landingTitle })).toBeVisible();
    expect(pages()).toBe(3);
  });

  test("a tap on a soup before the app runs begins the first visit with that soup, aloud", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const letGo = await holdApp(page);
    await page.goto("/new/start", { waitUntil: "commit" });
    const played = page.evaluate(
      () =>
        new Promise<string>((resolve) => {
          const { play: start } = HTMLMediaElement.prototype;
          HTMLMediaElement.prototype.play = function playAndTell(this: HTMLMediaElement) {
            if (!this.src.startsWith("data:")) resolve(this.src);
            return start.call(this);
          };
        }),
    );
    await page.getByRole("button", { name: "Soup that is not spicy" }).click();
    await expect(page.locator("html")).not.toHaveAttribute("data-hydrated", "true");
    await letGo();
    expect(await played).toMatch(/^(blob|http)/);
    await expect(page.locator('[data-slot="first-visit"] [data-soup="mild"]')).toBeVisible();
    await expect(page.getByRole("button", { name: "Spicy soup" })).toHaveCount(0);
  });
});

for (const [size, viewport] of [
  ["phone", { width: 390, height: 844 }],
  ["laptop", { width: 1280, height: 800 }],
] as const) {
  test(`a tap on Start of Today on a ${size} before the app runs begins the talk`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await startedBefore(page);
    await page.addInitScript(() =>
      localStorage.setItem("streetthai.talks-done.v1", '["evening:1"]'),
    );
    await startEarly(page, "Start the talk");
    await expect(page).toHaveURL("/new/talk");
    await expect(page.getByRole("button", { name: "Leave the talk" })).toBeVisible();
  });

  for (const address of ["/new/phrases", "/new/phrases/hello", "/new/phrases/places/first"]) {
    test(`a tap on Play on ${address} on a ${size} before the app runs plays the line`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await startedBefore(page);
      const letGo = await holdApp(page);
      await page.goto(address, { waitUntil: "commit" });
      const play = page
        .getByRole("main")
        .getByRole("button", { name: /^Play: / })
        .first();
      const name = (await play.getAttribute("aria-label")) ?? "";
      const played = page.evaluate(
        () =>
          new Promise<string>((resolve) => {
            const { play: start } = HTMLMediaElement.prototype;
            HTMLMediaElement.prototype.play = function playAndTell(this: HTMLMediaElement) {
              if (!this.src.startsWith("data:")) resolve(this.src);
              return start.call(this);
            };
          }),
      );
      await play.click();
      await letGo();
      expect(await played).toMatch(/^(blob|http)/);
      await expect(page.getByRole("button", { name, pressed: true }).first()).toBeVisible();
      await expect(page.getByText("This clip didn't play.")).toHaveCount(0);
    });
  }
}

for (const address of ["/new/phrases", "/new/phrases/hello"]) {
  test(`a tap on Show on ${address} before the app runs holds the Thai out`, async ({ page }) => {
    await startedBefore(page);
    const letGo = await holdApp(page);
    await page.goto(address, { waitUntil: "commit" });
    await page.getByRole("button", { name: /^Show/ }).first().click();
    await letGo();
    const shown = page.getByRole("dialog");
    await expect(shown).toBeVisible();
    await shown.getByRole("button", { name: "Close" }).click();
    await expect(shown).toBeHidden();
    await expect(page).toHaveURL(address);
  });
}

test.describe("with the app stored on the phone", () => {
  test.use({ serviceWorkers: "allow" });

  test("the page opens and works after its files are gone from the server", async ({
    page,
    context,
  }) => {
    const pages = await openWithout(page, anyScript, { pages: 0 });
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === "activated");
    let missing = 0;
    await context.route("**/assets/**", (route) => {
      missing += 1;
      return route.fulfill({ status: 404, contentType: "application/json", body: "{}" });
    });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Settings" })
      .click();
    await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
    expect(pages()).toBe(2);
    expect(missing).toBe(0);
    await expect(alert(page)).toBeHidden();
  });
});

for (const [name, viewport] of [
  ["phone", { width: 390, height: 844 }],
  ["laptop", { width: 1280, height: 800 }],
] as const) {
  test(`on a first visit on a ${name}, a tab whose files are gone opens by itself from the new version, and shows no error before`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    const pages = await openWithout(page, anyScript, { pages: 0 });
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await page.waitForLoadState("networkidle");
    await page.route("**/assets/**", (route) =>
      pages() > 1
        ? route.fallback()
        : route.fulfill({ status: 404, contentType: "application/json", body: "{}" }),
    );
    const answer = Promise.withResolvers<void>();
    await page.route("**/sw.js", async (route) => {
      await answer.promise;
      await route.fallback();
    });
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Settings" })
      .click();
    await expect(page.locator("main[aria-busy=true]")).toBeAttached();
    await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(0);
    answer.resolve();
    await expect.poll(pages).toBe(2);
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await expect(page).toHaveURL("/settings");
    await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
    expect(pages()).toBe(2);
  });
}

test("on a first visit, a tab whose files are gone says so while the server is silent, and Try again opens it", async ({
  page,
}) => {
  const pages = await openWithout(page, anyScript, { pages: 0 });
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.waitForLoadState("networkidle");
  await page.route("**/assets/**", (route) =>
    pages() > 1
      ? route.fallback()
      : route.fulfill({ status: 404, contentType: "application/json", body: "{}" }),
  );
  await page.route("**/sw.js", (route) => route.abort("internetdisconnected"));
  const asked = page.waitForEvent("requestfailed", {
    predicate: (request) => new URL(request.url()).pathname === "/sw.js",
  });
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Settings" })
    .click();
  await asked;
  await expect(
    page.getByRole("heading", { level: 1, name: "This page didn't load" }),
  ).toBeVisible();
  await expect(page).toHaveURL("/settings");
  expect(pages()).toBe(1);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
  expect(pages()).toBe(2);
});

/** How long a slow line takes for the styles, in ms. */
const slowAnswer = 2000;

interface Missing {
  /** For how many loads of the page the file is missing. */
  pages: number;
  /** Whether the server cannot be reached once the page itself has come. */
  isOffline?: boolean;
  /** Whether the scripts of the app never come, so that only the HTML can help. */
  isAppHeld?: boolean;
}

/** Opens Home without a file, and tells how many times the browser asked for the page. */
async function openWithout(
  page: Page,
  file: RegExp,
  { pages, isOffline = false, isAppHeld = false }: Missing,
): Promise<() => number> {
  let asked = 0;
  page.on("request", (request) => {
    if (request.isNavigationRequest()) asked += 1;
  });
  if (isOffline) {
    await page.route("**/*", (route) =>
      route.request().method() === "HEAD" ? route.abort("internetdisconnected") : route.fallback(),
    );
  }
  if (isAppHeld) await page.route(anyScript, () => {});
  await page.route(file, (route) =>
    asked > pages
      ? route.fallback()
      : isOffline
        ? route.abort("internetdisconnected")
        : route.fulfill({ status: 404, contentType: "application/json", body: "{}" }),
  );
  await page.goto("/", { waitUntil: "commit" });
  return () => asked;
}

/** Opens the browser of somebody who has pressed Start and chosen a polite word. */
async function startedBefore(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem("streetthai.started.v1", "1");
    localStorage.setItem("streetthai.polite-word.v1", "krap");
  });
}

/** Opens *Today* on a slow line and presses its large button while the page is only HTML. */
async function startEarly(page: Page, name: string): Promise<void> {
  const letGo = await holdApp(page);
  await page.goto("/new", { waitUntil: "commit" });
  await page.getByRole("button", { name, exact: true }).click({ force: true });
  await expect(page.locator("html")).not.toHaveAttribute("data-hydrated", "true");
  await letGo();
}

/** Holds the scripts of the app back, as a slow line does, until the returned function is called. */
async function holdApp(page: Page): Promise<() => Promise<void>> {
  const app = Promise.withResolvers<void>();
  const scripts = /\/assets\/[^/]+\.js$/;
  await page.route(scripts, async (route) => {
    await app.promise;
    await route.fallback();
  });
  return async () => {
    app.resolve();
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await page.unroute(scripts);
  };
}

function alert(page: Page) {
  return page.getByRole("alert");
}
