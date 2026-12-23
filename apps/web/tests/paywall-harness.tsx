import type { PhraseCard } from "@streetthai/content";
import { designTokensCss } from "@streetthai/ui";
import { createRoot } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, expect } from "vitest";
import { page } from "vitest/browser";
import type { LearnerSession } from "../src/billing/session-store.ts";
import type { DbConnection } from "../src/db/use-street-thai-db.ts";
import { EU_ART_16M_CONSENT_LABEL } from "../src/features/paywall/offer.ts";
import { PaywallScreen } from "../src/features/paywall/paywall-screen.tsx";
import globalCss from "../src/styles.css?inline";
import {
  FakeBillingServer,
  FakeClock,
  FakePaddle,
  clearTestDatabases,
  openTestConnection,
} from "./billing-harness.ts";
import { contentShown } from "./content-shown.ts";

export const buyWords = "Get the Pass - $19.99";
export const consent = page.getByRole("checkbox", { name: EU_ART_16M_CONSENT_LABEL });
export const alert = page.getByRole("alert");

const counts = { passPhrases: 34, passReplies: 68, freePhrases: 15, dishes: 6 };
const unmounts: (() => Promise<void>)[] = [];
let dbName = "";

/** Loads the styles and gives each test an empty database. Call it once per file, with its own name. */
export function usePaywallPage(name: string): void {
  dbName = name;

  beforeAll(async () => {
    const style = document.createElement("style");
    style.textContent = `${designTokensCss}${globalCss}`;
    document.head.append(style);
    await Promise.all(
      [400, 500].map((weight) => document.fonts.load(`${weight} 16px "Schibsted Grotesk"`)),
    );
  });

  beforeEach(async () => {
    await page.viewport(360, 780);
    await clearTestDatabases(name);
  });

  afterEach(async () => {
    for (const unmount of unmounts.splice(0)) await unmount();
    document.documentElement.style.removeProperty("zoom");
    document.documentElement.classList.remove("dark");
    await page.viewport(414, 896);
    await clearTestDatabases(name);
  });
}

/** Who opens the Paywall, from where, and what the server answers. */
export interface PaywallSetup {
  phrase?: PhraseCard | undefined;
  signedInAs?: LearnerSession | null;
  connection?: DbConnection;
  serve?: (server: FakeBillingServer) => void;
}

export interface MountedPaywall {
  server: FakeBillingServer;
  paddle: FakePaddle;
  clock: FakeClock;
  /** Where the screen asked to go, in order. */
  calls: string[];
  /** Leaves the Paywall without its Close button, as the browser's Back does. */
  leave: () => void;
}

export async function mountPaywall({
  phrase,
  signedInAs = null,
  connection = openTestConnection(dbName),
  serve,
}: PaywallSetup = {}): Promise<MountedPaywall> {
  const server = new FakeBillingServer(signedInAs);
  serve?.(server);
  const paddle = new FakePaddle();
  const clock = new FakeClock();
  const calls: string[] = [];
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  root.render(
    <PaywallScreen
      connection={connection}
      billingApi={server.api}
      paddle={paddle}
      clock={clock}
      counts={counts}
      phrase={phrase}
      onClose={() => calls.push("close")}
      onOpenPhrase={() => calls.push("phrase")}
      onGoToSettings={() => calls.push("settings")}
    />,
  );
  const leave = () => {
    root.unmount();
    container.remove();
  };
  unmounts.push(async () => {
    leave();
    const { db } = await connection.open();
    await db.close();
  });
  await contentShown(container);
  await expect.poll(() => document.querySelector("main h1")).not.toBeNull();
  return { server, paddle, clock, calls, leave };
}
