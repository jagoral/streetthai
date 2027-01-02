import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  expect,
  type Browser,
  type BrowserContext,
  type Locator,
  type Page,
  type Response,
  type Route,
} from "@playwright/test";
import { landingTitle } from "../first-steps.ts";
import { guardNetwork, type NetworkGuard } from "../network-guard.ts";

/** The widths of a phone and of a laptop, which show two different layouts. */
const sizes = {
  phone: { width: 390, height: 844 },
  laptop: { width: 1280, height: 800 },
} as const;

/**
 * The film of the landing page, known by what is in it. These tests end on that page about twenty times. WebKit on
 * Linux draws it without a graphics card, which took them half a second each time and the whole run over its limit.
 * The page also works without the film, and Chromium runs the same tests with it.
 */
const filmScript = findFilmScript();

/** A script that does not reach the page. */
export interface StoppedScript {
  /** Resolves once the page has asked for it in vain. */
  readonly stopped: Promise<void>;
  readonly letGo: () => Promise<void>;
}

/** One browser of one device, in which somebody learns. It has no storage in common with another one. */
export class Device {
  readonly page: Page;
  /** The bodies of all requests that this device sent to an account. */
  readonly sent: string[] = [];
  static readonly #opened: { device: Device; guard: NetworkGuard }[] = [];
  readonly #context: BrowserContext;
  readonly #isPhone: boolean;

  private constructor(context: BrowserContext, page: Page, isPhone: boolean) {
    this.#context = context;
    this.page = page;
    this.#isPhone = isPhone;
    context.on("request", (request) => {
      if (request.url().endsWith(progressPath)) this.sent.push(request.postData() ?? "");
    });
  }

  /** A new device, on which somebody has pressed Start and chosen a polite word. */
  static async open(browser: Browser, size: keyof typeof sizes): Promise<Device> {
    const device = await Device.openNew(browser, size);
    await device.start();
    return device;
  }

  /** A new device, on which nobody has opened the app yet. */
  static async openNew(browser: Browser, size: keyof typeof sizes): Promise<Device> {
    const context = await browser.newContext({ viewport: sizes[size] });
    const guard = await guardNetwork(context);
    // PLATFORM: vite@8.3.8 loads the page anew, again and again, when its socket does not get through a proxy.
    await context.routeWebSocket(/.*/, () => {});
    if (browser.browserType().name() === "webkit")
      await context.route(filmScript, (route) => route.abort());
    await context.addInitScript(() => {
      let sight: DocumentVisibilityState = "visible";
      Object.defineProperty(document, "visibilityState", { get: () => sight });
      window.addEventListener("test-sight", (event) => {
        if (event instanceof CustomEvent) sight = event.detail;
        document.dispatchEvent(new Event("visibilitychange"));
      });
    });
    const device = new Device(context, await context.newPage(), size === "phone");
    Device.#opened.push({ device, guard });
    return device;
  }

