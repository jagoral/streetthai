import { politeWords } from "@streetthai/content";
import { afterEach, beforeEach, expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { watchPresses } from "../src/audio/presses.ts";
import { BillingApiError } from "../src/billing/api-client.ts";
import type { LearnerSession } from "../src/billing/session-store.ts";
import { createDbConnection, type DbConnection } from "../src/db/use-street-thai-db.ts";
import { RailAccount } from "../src/features/account/rail-account.tsx";
import { AccountStage } from "../src/features/settings/account-stage.tsx";
import { HelpStage } from "../src/features/settings/help-stage.tsx";
import { PassStage } from "../src/features/settings/pass-stage.tsx";
import { SettingsHome } from "../src/features/settings/settings-home.tsx";
import { PoliteStage } from "../src/features/settings/polite-stage.tsx";
import { supportEmail } from "../src/legal/refund.ts";
import { createFocusReturn } from "../src/lib/focus-return.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { mountPaths, phraseCard, useRidePage } from "./ball-ride-harness.tsx";
import {
  FakeBillingServer,
  FakeClock,
  clearTestDatabases,
  daysAfter,
  learner,
  openFirst,
  openTestConnection,
  signInCode,
} from "./billing-harness.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeClickSounds, clickSoundsSetting } from "./fake-click-sounds.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { renderOnServer } from "./router-harness.tsx";
import { expectNoHorizontalOverflow, expectReadable, settle } from "./screen-checks.ts";

const dbName = "streetthai-settings-desktop-test";
const takeaway = phraseCard("takeaway");
const connections: DbConnection[] = [];

useRidePage([1280, 800]);

beforeEach(async () => {
  await clearTestDatabases(dbName);
});

afterEach(async () => {
  for (const connection of connections.splice(0)) {
    const { db } = await connection.open();
    await db.close();
  }
  await clearTestDatabases(dbName);
});

test("Settings opens on the account, and signed out that is where the email goes", async () => {
  const { server } = await mount("/settings");
  await expect
    .element(row("Sign in, An account keeps your Thailand Pass and your progress, open"))
    .toBeVisible();
  await expect.element(title("Sign in")).toBeVisible();
  await expect
    .element(
      page.getByText(
        "An account keeps your Thailand Pass, your saved phrases and your progress. You find them on every phone and computer where you sign in. If nobody has signed in on this device before, what was learned here is added to your account, also if somebody else learned it. Otherwise, the app asks you first.",
      ),
    )
    .toBeVisible();

  await page.getByLabelText("Email").fill("alex.example.com");
  await page.getByRole("button", { name: "Send 6-digit code" }).click();
  await expect
    .element(page.getByRole("alert"))
    .toHaveTextContent("Enter a valid email address, like name@example.com.");
  await expect.element(page.getByLabelText("Email")).toHaveFocus();

  await page.getByLabelText("Email").fill("alex@example.com");
  await userEvent.keyboard("{Enter}");
  const dialog = page.getByRole("dialog", { name: "Check your inbox" });
  await expect.element(dialog.getByText("alex@example.com")).toBeVisible();
  await expect.element(dialog.getByLabelText("6-digit code")).toHaveFocus();
  await userEvent.keyboard(signInCode);

  await expect.element(title("alex@example.com")).toBeVisible();
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.element(row("alex@example.com, Signed in with email, open")).toBeVisible();
  expect(server.api.session.read()?.email).toBe("alex@example.com");
});

test("Change goes back to the email on the stage, which is still filled in", async () => {
  await mount("/settings");
  await page.getByLabelText("Email").fill("alex@example.com");
  await userEvent.keyboard("{Enter}");
  await page.getByRole("button", { name: "Change" }).click();
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(page.getByLabelText("Email")).toHaveValue("alex@example.com");
  await expect.element(page.getByLabelText("Email")).toHaveFocus();
});

test.each([
  { from: "a desktop", start: 1280, next: 390 },
  { from: "a phone", start: 390, next: 1280 },
])("a code asked for on $from is still asked for past 1024px", async ({ start, next }) => {
  await page.viewport(start, 800);
  const { server } = await mount("/settings");
  if (start < 1024) await page.getByRole("button", { name: /^Sign in An account/ }).click();
  await page.getByLabelText("Email").fill("alex@example.com");
  await userEvent.keyboard("{Enter}");
  const dialog = page.getByRole("dialog", { name: "Check your inbox" });
  await expect.element(dialog).toBeVisible();

  for (const width of [next, start]) {
    await page.viewport(width, 800);
    await expect
      .poll(() => document.body.textContent)
      .toContain(`Same as this ${width < 1024 ? "phone" : "device"}`);
    await expect.element(dialog.getByText("alex@example.com")).toBeVisible();
  }
  await dialog.getByLabelText("6-digit code").fill(signInCode);
  await expect.element(dialog).not.toBeInTheDocument();
  expect(server.api.session.read()?.email).toBe("alex@example.com");
});

test("an email typed on a desktop is still there in the phone's sheet", async () => {
  await mount("/settings");
  await page.getByLabelText("Email").fill("alex@example.com");
  await page.viewport(390, 800);
  await page.getByRole("button", { name: /^Sign in An account/ }).click();
  await expect.element(page.getByLabelText("Email")).toHaveValue("alex@example.com");
});

test.each(["Change", "Back to email"])(
  "%s in the dialog puts the focus in the email",
  async (name) => {
    await mount("/rail");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.getByLabelText("Email").fill("alex@example.com");
    await userEvent.keyboard("{Enter}");
    await page.getByRole("button", { name }).click();
    await expect.element(page.getByLabelText("Email")).toHaveValue("alex@example.com");
    await expect.element(page.getByLabelText("Email")).toHaveFocus();
  },
);

test("after signing in from the rail the focus is on Account", async () => {
  await mount("/rail");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByLabelText("Email").fill("alex@example.com");
  await userEvent.keyboard("{Enter}");
  await page.getByLabelText("6-digit code").fill(signInCode);
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(page.getByRole("link", { name: "Account" })).toHaveFocus();
});

test("signed out, the account's own address goes to Settings, where the email goes", async () => {
  const { router } = await mount("/settings/account");
  await expect.element(title("Sign in")).toBeVisible();
  await expect.poll(() => router.state.location.pathname).toBe("/settings");
  await expect
    .element(row("Sign in, An account keeps your Thailand Pass and your progress, open"))
    .toHaveAttribute("href", "/settings");
});

test("Help can be read before the app runs", async () => {
  const list = {
    connection: testConnection(),
    billingApi: new FakeBillingServer(null).api,
    clock: new FakeClock(),
    memory: createStageMemory(),
    clickSoundsSetting: clickSoundsSetting(),
  };
  const html = await renderOnServer({ path: "/help", component: () => <HelpStage {...list} /> });
  expect(html).toContain(supportEmail);
  expect(html).toContain("SIL Open Font License 1.1");
});

test("signing out stays on the page, which then asks for the email", async () => {
  const { server } = await mount("/settings", learner);
  await expect.element(title(learner.email)).toBeVisible();
  await expect
    .element(
      page.getByText(
        "Your pass, your saved phrases and your progress are in your account. You find them on every phone and computer where you sign in.",
      ),
    )
    .toBeVisible();
  await expect
    .element(page.getByRole("link", { name: /^Withdraw from contract/ }))
    .toHaveAttribute("href", "/refund?from=app");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect.element(title("Sign in")).toBeVisible();
  await expect.element(title("Sign in")).toHaveFocus();
  expect(server.api.session.read()).toBeNull();
});

test("after a wrong code the digits stay, selected, so typing starts the code again", async () => {
  const { server } = await mount("/rail");
  server.api.verifyEmailOtp = async () => {
    throw new BillingApiError("unauthorized", 401, "expired");
  };
  await page.getByRole("button", { name: "Sign in" }).click();
  const field = page.getByRole("dialog", { name: "Sign in" }).getByLabelText("Email");
  await expect.element(field).toHaveFocus();
  await userEvent.keyboard("alex@example.com{Enter}");
  const code = page.getByLabelText("6-digit code");
  await expect.element(code).toHaveFocus();
  await userEvent.keyboard("715348");
  await expect
    .element(page.getByRole("alert"))
    .toHaveTextContent("That code isn't right or expired. Check the newest email.");
  await expect.element(code).toHaveValue("715348");
  await expect.element(code).toHaveFocus();
  await userEvent.keyboard("12");
  await expect.element(code).toHaveValue("12");
  expect(shownDigits()).toEqual(["1", "2", "", "", "", ""]);
});

test("when the browser blocks storage, the rail says so in the dialog and the app stays", async () => {
  const blocked = createDbConnection({
    loadStorage: () => Promise.reject(new Error("blocked")),
    name: `${dbName}-blocked`,
  });
  await mount("/rail", null, blocked);
  await page.getByRole("button", { name: "Sign in" }).click();
  const dialog = page.getByRole("dialog", { name: "Something went wrong" });
  await expect
    .element(dialog.getByRole("alert"))
    .toHaveTextContent("Please reload StreetThai to try again.");
  await dialog.getByRole("button", { name: "Close sign in" }).click();
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.element(page.getByText("the app")).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Sign in" })).toHaveFocus();
});

test("when the window for signing in cannot load, Sign in opens Settings, which signs in as well", async () => {
  const { router } = await mount("/rail-without-its-window");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect.element(title("Sign in")).toBeVisible();
  await expect.element(page.getByLabelText("Email")).toBeVisible();
  expect(router.state.location.pathname).toBe("/settings");
});

test("Help stays readable when the browser blocks storage", async () => {
  const blocked = createDbConnection({
    loadStorage: () => Promise.reject(new Error("blocked")),
    name: `${dbName}-blocked`,
  });
  await mount("/settings/help", null, blocked);
  await expect
    .element(page.getByRole("link", { name: /^Contact us/ }))
    .toHaveAttribute("href", `mailto:${supportEmail}`);
  await expect.element(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
});

test("Help names the legal pages in the order of the phone", async () => {
  await mount("/settings/help");
  const legal = page.getByRole("link", { name: /^(Terms|Privacy|Refunds)$/ });
  await expect.element(legal.first()).toBeVisible();
  expect(legal.elements().map(({ textContent }) => textContent)).toEqual([
    "Terms",
    "Privacy",
    "Refunds",
  ]);
});

test("Down and Up go from page to page and replace the address", async () => {
  const { router } = await mount("/settings/polite");
  await expect.element(title("Polite word")).toBeVisible();
  await expect.element(row("Polite word, Not set, open")).toBeVisible();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(title("Help and legal")).toBeVisible();
  expect(router.state.location.pathname).toBe("/settings/help");
  await expect.element(row("Help and legal, open")).toBeVisible();
  await userEvent.keyboard("{ArrowUp}");
  await expect.element(title("Polite word")).toBeVisible();
  expect(router.history.length).toBe(1);
});

test("Click sounds is a switch under the pages, on at first, and it works with the mouse and the keyboard", async () => {
  const { setting, router } = await mount("/settings/help");
  const sounds = page.getByRole("switch", { name: "Click sounds", exact: true });
  await expect.element(sounds).toBeChecked();
  await sounds.click();
  await expect.element(sounds).not.toBeChecked();
  expect(setting.isOn()).toBe(false);
  await expect.element(sounds).not.toHaveFocus();

  const element = sounds.element();
  if (element instanceof HTMLElement) element.focus();
  await userEvent.keyboard(" ");
  await expect.element(sounds).toBeChecked();
  expect(setting.isOn()).toBe(true);
  expect(router.state.location.pathname).toBe("/settings/help");
});

test("a polite word thumps under the mouse and an arrow, and Space then plays the chosen one", async () => {
  const { setting, audio } = await mount("/settings/polite");
  const sounds = new FakeClickSounds();
  onTestFinished(watchPresses(window, { sounds, setting }));
  await expect.element(row("Polite word, Not set, open")).toBeVisible();
  await choice("female").click();
  await expect.element(row("Polite word, kâ, open")).toBeVisible();
  expect(sounds.heard.splice(0)).toEqual(["option"]);
  await userEvent.keyboard("{ArrowUp}");
  await expect.element(row("Polite word, kráp, open")).toBeVisible();
  expect(sounds.heard.splice(0)).toEqual(["option"]);
  const { length } = audio.started;
  audio.finish();
  await expect
    .element(page.getByRole("button", { name: /^Play/ }))
    .toHaveAttribute("aria-pressed", "false");
  await userEvent.keyboard(" ");
  expect(sounds.heard).toEqual(["key"]);
  await expect.poll(() => audio.started.length).toBe(length + 1);
});

test("the first choice can be the word that the app says already, and it plays", async () => {
  const { audio, connection } = await mount("/settings/polite");
  await expect.element(row("Polite word, Not set, open")).toBeVisible();
  await choice("male").click();
  await expect.element(row("Polite word, kráp, open")).toBeVisible();
  await expect.element(choice("male")).toBeChecked();
  expect(audio.started).toEqual([takeaway.lines.male.clip?.url]);
  const { db } = await connection.open();
  await expect.poll(() => db.politeParticle()).toBe("krap");
});

test("a click on a polite word plays it and saves it for the whole app", async () => {
  const { audio, connection } = await mount("/settings/polite");
  await expect.element(row("Polite word, Not set, open")).toBeVisible();
  await expect.element(choice("male")).not.toBeChecked();
  await expect.element(choice("female")).not.toBeChecked();
  await userEvent.keyboard(" ");
  expect(audio.started).toEqual([takeaway.lines.male.clip?.url]);
  await userEvent.keyboard(" ");
  await expect
    .element(page.getByRole("button", { name: `Play: ${takeaway.meaning}` }))
    .toHaveAttribute("aria-pressed", "false");

  await choice("female").click();
  await expect.element(choice("female")).toBeChecked();
  expect(audio.started.at(-1)).toBe(takeaway.lines.female.clip?.url);
  await expect.element(row("Polite word, kâ, open")).toBeVisible();
  const { db } = await connection.open();
  await expect.poll(() => db.politeParticle()).toBe("ka");

  await choice("female").click();
  await expect
    .element(page.getByRole("button", { name: `Play: ${takeaway.meaning}` }))
    .toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toHaveLength(2);
});

test("the Pass shows its days as a number and as marks of ten, and Extend", async () => {
  const connection = await withPass(62);
  await mount("/settings/pass", learner, connection);
  await expect.element(title("Thailand Pass")).toBeVisible();
  await expect.element(page.getByText("62", { exact: true })).toBeVisible();
  expect(document.querySelectorAll('[data-slot="day-line"] [data-mark="left"]')).toHaveLength(7);
  await expect
    .element(page.getByRole("link", { name: "Extend by 90 days" }))
    .toHaveAttribute("href", "/plans");
});

test("the Pass page is not there without a Pass", async () => {
  await mount("/settings/pass");
  await expect.element(title("Sign in")).toBeVisible();
});

test.each([
  [1024, 768],
  [1280, 660],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
])("at %ix%i nothing is cut and every word reads, light and dark", async (width, height) => {
  await page.viewport(width, height);
  const long = "alexandra.konstantinopoulou-wojciechowska@longstay.example.com";
  const connection = await withPass(62);
  for (const [path, name] of [
    ["/settings", long],
    ["/settings/pass", "Thailand Pass"],
    ["/settings/polite", "Polite word"],
    ["/settings/help", "Help and legal"],
  ] as const) {
    const { unmount } = await mount(path, { ...learner, email: long }, connection);
    await expect.element(title(name)).toBeVisible();
    await expect.element(row(/^Thailand Pass, 62 days left/)).toBeVisible();
    const stage = document.querySelector("[data-ride-scroller]");
    if (stage === null) throw new Error("no stage");
    expect(stage.scrollHeight, `${name} fits`).toBeLessThanOrEqual(stage.clientHeight);
    expect(stage.scrollWidth).toBeLessThanOrEqual(stage.clientWidth);
    for (const theme of ["light", "dark"]) {
      document.documentElement.classList.toggle("dark", theme === "dark");
      await settle(stage);
      expectReadable(stage, '[data-slot="tone-syllables"] *');
    }
    document.documentElement.classList.remove("dark");
    unmount();
  }
});

test("the dialog holds a long address", async () => {
  await mount("/rail");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page
    .getByLabelText("Email")
    .fill("alexandra.konstantinopoulou-wojciechowska@longstay.example.com");
  await userEvent.keyboard("{Enter}");
  const dialog = page.getByRole("dialog", { name: "Check your inbox" });
  await expect.element(dialog).toBeVisible();
  await settle(dialog.element());
  expectNoHorizontalOverflow(dialog.element());
  expectReadable(dialog.element());
});

async function mount(
  path: string,
  signedInAs: LearnerSession | null = null,
  connection = testConnection(),
) {
  await openFirst(connection);
  const server = new FakeBillingServer(signedInAs);
  if (signedInAs !== null) server.passUntil(daysAfter(62));
  const audio = new FakeAudioPlayer();
  const clock = new FakeClock();
  const setting = clickSoundsSetting();
  const list = {
    connection,
    billingApi: server.api,
    clock,
    memory: createStageMemory(),
    clickSoundsSetting: setting,
  };
  const focusReturn = createFocusReturn();
  const { router, unmount } = mountPaths({
    initialPath: path,
    routes: [
      {
        path: "/settings",
        component: () => (
          <SettingsHome audio={audio} sample={takeaway} focusReturn={focusReturn} {...list} />
        ),
      },
      { path: "/settings/account", component: () => <AccountStage {...list} /> },
      {
        path: "/settings/pass",
        component: () => <PassStage focusReturn={focusReturn} {...list} />,
      },
      {
        path: "/settings/polite",
        component: () => (
          <PoliteStage audio={audio} sample={takeaway} motion={new FakeRideMotion()} {...list} />
        ),
      },
      { path: "/settings/help", component: () => <HelpStage {...list} /> },
      {
        path: "/rail-without-its-window",
        component: () => (
          <RailAccount
            connection={connection}
            billingApi={server.api}
            clock={clock}
            loadSignIn={() => Promise.reject(new Error("gone"))}
          />
        ),
      },
      {
        path: "/rail",
        component: () => (
          <>
            <p>the app</p>
            <RailAccount connection={connection} billingApi={server.api} clock={clock} />
          </>
        ),
      },
    ],
  });
  return { server, audio, connection, router, setting, unmount };
}

function testConnection(): DbConnection {
  const connection = openTestConnection(dbName);
  connections.push(connection);
  return connection;
}

async function withPass(days: number): Promise<DbConnection> {
  const connection = testConnection();
  const { db } = await connection.open();
  const now = new FakeClock().now();
  await db.reconcileEntitlement(
    {
      status: "thailand_pass",
      expiresAt: daysAfter(days),
      passEndedAt: null,
      checkedAt: now,
    },
    now,
  );
  return connection;
}

function row(name: string | RegExp) {
  return typeof name === "string"
    ? page.getByRole("link", { name, exact: true })
    : page.getByRole("link", { name });
}

function title(name: string) {
  return page.getByRole("heading", { level: 2, name, exact: true });
}

function choice(voice: "male" | "female") {
  return page.getByRole("radio", { name: politeWords[voice].thai });
}

function shownDigits(): string[] {
  return [...document.querySelectorAll('[data-slot="code-place"]')].map(
    ({ textContent }) => textContent,
  );
}
