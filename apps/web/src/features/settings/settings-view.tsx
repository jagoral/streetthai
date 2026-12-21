import type { PoliteParticle, StreetThaiDb } from "@streetthai/db";
import type { OfflineEntitlementEvaluation } from "@streetthai/entitlements/client";
import {
  Suspense,
  useCallback,
  useEffect,
  useOptimistic,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import type { BillingApiClient } from "../../billing/api-client.ts";
import { createSystemClock, type Clock } from "../../billing/clock.ts";
import { refreshEntitlementFromServer } from "../../billing/entitlement-sync.ts";
import {
  formatCalendarDate,
  remainingCalendarDays,
  useLearnerSession,
  useOfflineEntitlement,
} from "../../billing/use-entitlement.ts";
import { AppShell, BodyText } from "../../components/app-shell.tsx";
import { Chevron } from "../../components/chevron.tsx";
import { useStreetThaiDb, type DbConnection } from "../../db/use-street-thai-db.ts";
import { paddleBuyerPortalUrl, paywallRefundLine, supportEmail } from "../../legal/refund.ts";
import { SignInSheet } from "../account/sign-in-sheet.tsx";

/**
 * In-app routes navigable from `SettingsView`.
 */
export const settingsRoutePaths = ["/plans", "/refund", "/terms", "/privacy"] as const;

export type SettingsRoutePath = (typeof settingsRoutePaths)[number];

export interface SettingsViewProps {
  readonly connection: DbConnection;
  readonly billingApi?: BillingApiClient;
  readonly clock?: Clock;
  readonly onNavigate?: (to: SettingsRoutePath) => void;
}

/**
 * Learner settings screen (`TOM-55`): shows account sign-in state, current Entitlement state
 * (Free, Thailand Pass days left + Extend, Subscription, or Offline Allowance), polite particle
 * preference, and refund/withdrawal links (`paddle.net` + support email from `legal/refund.ts`).
 */
export function SettingsView(props: SettingsViewProps) {
  return (
    <AppShell title="Settings">
      <Suspense fallback={<BodyText role="status">Loading your settings...</BodyText>}>
        <SettingsContent {...props} />
      </Suspense>
    </AppShell>
  );
}

const fallbackClock: Clock = createSystemClock();

function SettingsContent({ connection, billingApi, clock, onNavigate }: SettingsViewProps) {
  const { db, politeParticles } = useStreetThaiDb(connection);
  const activeClock = clock ?? fallbackClock;
  const entitlement = useOfflineEntitlement(db, activeClock);
  const [signInOpen, setSignInOpen] = useState(false);

  useEffect(() => {
    if (billingApi === undefined) {
      return;
    }
    void refreshEntitlementFromServer(billingApi, db, activeClock);
  }, [billingApi, db, activeClock]);

  function navigateTo(to: SettingsRoutePath) {
    return (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (onNavigate !== undefined) {
        event.preventDefault();
        onNavigate(to);
      }
    };
  }

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-6 wrap-anywhere">
      {billingApi !== undefined && (
        <AccountSection
          billingApi={billingApi}
          db={db}
          clock={activeClock}
          onOpenSignIn={() => setSignInOpen(true)}
        />
      )}

      <PlanSection
        entitlement={entitlement}
        now={activeClock.now()}
        onPlansClick={navigateTo("/plans")}
      />

      <section aria-labelledby="settings-learning-heading" className="flex flex-col gap-2">
        <h2
          id="settings-learning-heading"
          className="px-2 text-ui-sm font-medium text-muted-foreground"
        >
          Learning
        </h2>
        <PoliteParticlePicker db={db} politeParticles={politeParticles} />
      </section>

      <section aria-labelledby="settings-billing-heading" className="flex flex-col gap-2">
        <h2
          id="settings-billing-heading"
          className="px-2 text-ui-sm font-medium text-muted-foreground"
        >
          Billing &amp; legal
        </h2>
        <div className="flex flex-col rounded-2xl bg-card text-card-foreground">
          <a
            href={paddleBuyerPortalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-14 items-center gap-3 px-4 py-3"
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-ui-md font-medium">Receipts &amp; refunds</span>
              <span className="text-ui-sm text-muted-foreground">Opens paddle.net</span>
            </span>
            <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
          </a>

          <div aria-hidden="true" className="ml-4 h-px bg-border" />

          <a href={`mailto:${supportEmail}`} className="flex min-h-14 items-center gap-3 px-4 py-3">
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-ui-md font-medium">Refund &amp; withdrawal support</span>
              <span className="text-ui-sm break-all text-muted-foreground">{supportEmail}</span>
            </span>
            <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
          </a>

          <div aria-hidden="true" className="ml-4 h-px bg-border" />

          <a
            href="/refund"
            onClick={navigateTo("/refund")}
            className="flex min-h-14 items-center gap-3 px-4 py-3"
          >
            <span className="min-w-0 flex-1 text-ui-md font-medium">Refund Policy</span>
            <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
          </a>

          <div aria-hidden="true" className="ml-4 h-px bg-border" />

          <a
            href="/terms"
            onClick={navigateTo("/terms")}
            className="flex min-h-14 items-center gap-3 px-4 py-3"
          >
            <span className="min-w-0 flex-1 text-ui-md font-medium">Terms</span>
            <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
          </a>

          <div aria-hidden="true" className="ml-4 h-px bg-border" />

          <a
            href="/privacy"
            onClick={navigateTo("/privacy")}
            className="flex min-h-14 items-center gap-3 px-4 py-3"
          >
            <span className="min-w-0 flex-1 text-ui-md font-medium">Privacy</span>
            <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
          </a>
        </div>
        <p className="px-2 text-ui-xs text-muted-foreground">{paywallRefundLine}</p>
      </section>

      {billingApi !== undefined && (
        <SignInSheet
          open={signInOpen}
          onOpenChange={setSignInOpen}
          reason="settings"
          billingApi={billingApi}
          db={db}
          clock={activeClock}
          onSignedIn={() => {}}
        />
      )}
    </div>
  );
}

interface AccountSectionProps {
  readonly billingApi: BillingApiClient;
  readonly db: StreetThaiDb;
  readonly clock: Clock;
  readonly onOpenSignIn: () => void;
}

function AccountSection({ billingApi, db, clock, onOpenSignIn }: AccountSectionProps) {
  const session = useLearnerSession(billingApi.session);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await runBestEffort(() => billingApi.signOut());
      await runBestEffort(() => billingApi.session.write(null));
      await runBestEffort(() => db.clearEntitlement(clock.now()));
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <section aria-labelledby="settings-account-heading" className="flex flex-col gap-2">
      <h2
        id="settings-account-heading"
        className="px-2 text-ui-sm font-medium text-muted-foreground"
      >
        Account
      </h2>
      {session === null ? (
        <button
          type="button"
          onClick={onOpenSignIn}
          className="flex min-h-16 w-full items-center gap-3 rounded-2xl bg-card px-4 py-3 text-left text-card-foreground"
        >
          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-5.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.9}
              strokeLinecap="round"
            >
              <circle cx="12" cy="8.5" r="3.5" />
              <path d="M5 20c1-3.6 3.8-5.5 7-5.5s6 1.9 7 5.5" />
            </svg>
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-ui-md font-medium">Sign in</span>
            <span className="text-ui-sm text-muted-foreground">
              Your progress is only on this phone
            </span>
          </span>
          <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
        </button>
      ) : (
        <div className="flex flex-col rounded-2xl bg-card text-card-foreground">
          <div className="flex min-h-16 items-center gap-3 px-4 py-3">
            <span
              aria-hidden="true"
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-ui-md font-medium text-foreground uppercase"
            >
              {session.email.slice(0, 1)}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-ui-md font-medium break-all">{session.email}</span>
              <span className="text-ui-sm text-muted-foreground">Signed in with email</span>
            </span>
          </div>
          <div aria-hidden="true" className="ml-4 h-px bg-border" />
          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            className="flex min-h-12 w-full items-center px-4 py-2 text-left text-ui-md font-medium text-foreground disabled:opacity-40"
          >
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      )}
    </section>
  );
}

