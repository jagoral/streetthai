import { politeWords, type Voice } from "@streetthai/content";
import type { StreetThaiDb } from "@streetthai/db";
import { Component, type ReactNode } from "react";
import { afterEach, beforeEach } from "vitest";
import { page } from "vitest/browser";
import type { LearnerSession } from "../src/billing/session-store.ts";
import type { DbConnection } from "../src/db/use-street-thai-db.ts";
import { AccountScreen } from "../src/features/settings/account-screen.tsx";
import type { SettingsProgress } from "../src/features/settings/left-progress.ts";
import type { UnclaimedOffer } from "../src/features/settings/unclaimed-row.tsx";
import { HelpScreen } from "../src/features/settings/help-screen.tsx";
import { PassScreen } from "../src/features/settings/pass-screen.tsx";
import { SettingsHome } from "../src/features/settings/settings-home.tsx";
import { createFocusReturn } from "../src/lib/focus-return.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import { mountPaths, phraseCard, useRidePage } from "./ball-ride-harness.tsx";
import {
  FakeBillingServer,
  FakeClock,
  FakePaddle,
  clearTestDatabases,
  learner,
  openTestConnection,
} from "./billing-harness.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { clickSoundsSetting } from "./fake-click-sounds.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";

export const sample = phraseCard("not-spicy");

/** Loads the styles and gives each test an empty database. Call it once per file, with its own name. */
export function useSettingsPage(name: string): void {
  dbName = name;

  beforeEach(() => clearTestDatabases(name));

  afterEach(async () => {
    for (const connection of connections.splice(0)) {
      const { db } = await connection.open();
      await db.close();
    }
    await clearTestDatabases(name);
  });

  useRidePage();
}

export interface SettingsSetup {
  path?: string;
  signedInAs?: LearnerSession | undefined;
  passUntil?: Date | undefined;
  passEndedAt?: Date | undefined;
  /** What the server answers, for a Pass that is not simply paid. */
  serve?: ((server: FakeBillingServer) => void) | undefined;
  leftProgress?: SettingsProgress | undefined;
  unclaimed?: UnclaimedOffer | undefined;
}

export interface MountedSettings {
  connection: DbConnection;
  db: StreetThaiDb;
  server: FakeBillingServer;
  audio: FakeAudioPlayer;
  paddle: FakePaddle;
}

export async function mountSettings({
  path = "/settings",
  signedInAs = learner,
  passUntil,
  passEndedAt,
  serve,
  leftProgress,
  unclaimed,
}: SettingsSetup = {}): Promise<MountedSettings> {
  const connection = openTestConnection(dbName);
  connections.push(connection);
  const { db } = await connection.open();
  const signedIn = [passUntil, passEndedAt, serve].some((given) => given !== undefined);
  const { server, audio, paddle } = mountRoutesFor(
    connection,
    signedIn ? signedInAs : null,
    path,
    (billing) => {
      if (passUntil !== undefined) billing.passUntil(passUntil);
      if (passEndedAt !== undefined) billing.free(passEndedAt);
      serve?.(billing);
    },
    leftProgress,
    unclaimed,
  );
  return { connection, db, server, audio, paddle };
}

export interface MountedRoutesFor {
  server: FakeBillingServer;
  audio: FakeAudioPlayer;
  paddle: FakePaddle;
}

export function mountRoutesFor(
  connection: DbConnection,
  signedInAs: LearnerSession | null,
  path: string,
  serve?: (server: FakeBillingServer) => void,
  leftProgress?: SettingsProgress,
  unclaimed?: UnclaimedOffer,
): MountedRoutesFor {
  const server = new FakeBillingServer(signedInAs);
  serve?.(server);
  const audio = new FakeAudioPlayer();
  const clock = new FakeClock();
  const paddle = new FakePaddle();
  const focusReturn = createFocusReturn();
  const memory = createStageMemory();
  mountPaths({
    initialPath: path,
    routes: [
      {
        path: "/settings",
        component: () => (
          <TestErrorBoundary>
            <SettingsHome
              memory={memory}
              clickSoundsSetting={clickSoundsSetting()}
              connection={connection}
              billingApi={server.api}
              clock={clock}
              audio={audio}
              focusReturn={focusReturn}
              sample={sample}
              motion={new FakeRideMotion()}
              leftProgress={leftProgress}
              unclaimed={unclaimed}
            />
          </TestErrorBoundary>
        ),
      },
      {
        path: "/settings/account",
        component: () => (
          <AccountScreen connection={connection} billingApi={server.api} clock={clock} />
        ),
      },
      {
        path: "/settings/pass",
        component: () => (
          <PassScreen
            connection={connection}
            billingApi={server.api}
            paddle={paddle}
            clock={clock}
          />
        ),
      },
      { path: "/settings/help", component: HelpScreen },
      { path: "/plans", component: () => <p>the Paywall</p> },
    ],
  });
  return { server, audio, paddle };
}

/** A row or button by its whole name. */
export function row(name: string | RegExp) {
  const exact = typeof name === "string";
  return page
    .getByRole("main")
    .getByRole("link", { name, exact })
    .or(page.getByRole("main").getByRole("button", { name, exact }));
}

export function choice(voice: Voice) {
  return page.getByRole("radio", { name: politeWords[voice].thai });
}

class TestErrorBoundary extends Component<TestErrorBoundaryProps, TestErrorBoundaryState> {
  override state: TestErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): TestErrorBoundaryState {
    return { error };
  }

  override render() {
    return this.state.error === null ? (
      this.props.children
    ) : (
      <p role="alert">{this.state.error.message}</p>
    );
  }
}

interface TestErrorBoundaryProps {
  children: ReactNode;
}

interface TestErrorBoundaryState {
  error: Error | null;
}

const connections: DbConnection[] = [];
let dbName = "";