  /** Closes all devices of a test. It throws when one of them asked an address outside this computer. */
  static async closeAll(): Promise<void> {
    const opened = Device.#opened.splice(0);
    await Promise.all(opened.map(({ device }) => device.#context.close()));
    for (const { guard } of opened) guard.assertNoBlockedRequests();
  }

  /** What Start and the choice of the polite word leave in the area that is the current one. */
  async start(): Promise<void> {
    await this.load("/privacy");
    await this.page.evaluate(() => {
      const area = localStorage.getItem("streetthai.area.v1") ?? "";
      localStorage.setItem(`${area}streetthai.started.v1`, "1");
      localStorage.setItem(`${area}streetthai.polite-word.v1`, "krap");
    });
  }

  /** Opens a page, and waits until the app runs in it, so that no tap comes too early. */
  async load(path: string, page = this.page): Promise<void> {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  }

  /** Loads the open page again, and waits until the app runs in it. */
  async loadAgain(): Promise<void> {
    await this.page.reload();
    await expect(this.page.locator("html")).toHaveAttribute("data-hydrated", "true");
  }

  /** Opens a page anew, as somebody does who opens the app again, and waits until it has exchanged. */
  async visit(path: string, page = this.page): Promise<void> {
    const isSignedIn = page.url() !== "about:blank" && (await page.evaluate(readEmail)) !== "";
    const answered = isSignedIn ? page.waitForResponse(isExchange) : undefined;
    await this.load(path, page);
    await answered;
    await this.atRest(page);
  }

  /** Waits until nothing is on its way and nothing waits. A guest has nothing to exchange. */
  async atRest(page = this.page): Promise<void> {
    await expect.poll(() => page.evaluate(readRest)).toBe("at rest");
  }

  async save(phraseId: string): Promise<void> {
    await this.visit(`/phrases/${phraseId}`);
    await this.tapSave(true);
  }

  /** Taps the bookmark of the open phrase, and waits until the database of the device holds the change. */
  async tapSave(isSaved: boolean, page = this.page): Promise<void> {
    await this.tapBookmark(isSaved, page);
    await expect
      .poll(() => page.evaluate(() => Object.keys(localStorage).join()))
      .not.toContain("saved-note");
  }

  /** The same without the wait: without a signal the code of the database may be missing, and a note keeps the tap. */
  async tapBookmark(isSaved: boolean, page = this.page): Promise<void> {
    const button = page.getByRole("button", { name: "Save phrase" });
    await expect(button).toHaveAttribute("aria-pressed", String(!isSaved));
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", String(isSaved));
  }

  /** Whether the device itself holds a save now: in the database, or in a note that the next start carries out. */
  async expectHeld(phraseId: string): Promise<void> {
    await expect.poll(() => this.page.evaluate(readHeld)).toContain(phraseId);
  }

  /**
   * Stops the script that holds these words. A build gives it only a hash as its name, so it is known by what is in it.
   */
  async stopScript(words: string): Promise<StoppedScript> {
    const { promise: stopped, resolve: tell } = Promise.withResolvers<void>();
    const scripts = /\.(?:js|tsx?)(?:\?|$)/;
    const stop = async (route: Route) => {
      const response = await route.fetch();
      if (!(await response.text()).includes(words)) return route.fulfill({ response });
      await route.abort();
      tell();
    };
    await this.page.route(scripts, stop);
    return { stopped, letGo: () => this.page.unroute(scripts, stop) };
  }

  /** The saved phrases after the app was opened again. */
  async expectSaved(...phraseIds: readonly string[]): Promise<void> {
    await this.visit("/saved");
    if (phraseIds.length === 0) {
      await expect(this.page.getByText("Nothing saved yet", { exact: true })).toBeVisible();
      return;
    }
    const rows = this.page.locator('a[href*="list=saved"]');
    await expect
      .poll(async () => {
        const all = await rows.evaluateAll((links) =>
          links.map((link) => link.getAttribute("href")),
        );
        return [
          ...new Set(all.map((href) => /^\/phrases\/([^/?]+)/.exec(href ?? "")?.[1])),
        ].toSorted();
      })
      .toEqual(phraseIds.toSorted());
  }

  /** What an older version of the app has left of somebody who opened these phrases. */
  async openedBefore(...phraseIds: readonly string[]): Promise<void> {
    await this.load("/privacy");
    await this.page.evaluate((opened) => {
      const area = localStorage.getItem("streetthai.area.v1") ?? "";
      localStorage.setItem(
        `${area}streetthai.places.v2`,
        JSON.stringify({ opened, recent: opened }),
      );
    }, phraseIds);
  }

  /** The phrases that count as opened here. */
  async expectOpened(...phraseIds: readonly string[]): Promise<void> {
    await expect
      .poll(() => this.page.evaluate(readOpened))
      .toEqual(expect.arrayContaining([...phraseIds]));
  }

  /** Waits until the device holds a key with this name, in whatever area. */
  async expectKept(name: string): Promise<void> {
    await expect
      .poll(() => this.page.evaluate(() => Object.keys(localStorage).join()))
      .toContain(name);
  }

  /** The app goes to the background, which is when it sends what waits. */
  async leave(page = this.page): Promise<void> {
    await page.evaluate(() =>
      window.dispatchEvent(new CustomEvent("test-sight", { detail: "hidden" })),
    );
  }

  async comeBack(page = this.page): Promise<void> {
    await page.evaluate(() =>
      window.dispatchEvent(new CustomEvent("test-sight", { detail: "visible" })),
    );
  }

  /** Somebody switches away and back so fast that the app has not finished what it does in the background. */
  async glanceAway(): Promise<void> {
    await this.page.evaluate(() => {
      for (const detail of ["hidden", "visible"])
        window.dispatchEvent(new CustomEvent("test-sight", { detail }));
    });
  }

  async signal(isThere: boolean): Promise<void> {
    await this.#context.setOffline(!isThere);
  }

  /** Signs in with the code of the email, as a person does. */
  async signIn(email: string): Promise<void> {
    await this.visit("/settings");
    if (this.#isPhone) await this.page.getByRole("button", { name: /^Sign in/ }).click();
    await this.signInHere(email);
  }

  /** Signs in where the sign-in is open already, and waits until the device has exchanged. No other tab may be open. */
  async signInHere(email: string): Promise<void> {
    const answered = this.page.waitForResponse(isExchange);
    await this.#enterCode(email);
    await answered;
    await expect(this.page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await this.atRest();
  }

  /** Signs in where the app must ask first, so nothing is sent. */
  async signInAgain(email: string): Promise<void> {
    await this.load("/settings");
    if (this.#isPhone) await this.page.getByRole("button", { name: /^Sign in/ }).click();
    await this.#enterCode(email);
  }

  /** Signs in with the link at the top of the first page. */
  async signInOnFirstPage(email: string): Promise<void> {
    await this.page.getByRole("button", { name: "Sign in", exact: true }).click();
    await this.#enterCode(email);
  }

  /** Signs in where the app asks about what was learned here before, and says that it is theirs. */
  async signInAndAdd(email: string): Promise<void> {
    await this.signInAgain(email);
    await this.page.getByRole("button", { name: /^Yes, (it is|they are) mine$/ }).click();
    const answered = this.page.waitForResponse(isExchange);
    await this.page.getByRole("button", { name: /^Put (it|them) into my account$/ }).click();
    await answered;
    await expect(this.page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await this.atRest();
  }

  /** Says that the phrases in the question are not theirs, and waits until the app has begun anew without them. */
  async partFrom(question: Locator): Promise<void> {
    await expect(question).toBeVisible();
    await this.loadAnewBy(question.getByRole("button", { name: "No, it is not mine" }));
    await this.atRest();
  }

  /** Taps something that loads the app anew, and waits until it has. The page that goes carries a mark. */
  async loadAnewBy(button: Locator): Promise<void> {
    const html = this.page.locator("html");
    await html.evaluate((element) => element.setAttribute("data-goes", ""));
    await button.click();
    await expect(html).not.toHaveAttribute("data-goes");
    await expect(this.page.locator("html")).toHaveAttribute("data-hydrated", "true");
  }

  async #enterCode(email: string): Promise<void> {
    const { page } = this;
    await page.getByRole("textbox", { name: "Email" }).fill(email);
    await page.getByRole("button", { name: "Send 6-digit code" }).click();
    const code = page.locator('input[autocomplete="one-time-code"]');
    await expect(code).toBeAttached();
    const response = await page.request.get("/test/code", { params: { email } });
    await code.fill(await response.text());
    await expect.poll(() => page.evaluate(readEmail).catch(() => "")).toBe(email);
  }

  /** Lets something on the way answer instead of the API from now on, in all tabs. */
  async askApi(answer: (route: Route) => Promise<void>): Promise<void> {
    await this.#context.unroute(apiPaths);
    await this.#context.route(apiPaths, answer);
  }

  /** What 90 days without a visit do on the server. The device hears of it at its next request. */
  async endSessionsOf(email: string): Promise<void> {
    await this.page.request.get("/test/end-sessions", { params: { email } });
  }

  /** The question after a session has ended. */
  get endedQuestion(): Locator {
    return this.page.getByRole("dialog", { name: "Is this your account?" });
  }

  /** The phrases that count as opened in the area that is the current one now. */
  opened(): Promise<readonly string[]> {
    return this.page.evaluate(readOpened);
  }

  /** What the empty app says after a sign-out. */
  get goodbye(): Locator {
    return this.page.getByRole("dialog", {
      name: /^You are signed out$|^Your progress is still on this (phone|device)$/,
    });
  }

  /** Signs out. The app then starts empty, at the landing page. */
  async signOut(): Promise<void> {
    await this.visit("/settings/account");
    await this.page.getByRole("button", { name: "Sign out" }).click();
    await expect(this.goodbye).toContainText("are in your account");
    await this.goodbye.getByRole("button", { name: "Go on" }).click();
    await this.expectEmptyStart();
  }

  /** The polite word in the area that is the current one now. A star behind it means that the database waits for it. */
  politeWord(): Promise<string | undefined> {
    return this.page.evaluate(() => {
      const area = localStorage.getItem("streetthai.area.v1") ?? "";
      return localStorage.getItem(`${area}streetthai.polite-word.v1`)?.replace("*", "");
    });
  }

  /** *Today* of somebody who has held no talk yet. */
  get today(): Locator {
    return this.page.getByRole("heading", { level: 1, name: /would like to say hello/ });
  }

  /** The landing page of somebody who has learned nothing here. */
  async expectEmptyStart(): Promise<void> {
    await expect(this.page.getByRole("heading", { name: landingTitle })).toBeVisible();
    await expect(this.page.locator("html")).toHaveAttribute("data-hydrated", "true");
  }

  /** Another tab of the same browser. */
  secondTab(): Promise<Page> {
    return this.#context.newPage();
  }
}

const apiPaths = "**/api/v1/**";
const progressPath = "/api/v1/learner/progress";
export const isExchange = (response: Response) => response.url().endsWith(progressPath);

function findFilmScript(): string {
  if (process.env["TWO_DEVICES_APP"] !== undefined) return "**/start-film.ts*";
  const folder = join(import.meta.dirname, "../../apps/web/.output/public/assets");
  const file = readdirSync(folder)
    .filter((name) => name.endsWith(".js"))
    .find((name) => readFileSync(join(folder, name), "utf8").includes("street-track-"));
  if (file === undefined) throw new Error("the build holds no film of the landing page");
  return `**/assets/${file}`;
}

/** Runs in the page: the email of whoever is signed in in the current area. */
function readEmail(): string {
  const area = localStorage.getItem("streetthai.area.v1") ?? "";
  return JSON.parse(localStorage.getItem(`${area}streetthai.session.v1`) ?? "{}").email ?? "";
}

interface StoredRow {
  readonly id: string;
  readonly _deleted: string;
}

/** Runs in the page: the phrases of the current area that a note or the database holds. */
async function readHeld(): Promise<readonly string[]> {
  const area = localStorage.getItem("streetthai.area.v1") ?? "";
  const note = `${area}streetthai.saved-note.v1:`;
  const noted = Object.keys(localStorage)
    .filter((key) => key.startsWith(note))
    .map((key) => key.slice(note.length));
  const bank = `rxdb-dexie-streetthai${area.replace(/^(.+):$/, "-$1")}--0--memory_bank`;
  const all = await indexedDB.databases();
  if (!all.some(({ name }) => name === bank)) return noted;
  const rows = await new Promise<readonly StoredRow[]>((resolve, reject) => {
    const opening = indexedDB.open(bank);
    opening.addEventListener("error", () => reject(opening.error));
    opening.addEventListener("success", () => {
      const database = opening.result;
      const reading = database.transaction("docs").objectStore("docs").getAll();
      reading.addEventListener("error", () => reject(reading.error));
      reading.addEventListener("success", () => {
        database.close();
        resolve(reading.result);
      });
    });
  });
  return [...noted, ...rows.flatMap(({ id, _deleted }) => (_deleted === "1" ? [] : id))];
}

/** Runs in the page. */
function readOpened(): readonly string[] {
  const area = localStorage.getItem("streetthai.area.v1") ?? "";
  return JSON.parse(localStorage.getItem(`${area}streetthai.places.v2`) ?? "{}").opened ?? [];
}

/** Runs in the page: whether the area has exchanged and nothing waits or is on its way. */
async function readRest(): Promise<string> {
  const area = localStorage.getItem("streetthai.area.v1") ?? "";
  if (localStorage.getItem(`${area}streetthai.session.v1`) === null) return "at rest";
  const { held = [], pending = [] } = await navigator.locks.query();
  const names = [...held, ...pending].map(({ name }) => name);
  if (names.some((name) => name?.startsWith("streetthai.exchange:"))) return "exchanging";
  const record = JSON.parse(localStorage.getItem(`${area}streetthai.progress-record.v1`) ?? "{}");
  if (record.version === undefined || record.version === null) return "never exchanged";
  return record.waiting.length === 0 ? "at rest" : "something waits";
}
