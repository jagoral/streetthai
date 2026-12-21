import {
  reduceEntitlement,
  THAILAND_PASS_DAYS,
  type OfflineEntitlementEvaluation,
  type PaidEntitlementStatus,
} from "@streetthai/entitlements/client";
import { Suspense, useEffect, useId, useRef, useState } from "react";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import {
  pollEntitlementActivation,
  refreshEntitlementFromServer,
} from "../../billing/entitlement-sync.ts";
import { PADDLE_CHECKOUT_ERROR_COPY, toBillingErrorCopy } from "../../billing/error-copy.ts";
import type { PaddleCheckoutAdapter } from "../../billing/paddle-adapter.ts";
import type { LearnerSession } from "../../billing/session-store.ts";
import {
  formatCalendarDate,
  remainingCalendarDays,
  useLearnerSession,
  useOfflineEntitlement,
} from "../../billing/use-entitlement.ts";
import { BodyText } from "../../components/app-shell.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../../components/ui/sheet.tsx";
import { useStreetThaiDb, type DbConnection } from "../../db/use-street-thai-db.ts";
import { paddleBuyerPortalUrl, paywallRefundLine } from "../../legal/refund.ts";
import { legalTextDate } from "../../legal/seller.ts";
import { SignInSheet, type SignInReason } from "../account/sign-in-sheet.tsx";
import {
  EU_ART_16M_CONSENT_LABEL,
  PAYWALL_PLAN_OPTIONS,
  POST_EXPIRY_MATRIX_INTRO,
  POST_EXPIRY_MATRIX_ROWS,
  STATEMENT_DESCRIPTOR,
  getPaywallPlan,
  type PaywallPlanId,
} from "./paywall-data.ts";

export interface PaywallScreenProps {
  readonly connection: DbConnection;
  readonly billingApi: BillingApiClient;
  readonly paddle: PaddleCheckoutAdapter;
  readonly clock: Clock;
  readonly reasonLine?: string;
  readonly activationTimeoutMs?: number;
  readonly activationPollIntervalMs?: number;
  readonly onClose?: () => void;
  readonly onGoToSettings?: () => void;
}

/**
 * Full-screen Paywall (`TOM-43`): preselects 90-Day Thailand Pass, enforces Pass-vs-Subscription
 * mutual exclusivity, displays the verbatim 4-row Post-Expiry Matrix and mandatory EU Art. 16(m)
 * waiver checkbox, hands off unauthenticated buyers to Sign-In, opens Paddle.js, and polls
 * `GET /api/v1/learner/entitlement` (~15s) before falling back to an email-confirmation sheet.
 */
export function PaywallScreen(props: PaywallScreenProps) {
  return (
    <Suspense
      fallback={
        <ScreenFrame slot="paywall">
          <div className="px-6 pt-4">
            <BodyText role="status">Loading plans...</BodyText>
          </div>
        </ScreenFrame>
      }
    >
      <PaywallContent {...props} />
    </Suspense>
  );
}

type CheckoutPhase =
  | { readonly kind: "idle" }
  | { readonly kind: "opening" }
  | {
      readonly kind: "activating";
      readonly expectedStatus: PaidEntitlementStatus;
      readonly isExtension: boolean;
    }
  | {
      readonly kind: "activated";
      readonly status: PaidEntitlementStatus;
      readonly expiresAt: Date;
      readonly isExtension: boolean;
    }
  | { readonly kind: "timed_out"; readonly expectedStatus: PaidEntitlementStatus };