interface PlanSectionProps {
  readonly entitlement: OfflineEntitlementEvaluation;
  readonly now: Date;
  readonly onPlansClick: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}

function PlanSection({ entitlement, now, onPlansClick }: PlanSectionProps) {
  const daysLeft =
    entitlement.expiresAt === null ? 0 : remainingCalendarDays(entitlement.expiresAt, now);

  return (
    <section aria-labelledby="settings-plan-heading" className="flex flex-col gap-2">
      <h2 id="settings-plan-heading" className="px-2 text-ui-sm font-medium text-muted-foreground">
        Plan
      </h2>
      <div className="flex flex-col rounded-2xl bg-card text-card-foreground">
        {!entitlement.hasPaidAccess || entitlement.expiresAt === null ? (
          <>
            <div className="flex flex-col gap-0.5 px-5 pt-5 pb-4">
              <span className="text-ui-sm text-muted-foreground">Current plan</span>
              <span className="text-ui-lg font-medium">Free</span>
            </div>
            <div aria-hidden="true" className="ml-5 h-px bg-border" />
            <a
              href="/plans"
              onClick={onPlansClick}
              className="flex min-h-14 items-center gap-3 px-5 py-3"
            >
              <span className="min-w-0 flex-1 text-ui-md font-medium">See plans</span>
              <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
            </a>
          </>
        ) : entitlement.inOfflineAllowance && entitlement.offlineAllowanceEndsAt !== null ? (
          <>
            <div className="flex flex-col gap-1 px-5 pt-5 pb-4">
              <span className="text-ui-sm text-muted-foreground">
                {entitlement.status === "thailand_pass"
                  ? "90-Day Thailand Pass"
                  : "Pro · Subscription"}
              </span>
              <span className="text-ui-lg font-medium">Offline Allowance</span>
              <p className="text-ui-sm tabular-nums text-muted-foreground">
                {entitlement.status === "thailand_pass"
                  ? `Your pass ended on ${formatCalendarDate(entitlement.expiresAt)}. Pro stays on offline until ${formatCalendarDate(entitlement.offlineAllowanceEndsAt)}.`
                  : `Your subscription ended on ${formatCalendarDate(entitlement.expiresAt)}. Pro stays on offline until ${formatCalendarDate(entitlement.offlineAllowanceEndsAt)}.`}
              </p>
            </div>
            {entitlement.status === "thailand_pass" && (
              <>
                <div aria-hidden="true" className="ml-5 h-px bg-border" />
                <a
                  href="/plans"
                  onClick={onPlansClick}
                  className="flex min-h-14 items-center gap-3 px-5 py-3"
                >
                  <span className="min-w-0 flex-1 text-ui-md font-medium">Extend pass</span>
                  <Chevron
                    direction="forward"
                    className="size-4.5 shrink-0 text-muted-foreground"
                  />
                </a>
              </>
            )}
          </>
        ) : entitlement.status === "thailand_pass" ? (
          <>
            <div className="flex flex-col gap-0.5 px-5 pt-5 pb-4">
              <span className="text-ui-sm text-muted-foreground">90-Day Thailand Pass</span>
              <span className="text-ui-lg font-medium tabular-nums">
                {daysLeft} {daysLeft === 1 ? "day" : "days"} left - until{" "}
                {formatCalendarDate(entitlement.expiresAt)}
              </span>
              <span className="text-ui-sm text-muted-foreground">Your pass does not renew.</span>
            </div>
            <div aria-hidden="true" className="ml-5 h-px bg-border" />
            <a
              href="/plans"
              onClick={onPlansClick}
              className="flex min-h-14 items-center gap-3 px-5 py-3"
            >
              <span className="min-w-0 flex-1 text-ui-md font-medium">Extend by 90 days</span>
              <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
            </a>
          </>
        ) : (
          <div className="flex flex-col gap-0.5 px-5 pt-5 pb-4">
            <span className="text-ui-sm text-muted-foreground">Pro · Subscription</span>
            <span className="text-ui-lg font-medium tabular-nums">
              Active until {formatCalendarDate(entitlement.expiresAt)}
            </span>
            <span className="text-ui-sm text-muted-foreground">
              Manage billing and receipts via paddle.net.
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

interface PoliteParticlePickerProps {
  readonly db: StreetThaiDb;
  readonly politeParticles: readonly PoliteParticle[];
}

function PoliteParticlePicker({ db, politeParticles }: PoliteParticlePickerProps) {
  const [politeParticle, showPoliteParticle] = useOptimistic(useSavedPoliteParticle(db));
  const [saving, startSaving] = useTransition();

  function choose(next: PoliteParticle) {
    startSaving(async () => {
      showPoliteParticle(next);
      await db.savePoliteParticle(next);
    });
  }

  return (
    <fieldset
      aria-busy={saving}
      disabled={saving}
      className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 text-card-foreground"
    >
      <legend className="px-2 text-ui-sm font-medium text-muted-foreground">Polite particle</legend>
      {politeParticles.map((particle) => (
        <label key={particle} className="flex min-h-11 items-center gap-2 text-ui-md">
          <input
            type="radio"
            name="polite-particle"
            value={particle}
            checked={politeParticle === particle}
            onChange={() => choose(particle)}
            className="size-5 accent-primary"
          />
          {particle}
        </label>
      ))}
    </fieldset>
  );
}

function useSavedPoliteParticle(db: StreetThaiDb): PoliteParticle | undefined {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const subscription = db.learnerSettings.subscribeChanges(onChange);
      return () => subscription.unsubscribe();
    },
    [db],
  );
  const read = useCallback(() => db.politeParticle(), [db]);
  return useSyncExternalStore(subscribe, read, read);
}

async function runBestEffort<T>(operation: () => Promise<T> | T): Promise<void> {
  try {
    await operation();
  } catch {
    return;
  }
}