function PaywallContent({
  connection,
  billingApi,
  paddle,
  clock,
  reasonLine = "Unlock all Pro packs, full 30-Price drill, and offline practice.",
  activationTimeoutMs,
  activationPollIntervalMs,
  onClose,
  onGoToSettings,
}: PaywallScreenProps) {
  const { db } = useStreetThaiDb(connection);
  const session = useLearnerSession(billingApi.session);
  const entitlement = useOfflineEntitlement(db, clock);

  const [selectedPlan, setSelectedPlan] = useState<PaywallPlanId>("pass90d");
  const [matrixOpen, setMatrixOpen] = useState(false);
  const [consentedAt, setConsentedAt] = useState<string | null>(null);
  const [consentHighlight, setConsentHighlight] = useState(false);
  const [checkoutPhase, setCheckoutPhase] = useState<CheckoutPhase>({ kind: "idle" });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [signInOpen, setSignInOpen] = useState(false);
  const [signInReason, setSignInReason] = useState<SignInReason>("paywall");

  const pendingCheckoutPlanRef = useRef<PaywallPlanId | null>(null);
  const pollAbortRef = useRef<AbortController | null>(null);
  const consentCheckboxRef = useRef<HTMLInputElement | null>(null);

  const consentHintId = useId();
  const afterEndsId = useId();

  useEffect(() => {
    void refreshEntitlementFromServer(billingApi, db, clock);
  }, [billingApi, db, clock, session?.learnerId]);

  useEffect(() => {
    return () => {
      pollAbortRef.current?.abort();
    };
  }, []);

  const isPassActive = isActivePass(entitlement);
  const isSubscriptionActive = isActiveSubscription(entitlement);
  const now = clock.now();
  const currentDaysLeft =
    entitlement.expiresAt === null ? 0 : remainingCalendarDays(entitlement.expiresAt, now);
  const projectedPassExpiry = projectExtendedPassExpiry(entitlement, isPassActive, now);
  const projectedDaysLeft = remainingCalendarDays(projectedPassExpiry, now);
  const isAtPassCap =
    isPassActive &&
    entitlement.expiresAt !== null &&
    projectedPassExpiry.getTime() <= entitlement.expiresAt.getTime();

  const activePlanId: PaywallPlanId = isPassActive ? "pass90d" : selectedPlan;
  const activePlan = getPaywallPlan(activePlanId);
  const consentChecked = consentedAt !== null;
  const isBusy = checkoutPhase.kind === "opening" || checkoutPhase.kind === "activating";

  function handleConsentToggle(checked: boolean) {
    setConsentedAt(checked ? clock.now().toISOString() : null);
    if (checked) {
      setConsentHighlight(false);
    }
  }

  async function beginCheckout(verifiedSession: LearnerSession, planId: PaywallPlanId) {
    if (consentedAt === null) {
      setConsentHighlight(true);
      consentCheckboxRef.current?.focus();
      return;
    }
    const consentTimestamp = consentedAt;
    const latestEntitlement = db.readOfflineEntitlement(clock.now());
    const latestPassActive = isActivePass(latestEntitlement);
    const latestSubActive = isActiveSubscription(latestEntitlement);

    if (latestSubActive) {
      setErrorMessage(
        "Your Subscription is active. You can't buy a 90-Day Thailand Pass while a Subscription is active.",
      );
      return;
    }
    if (latestPassActive && planId !== "pass90d") {
      setErrorMessage(
        "Subscriptions aren't available while a 90-Day Thailand Pass is active. Extend your pass instead.",
      );
      return;
    }

    const plan = getPaywallPlan(latestPassActive ? "pass90d" : planId);
    const isExtension = latestPassActive;
    const previousExpiresAt = latestEntitlement.expiresAt;

    setErrorMessage(null);
    setCheckoutPhase({ kind: "opening" });

    try {
      const config = await billingApi.getCheckoutConfig();
      const priceId = config.prices[plan.priceKey];
      let completedHandled = false;

      await paddle.openCheckout({
        config,
        priceId,
        customerEmail: verifiedSession.email,
        customData: {
          learnerId: verifiedSession.learnerId,
          art16mConsentedAt: consentTimestamp,
          legalTextDate,
        },
        onEvent: (event) => {
          if (event.type === "checkout.completed") {
            completedHandled = true;
            setCheckoutPhase({
              kind: "activating",
              expectedStatus: plan.expectedStatus,
              isExtension,
            });
            pollAbortRef.current?.abort();
            const controller = new AbortController();
            pollAbortRef.current = controller;

            void pollEntitlementActivation({
              fetchEntitlement: () => billingApi.getLearnerEntitlement(),
              reconcile: (snapshot, deviceNow) => db.reconcileEntitlement(snapshot, deviceNow),
              clock,
              target: {
                expectedStatus: plan.expectedStatus,
                previousExpiresAt,
              },
              ...(activationTimeoutMs === undefined ? {} : { timeoutMs: activationTimeoutMs }),
              ...(activationPollIntervalMs === undefined
                ? {}
                : { pollIntervalMs: activationPollIntervalMs }),
              signal: controller.signal,
            }).then((result) => {
              if (result.kind === "activated") {
                const nextExpiry =
                  result.snapshot.expiresAt === null
                    ? clock.now()
                    : new Date(result.snapshot.expiresAt);
                setCheckoutPhase({
                  kind: "activated",
                  status: plan.expectedStatus,
                  expiresAt: nextExpiry,
                  isExtension,
                });
              } else if (result.kind === "timed_out") {
                setCheckoutPhase({ kind: "timed_out", expectedStatus: plan.expectedStatus });
              }
            });
            return;
          }
          if (event.type === "checkout.closed" && !completedHandled) {
            setCheckoutPhase({ kind: "idle" });
            return;
          }
          if (event.type === "checkout.error") {
            setCheckoutPhase({ kind: "idle" });
            setErrorMessage(PADDLE_CHECKOUT_ERROR_COPY);
          }
        },
      });
    } catch (caught) {
      setCheckoutPhase({ kind: "idle" });
      setErrorMessage(toBillingErrorCopy(caught, "checkout"));
    }
  }

  function handleBuyClick() {
    if (isBusy || isAtPassCap) {
      return;
    }
    if (!consentChecked) {
      setConsentHighlight(true);
      consentCheckboxRef.current?.focus();
      return;
    }
    if (session === null) {
      pendingCheckoutPlanRef.current = activePlanId;
      setSignInReason("paywall");
      setSignInOpen(true);
      return;
    }
    void beginCheckout(session, activePlanId);
  }

  function handleSignedIn(verifiedSession: LearnerSession) {
    const pendingPlan = pendingCheckoutPlanRef.current;
    pendingCheckoutPlanRef.current = null;
    if (pendingPlan !== null) {
      void beginCheckout(verifiedSession, pendingPlan);
    }
  }

  function handleDone() {
    setCheckoutPhase({ kind: "idle" });
    if (onGoToSettings !== undefined) {
      onGoToSettings();
      return;
    }
    onClose?.();
  }

  const buyButtonLabel = isPassActive ? "Extend by 90 days - $19.99" : activePlan.ctaLabel;

  const header = (
    <>
      <button
        type="button"
        aria-label="Close plans"
        onClick={onClose}
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground hover:bg-secondary/80"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
        >
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      {session === null && !isSubscriptionActive && (
        <button
          type="button"
          onClick={() => {
            pendingCheckoutPlanRef.current = null;
            setSignInReason("restore");
            setSignInOpen(true);
          }}
          className="flex min-h-11 items-center px-2 text-ui-sm font-medium text-foreground hover:underline"
        >
          Already have a pass?
        </button>
      )}
    </>
  );

  const footer = isSubscriptionActive ? undefined : (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-1.5 border-t border-border bg-background px-4 pt-3 pb-2">
      {checkoutPhase.kind === "activating" && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-0.5 px-2 pb-2 text-center"
        >
          <p className="text-ui-md font-medium text-foreground">
            {checkoutPhase.expectedStatus === "subscription"
              ? "Activating your subscription"
              : "Activating your pass"}
          </p>
          <p className="text-ui-sm text-muted-foreground">
            {checkoutPhase.expectedStatus === "subscription"
              ? "Payment received. We're turning on your subscription. This usually takes a few seconds."
              : "Payment received. We're turning on your pass. This usually takes a few seconds."}
          </p>
        </div>
      )}

      {errorMessage !== null && (
        <p
          role="alert"
          className="mb-1 rounded-xl border border-destructive/30 bg-card px-4 py-2.5 text-ui-sm text-destructive"
        >
          {errorMessage}
        </p>
      )}

      <button
        type="button"
        aria-disabled={!consentChecked || isBusy || isAtPassCap}
        aria-busy={isBusy}
        aria-describedby={!consentChecked ? consentHintId : undefined}
        onClick={handleBuyClick}
        className={
          consentChecked && !isAtPassCap
            ? "flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-ui-md font-medium tabular-nums text-primary-foreground transition-opacity hover:opacity-90"
            : "flex min-h-14 w-full items-center justify-center gap-2 rounded-full border border-input bg-muted px-6 text-ui-md font-medium tabular-nums text-muted-foreground"
        }
      >
        {checkoutPhase.kind === "activating"
          ? checkoutPhase.expectedStatus === "subscription"
            ? "Activating your subscription..."
            : "Activating your pass..."
          : checkoutPhase.kind === "opening"
            ? "Opening checkout..."
            : isAtPassCap
              ? "365-day maximum reached"
              : buyButtonLabel}
      </button>

      {!consentChecked && !isAtPassCap && (
        <p id={consentHintId} className="pt-1 text-center text-ui-sm text-muted-foreground">
          Tick the box above to continue
        </p>
      )}
    </div>
  );

  return (
    <>
      <ScreenFrame slot="paywall" header={header} footer={footer}>
        <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col pb-6">
          {isSubscriptionActive ? (
            <section className="flex flex-col gap-4 px-6 pt-3">
              <h1 className="text-ui-lg font-medium text-foreground">Pro Subscription active</h1>
              <p className="text-ui-md text-muted-foreground">
                Your Subscription is active
                {entitlement.expiresAt !== null
                  ? ` until ${formatCalendarDate(entitlement.expiresAt)}`
                  : ""}
                . You can't buy a 90-Day Thailand Pass while a Subscription is active.
              </p>
              <div className="flex flex-col gap-2 pt-2">
                <a
                  href="/settings"
                  onClick={(event) => {
                    if (onGoToSettings !== undefined) {
                      event.preventDefault();
                      onGoToSettings();
                    }
                  }}
                  className="flex min-h-14 items-center justify-center rounded-full bg-primary px-6 text-ui-md font-medium text-primary-foreground"
                >
                  Back to Settings
                </a>
                <a
                  href={paddleBuyerPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center justify-center text-ui-sm font-medium text-foreground underline underline-offset-4"
                >
                  Manage billing on paddle.net
                </a>
              </div>
            </section>
          ) : (
            <>
              <div className="flex flex-col gap-2 px-6 pt-3">
                <h1 className="text-ui-lg font-medium text-foreground">
                  {isPassActive ? "Extend your pass" : "Learn with Pro"}
                </h1>
                <p className="text-ui-md text-muted-foreground">
                  {isPassActive && entitlement.expiresAt !== null
                    ? `Your pass ends in ${currentDaysLeft} days, on ${formatCalendarDate(entitlement.expiresAt)}. Subscriptions aren't available while a Thailand Pass is active - extend your pass instead.`
                    : reasonLine}
                </p>
              </div>

              {isPassActive ? (
                <div className="flex flex-col gap-2 px-4 pt-6">
                  <div className="flex min-h-16 items-center rounded-xl border-[1.5px] border-foreground bg-card px-4 py-3 text-card-foreground">
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-ui-md font-medium">
                        90-Day Thailand Pass · {THAILAND_PASS_DAYS} more days
                      </span>
                      <span className="text-ui-sm tabular-nums text-muted-foreground">
                        $19.99 one-time · never auto-renews
                      </span>
                      <span className="text-ui-sm tabular-nums text-muted-foreground">
                        Now ends {formatCalendarDate(projectedPassExpiry)} - {projectedDaysLeft}{" "}
                        days left
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <fieldset className="flex flex-col gap-2 border-0 px-4 pt-6">
                  <legend className="sr-only">Choose a plan</legend>
                  <div role="radiogroup" aria-label="Choose a plan" className="flex flex-col gap-2">
                    {PAYWALL_PLAN_OPTIONS.map((option) => {
                      const checked = selectedPlan === option.id;
                      return (
                        <label
                          key={option.id}
                          className={
                            checked
                              ? "flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border-[1.5px] border-foreground bg-card px-4 py-3 text-card-foreground"
                              : "flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border-[1.5px] border-border bg-card px-4 py-3 text-card-foreground"
                          }
                        >
                          <input
                            type="radio"
                            name="paywall-plan"
                            value={option.id}
                            checked={checked}
                            disabled={isBusy}
                            onChange={() => setSelectedPlan(option.id)}
                            className="size-5 shrink-0 accent-primary"
                          />
                          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="text-ui-md font-medium">{option.title}</span>
                            <span className="text-ui-sm tabular-nums text-muted-foreground">
                              {option.subline}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              <div className="px-4 pt-4">
                <button
                  type="button"
                  aria-expanded={matrixOpen}
                  aria-controls={afterEndsId}
                  onClick={() => setMatrixOpen((open) => !open)}
                  className="flex min-h-11 w-full items-center gap-3 border-y border-secondary px-4 py-3 text-left text-ui-md font-medium text-foreground"
                >
                  <span className="min-w-0 flex-1">What happens after it ends</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className={`size-5 shrink-0 transition-transform ${matrixOpen ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </button>

                {matrixOpen && (
                  <div id={afterEndsId} className="flex flex-col px-4 pt-3 pb-2">
                    <p className="pb-2 text-ui-sm text-muted-foreground">
                      {POST_EXPIRY_MATRIX_INTRO}
                    </p>
                    <dl className="flex flex-col">
                      {POST_EXPIRY_MATRIX_ROWS.map((row, index) => (
                        <div
                          key={row.title}
                          className={`flex flex-col gap-1.5 border-t border-border py-3 ${
                            index === POST_EXPIRY_MATRIX_ROWS.length - 1
                              ? "border-b border-b-secondary"
                              : ""
                          }`}
                        >
                          <dt className="text-ui-sm font-medium text-foreground">
                            {row.title}
                            {row.titleNote !== undefined && (
                              <span className="font-normal text-muted-foreground">
                                {" "}
                                {row.titleNote}
                              </span>
                            )}
                          </dt>
                          <dd className="m-0 text-ui-sm tabular-nums text-muted-foreground">
                            {row.description}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1 px-8 pt-4">
                <p className="text-ui-sm text-foreground">{paywallRefundLine}</p>
                <p className="text-ui-sm text-muted-foreground">
                  {activePlan.statementPrefix} Shows on your statement as{" "}
                  <strong className="font-medium tabular-nums text-foreground">
                    {STATEMENT_DESCRIPTOR}
                  </strong>
                  .
                </p>
              </div>

              <div className="px-4 pt-3 pb-2">
                <label
                  className={
                    consentHighlight
                      ? "flex cursor-pointer items-start gap-3 rounded-xl border border-ring bg-card px-4 py-3 text-ui-sm text-foreground"
                      : "flex cursor-pointer items-start gap-3 border-t border-border px-4 pt-3 pb-1 text-ui-sm text-foreground"
                  }
                >
                  <input
                    ref={consentCheckboxRef}
                    type="checkbox"
                    checked={consentChecked}
                    disabled={isBusy}
                    onChange={(event) => handleConsentToggle(event.target.checked)}
                    className="mt-0.5 size-5 shrink-0 accent-primary"
                  />
                  <span className="min-w-0 flex-1">{EU_ART_16M_CONSENT_LABEL}</span>
                </label>
              </div>
            </>
          )}
        </div>
      </ScreenFrame>

      <SignInSheet
        open={signInOpen}
        onOpenChange={(nextOpen) => {
          setSignInOpen(nextOpen);
          if (!nextOpen) {
            pendingCheckoutPlanRef.current = null;
          }
        }}
        reason={signInReason}
        billingApi={billingApi}
        db={db}
        clock={clock}
        onSignedIn={handleSignedIn}
      />

      <Sheet
        open={checkoutPhase.kind === "activated"}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) handleDone();
        }}
      >
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="mx-auto w-full max-w-[560px] gap-0 rounded-t-3xl border-0 bg-popover pb-[max(20px,env(safe-area-inset-bottom,0px))] text-popover-foreground"
        >
          <div aria-hidden="true" className="flex justify-center pt-2">
            <div className="h-[5px] w-9 rounded-full bg-input" />
          </div>
          {checkoutPhase.kind === "activated" && (
            <div className="flex flex-col gap-4 px-6 pt-4">
              <SheetTitle className="text-ui-md font-medium text-popover-foreground">
                {checkoutPhase.status === "subscription"
                  ? "Pro is on"
                  : checkoutPhase.isExtension
                    ? "Pass extended"
                    : "Your 90-Day Pass is on"}
              </SheetTitle>
              <SheetDescription className="text-ui-md text-muted-foreground">
                {checkoutPhase.status === "thailand_pass"
                  ? `${remainingCalendarDays(checkoutPhase.expiresAt, clock.now())} days left - until ${formatCalendarDate(checkoutPhase.expiresAt)}. Your pass does not renew. Paddle emails your receipt.`
                  : `Active until ${formatCalendarDate(checkoutPhase.expiresAt)}. Paddle emails your receipt.`}
              </SheetDescription>
              <button
                type="button"
                onClick={handleDone}
                className="flex min-h-14 w-full items-center justify-center rounded-full bg-primary px-6 text-ui-md font-medium text-primary-foreground"
              >
                Done
              </button>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <Sheet
        open={checkoutPhase.kind === "timed_out"}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setCheckoutPhase({ kind: "idle" });
        }}
      >
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="mx-auto w-full max-w-[560px] gap-0 rounded-t-3xl border-0 bg-popover pb-[max(20px,env(safe-area-inset-bottom,0px))] text-popover-foreground"
        >
          <div aria-hidden="true" className="flex justify-center pt-2">
            <div className="h-[5px] w-9 rounded-full bg-input" />
          </div>
          <div className="flex flex-col gap-4 px-6 pt-4">
            <SheetTitle className="text-ui-md font-medium text-popover-foreground">
              Payment received
            </SheetTitle>
            <SheetDescription className="text-ui-md text-muted-foreground">
              Ready in a few minutes. We'll email you when it's ready.
            </SheetDescription>
            <p className="text-ui-sm text-muted-foreground">
              {checkoutPhase.kind === "timed_out" && checkoutPhase.expectedStatus === "subscription"
                ? "You can keep using Free in the meantime. Paddle emails your receipt. Your subscription turns on by itself; you don't need to buy again."
                : "You can keep using Free in the meantime. Paddle emails your receipt. The pass turns on by itself; you don't need to buy again."}
            </p>
            <button
              type="button"
              onClick={handleDone}
              className="flex min-h-14 w-full items-center justify-center rounded-full bg-primary px-6 text-ui-md font-medium text-primary-foreground"
            >
              OK
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function isActivePass(entitlement: OfflineEntitlementEvaluation): boolean {
  return (
    entitlement.hasPaidAccess &&
    !entitlement.inOfflineAllowance &&
    entitlement.status === "thailand_pass"
  );
}

function isActiveSubscription(entitlement: OfflineEntitlementEvaluation): boolean {
  return (
    entitlement.hasPaidAccess &&
    !entitlement.inOfflineAllowance &&
    entitlement.status === "subscription"
  );
}

function projectExtendedPassExpiry(
  entitlement: OfflineEntitlementEvaluation,
  passActive: boolean,
  now: Date,
): Date {
  const reduced = reduceEntitlement(
    {
      status: passActive ? "thailand_pass" : "free",
      expiresAt: passActive ? entitlement.expiresAt : null,
      subscriptionActive: false,
    },
    { type: "thailand_pass.activated" },
    now,
  );
  return reduced.state.expiresAt ?? now;
}
