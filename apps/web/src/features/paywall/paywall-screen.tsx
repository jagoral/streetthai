import type { PhraseCard } from "@streetthai/content";
import {
  canExtendThailandPass,
  MAX_BANKED_PASS_DAYS,
  MS_PER_DAY,
  THAILAND_PASS_DAYS,
} from "@streetthai/entitlements/client";
import {
  Suspense,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import {
  refreshEntitlementFromServer,
  type EntitlementRefreshResult,
} from "../../billing/entitlement-sync.ts";
import type { PaddleCheckoutAdapter } from "../../billing/paddle-adapter.ts";
import type { LearnerSession } from "../../billing/session-store.ts";
import {
  accessDates,
  formatCalendarDate,
  remainingCalendarDays,
  useLearnerSession,
  useOfflineEntitlement,
  type EntitlementView,
} from "../../billing/use-entitlement.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../../components/ui/sheet.tsx";
import { useStreetThaiDb, type DbConnection } from "../../db/use-street-thai-db.ts";
import { paywallRefundLine, supportEmail } from "../../legal/refund.ts";
import { cn } from "../../lib/utils.ts";
import { SignInSheet, type SignInReason } from "../account/sign-in-sheet.tsx";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";
import { DaysAhead } from "./days-ahead.tsx";
import { LockedTune } from "./locked-tune.tsx";
import {
  EU_ART_16M_CONSENT_LABEL,
  PASS_PRICE,
  STATEMENT_DESCRIPTOR,
  type OfferCounts,
} from "./offer.ts";
import { usePassCheckout, type CheckoutMessage } from "./use-pass-checkout.ts";

export interface PaywallScreenProps {
  readonly connection: DbConnection;
  readonly billingApi: BillingApiClient;
  readonly paddle: PaddleCheckoutAdapter;
  readonly clock: Clock;
  readonly counts: OfferCounts;
  /** The locked phrase that led here. */
  readonly phrase?: PhraseCard | undefined;
  readonly onClose: () => void;
  /** Opens `phrase`, once the Learner has access to it. */
  readonly onOpenPhrase: () => void;
  readonly onGoToSettings: () => void;
}

/**
 * The Paywall sells one thing, the 90-Day Thailand Pass (ADR-0012), in three forms: from a locked
 * phrase, which stands on top with its strokes in grey; after a Pass ended, with the end date on top;
 * and while a Pass is active, as an extension with the days ahead.
 */
export function PaywallScreen(props: PaywallScreenProps) {
  return (
    <Suspense
      fallback={
        <ScreenFrame
          slot="paywall"
          headerClassName={headerClassName}
          header={<CloseButton onClose={props.onClose} />}
        >
          {null}
        </ScreenFrame>
      }
    >
      <PaywallContent {...props} />
    </Suspense>
  );
}

const headerClassName =
  "sticky top-[env(safe-area-inset-top,0px)] z-10 gap-3 bg-background pr-6 pl-3 scroll-fade-top before:absolute before:inset-x-0 before:bottom-full before:h-[env(safe-area-inset-top,0px)] before:bg-background";

function PaywallContent({
  connection,
  billingApi,
  paddle,
  clock,
  counts,
  phrase,
  onClose,
  onOpenPhrase,
  onGoToSettings,
}: PaywallScreenProps) {
  const { db } = useStreetThaiDb(connection);
  const session = useLearnerSession(billingApi.session);
  const cached = useOfflineEntitlement(db, clock);
  const voice = useLearnerVoice(connection);
  const { phase, message, start, fail } = usePassCheckout({
    db,
    billingApi,
    paddle,
    clock,
  });

  const [soldOn, setSoldOn] = useState<EntitlementView | null>(null);
  const [consentedAt, setConsentedAt] = useState<string | null>(null);
  const [tickMissing, setTickMissing] = useState(false);
  const [signIn, setSignIn] = useState<SignInReason | null>(null);
  const buyAfterSignIn = useRef(false);

  const consentBox = useRef<HTMLInputElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const buyButton = useRef<HTMLButtonElement>(null);
  const footer = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const top = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);
  const joinsPage = useButtonJoinsPage(footer, label);
  const hintId = useId();

  const isBusy =
    phase.kind === "opening" || phase.kind === "checking" || phase.kind === "activating";
  const isIdle = phase.kind === "idle";
  const access = isIdle || soldOn === null ? cached : soldOn;
  const now = clock.now();
  const isExtending = soldOn !== null && accessDates(soldOn).activeUntil !== null;
  const { activeUntil, endedAt } = accessDates(access);
  const isSubscribed = activeUntil !== null && access.status === "subscription";
  const canExtend = activeUntil !== null && canExtendThailandPass(activeUntil, now);
  const isFull = activeUntil !== null && !canExtend;
  const opensPhrase = phrase !== undefined && isIdle && cached.hasPaidAccess;

  useEffect(() => {
    void refreshEntitlementFromServer(billingApi, db, clock);
  }, [billingApi, db, clock]);

  const openPhrase = useEffectEvent(onOpenPhrase);
  useEffect(() => {
    if (opensPhrase) openPhrase();
  }, [opensPhrase]);

  useEffect(() => {
    top.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!tickMissing) return;
    consentBox.current?.focus({ preventScroll: true });
    hint.current?.scrollIntoView({ block: "nearest" });
  }, [tickMissing]);

  function handleAccessFound() {
    if (phrase === undefined) onClose();
  }

  function buy(buyer: LearnerSession, answer?: EntitlementRefreshResult) {
    if (consentedAt === null) return;
    setSoldOn(cached);
    void start({
      session: buyer,
      consentedAt,
      shownExpiresAt: activeUntil,
      ...(answer === undefined ? {} : { access: answer }),
      onAccessFound: handleAccessFound,
      onBackFromDecline: () => buyButton.current?.focus({ preventScroll: true }),
    });
  }

  function handleBuyClick() {
    if (isBusy || isFull) return;
    if (consentedAt === null) {
      setTickMissing(true);
      consentBox.current?.focus({ preventScroll: true });
      return;
    }
    if (session === null) {
      buyAfterSignIn.current = true;
      setSignIn("paywall");
      return;
    }
    buy(session);
  }

  function handleSignedIn(buyer: LearnerSession, answer: EntitlementRefreshResult) {
    const wantsToBuy = buyAfterSignIn.current;
    buyAfterSignIn.current = false;
    if (wantsToBuy) {
      buy(buyer, answer);
    } else if (!answer.refreshed) {
      fail(answer.error);
    } else if (answer.snapshot.status !== "free") {
      handleAccessFound();
    }
  }

  function handleDone() {
    if (phrase === undefined) onClose();
    else onOpenPhrase();
  }

  const buyWords =
    message?.kind === "declined"
      ? `Try again - ${PASS_PRICE}`
      : activeUntil === null
        ? `Get the Pass - ${PASS_PRICE}`
        : `Extend by ${THAILAND_PASS_DAYS} days - ${PASS_PRICE}`;
  const buttonLabel = isFull
    ? `${MAX_BANKED_PASS_DAYS}-day maximum reached`
    : phase.kind === "activating"
      ? "Activating your pass..."
      : phase.kind === "checking"
        ? checkingLabel
        : phase.kind === "opening"
          ? "Opening checkout..."
          : buyWords;

  const tickHint = tickMissing && (
    <p
      ref={hint}
      id={hintId}
      className={cn(
        "scroll-mt-16 text-ui-sm font-medium",
        joinsPage ? "pb-4" : "scroll-mb-32 px-6 pt-3 text-center",
      )}
    >
      {joinsPage ? "Tick this box to continue" : "Tick the box above to continue"}
    </p>
  );

  const header = (
    <>
      <CloseButton onClose={onClose} />
      {session === null && !isSubscribed && (
        <button
          type="button"
          onClick={() => setSignIn("restore")}
          className="min-h-11 text-right text-ui-sm font-medium"
        >
          Already have a pass?
        </button>
      )}
    </>
  );

  return (
    <>
      <ScreenFrame
        slot="paywall"
        headerClassName={headerClassName}
        header={header}
        footerClassName={cn(
          "bg-background pb-[max(34px,env(safe-area-inset-bottom,0px))]",
          joinsPage ? "static" : "scroll-fade-bottom",
        )}
        footer={
          isSubscribed ? undefined : (
            <div ref={footer} className="mx-auto w-full max-w-140 px-6 pt-3">
              <p role="status" className="sr-only">
                {phase.kind === "checking" && checkingLabel}
              </p>
              <button
                ref={buyButton}
                type="button"
                aria-disabled={isBusy || isFull}
                aria-busy={isBusy}
                onClick={handleBuyClick}
                className={cn(
                  "flex min-h-15 w-full items-center justify-center rounded-4xl px-5 py-2 text-center text-ui-md font-medium select-none",
                  isFull
                    ? "bg-muted text-muted-foreground"
                    : "bg-primary text-primary-foreground transition-[scale] duration-120 ease-settle active:scale-98",
                )}
              >
                <span className="min-w-0">
                  <span ref={label}>{buttonLabel}</span>
                </span>
              </button>
            </div>
          )
        }
      >
        <div className="mx-auto flex w-full max-w-140 flex-1 flex-col">
          {isSubscribed ? (
            <SubscribedNotice top={top} activeUntil={activeUntil} onGoToSettings={onGoToSettings} />
          ) : activeUntil === null ? (
            <>
              {phrase !== undefined ? (
                <div className="flex flex-col gap-2 px-6 pt-1 pb-7">
                  <div className="flex items-start gap-2.5">
                    <LockIcon className="h-5.5 w-4.5 shrink-0" />
                    <p
                      ref={top}
                      tabIndex={-1}
                      className="min-w-0 flex-1 text-ui-md font-medium outline-none"
                    >
                      {phrase.meaning}
                    </p>
                  </div>
                  <LockedTune syllables={phrase.lines[voice].syllables} />
                </div>
              ) : (
                endedAt !== null && (
                  <div className="flex flex-col gap-1 px-6 pt-1 pb-7">
                    <p className="text-ui-md font-medium">
                      Your Thailand Pass ended on {formatCalendarDate(endedAt)}
                    </p>
                    <p className="text-muted-foreground">
                      Get a new one today
                      <br />
                      and it ends on {formatCalendarDate(addPass(now))}.
                    </p>
                  </div>
                )
              )}
              <div className="flex flex-col gap-1 px-6">
                <h1
                  ref={phrase === undefined ? top : undefined}
                  tabIndex={-1}
                  className="text-ui-xl outline-none"
                >
                  90-Day Thailand Pass
                </h1>
                <p>{priceLine}</p>
              </div>
              <OfferDetails counts={counts} />
              <SmallPrint className="pt-9">
                <p>Audio is a machine voice for now.</p>
              </SmallPrint>
            </>
          ) : (
            <Extension top={top} activeUntil={activeUntil} now={now} canExtend={canExtend} />
          )}

          {!isSubscribed && !isFull && (
            <div className="px-6 pt-5 pb-4">
              {joinsPage && tickHint}
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-3.5 text-ui-sm",
                  joinsPage && "flex-col gap-4",
                )}
              >
                <span className="relative size-6.5 shrink-0">
                  <input
                    ref={consentBox}
                    type="checkbox"
                    checked={consentedAt !== null}
                    disabled={isBusy}
                    aria-invalid={tickMissing}
                    aria-describedby={tickMissing ? hintId : undefined}
                    onChange={(event) => {
                      setConsentedAt(event.target.checked ? clock.now().toISOString() : null);
                      setTickMissing(false);
                    }}
                    className="peer size-6.5 cursor-pointer appearance-none rounded-sm shadow-[inset_0_0_0_2px_var(--muted-foreground)] checked:bg-primary checked:shadow-none aria-invalid:shadow-[inset_0_0_0_2px_var(--foreground),0_0_0_3px_var(--background),0_0_0_5px_var(--foreground)] aria-invalid:outline-none"
                  />
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="pointer-events-none absolute inset-[5px] hidden size-4 text-primary-foreground peer-checked:block"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </span>
                <span className="min-w-0 flex-1 pt-0.5">{EU_ART_16M_CONSENT_LABEL}</span>
              </label>
              {!joinsPage && tickHint}
              {phase.kind === "activating" && (
                <div role="status" className="flex flex-col gap-0.5 pt-6 text-center">
                  <p className="font-medium">Activating your pass</p>
                  <p className="text-ui-sm text-muted-foreground">
                    Payment received. We're turning on your pass. This usually takes a few seconds.
                  </p>
                </div>
              )}
              {message !== null && <CheckoutAlert message={message} />}
            </div>
          )}
        </div>
      </ScreenFrame>

      <SignInSheet
        open={signIn !== null}
        onOpenChange={(open) => {
          if (open) return;
          setSignIn(null);
          buyAfterSignIn.current = false;
        }}
        reason={signIn ?? "restore"}
        billingApi={billingApi}
        db={db}
        clock={clock}
        onSignedIn={handleSignedIn}
      />

      <ResultSheet
        open={phase.kind === "activated"}
        title={isExtending ? "Pass extended" : "Your 90-Day Thailand Pass is on"}
        action="Done"
        onDone={handleDone}
      >
        {phase.kind === "activated" &&
          `${remainingCalendarDays(phase.expiresAt, now)} days left - until ${formatCalendarDate(phase.expiresAt)}. Your pass does not renew. Paddle emails your receipt.`}
      </ResultSheet>

      <ResultSheet
        open={phase.kind === "timed_out"}
        title="Payment received"
        action="OK"
        onDone={onGoToSettings}
        note={`${isExtending ? "" : "You can keep using Free in the meantime. "}Paddle emails your receipt. The pass turns on by itself; you don't need to buy again.`}
      >
        This can take a few minutes. Check Settings.
      </ResultSheet>
    </>
  );
}

const priceLine = `${PASS_PRICE} once, tax included. Never renews.`;
const checkingLabel = "Checking your payment...";

interface CloseButtonProps {
  onClose: () => void;
}

function CloseButton({ onClose }: CloseButtonProps) {
  return (
    <button
      type="button"
      aria-label="Close"
      onClick={onClose}
      className="flex size-11 shrink-0 items-center justify-center rounded-full"
    >
      <CloseIcon className="size-5.5" />
    </button>
  );
}

interface OfferDetailsProps {
  counts: OfferCounts;
}

function OfferDetails({ counts }: OfferDetailsProps) {
  return (
    <>
      <section className="flex flex-col gap-2 px-6 pt-6">
        <h2 className="text-ui-md font-medium">You get</h2>
        <ul className="flex flex-col gap-2">
          <OfferRow
            icon={
              <>
                <rect x="4" y="7" width="16" height="13" rx="2" />
                <path d="M7 4h10" />
              </>
            }
          >
            {counts.passPhrases} more phrases, in a male and a female voice
          </OfferRow>
          <OfferRow
            icon={
              <path d="M6 4.5h12a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-6.5L7 20.5v-4H6a2.5 2.5 0 0 1-2.5-2.5V7A2.5 2.5 0 0 1 6 4.5z" />
            }
          >
            {counts.passReplies} replies you may hear back
          </OfferRow>
        </ul>
      </section>
      <div className="flex flex-col gap-3 px-6 pt-8 text-ui-sm text-muted-foreground">
        <p>
          <span className="font-medium text-foreground">Always free:</span> {counts.freePhrases}{" "}
          phrases with replies, {counts.dishes} dishes and the price drill.
        </p>
        <p>
          <span className="font-medium text-foreground">After {THAILAND_PASS_DAYS} days:</span> the
          extra phrases lock. Nothing else changes, and you can extend at any time.
        </p>
      </div>
    </>
  );
}

interface OfferRowProps {
  icon: ReactNode;
  children: ReactNode;
}

function OfferRow({ icon, children }: OfferRowProps) {
  return (
    <li className="flex items-start gap-3">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-5.5 w-5 shrink-0 text-muted-foreground"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {icon}
      </svg>
      <span className="min-w-0 flex-1">{children}</span>
    </li>
  );
}

interface SmallPrintProps {
  className: string;
  children?: ReactNode;
}

function SmallPrint({ className, children }: SmallPrintProps) {
  return (
    <div className={cn("flex flex-col gap-1 px-6 text-ui-sm text-muted-foreground", className)}>
      {children}
      <a
        href="/refund"
        target="_blank"
        rel="noopener"
        className="relative self-start underline underline-offset-3 after:absolute after:inset-x-0 after:-inset-y-3"
      >
        {paywallRefundLine}
      </a>
      <p>
        Charged once by Paddle. Shows on your statement as{" "}
        <span className="font-medium text-foreground">{STATEMENT_DESCRIPTOR}</span>.
      </p>
    </div>
  );
}

interface TopProps {
  top: RefObject<HTMLHeadingElement | null>;
}

interface ExtensionProps extends TopProps {
  activeUntil: Date;
  now: Date;
  canExtend: boolean;
}

function Extension({ top, activeUntil, now, canExtend }: ExtensionProps) {
  const daysLeft = remainingCalendarDays(activeUntil, now);
  const daysAfter = daysLeft + THAILAND_PASS_DAYS;
  const willEnd = `Will end ${formatCalendarDate(addPass(activeUntil))}`;

  return (
    <>
      <div className="flex flex-col gap-1 px-6">
        <h1 ref={top} tabIndex={-1} className="text-ui-xl outline-none">
          Extend your Pass
        </h1>
        <p className="text-muted-foreground">
          Your Thailand Pass ends in {daysLeft} {daysLeft === 1 ? "day" : "days"},<br />
          on {formatCalendarDate(activeUntil)}.
        </p>
      </div>
      {canExtend && (
        <p className="sr-only">
          {daysAfter} days left after you extend. {willEnd}.
        </p>
      )}
      <div aria-hidden={canExtend} className="px-6 pt-6">
        <p className="text-ui-number">{canExtend ? daysAfter : daysLeft}</p>
        <p className="font-medium">{canExtend ? "days left after you extend" : "days left"}</p>
        <div className="pt-4">
          <DaysAhead daysLeft={daysLeft} extended={canExtend} />
        </div>
        {canExtend && (
          <p className="flex flex-wrap justify-between gap-x-3 pt-2">
            <span className="text-muted-foreground">
              {daysLeft} left + {THAILAND_PASS_DAYS} more
            </span>
            <span className="font-medium">{willEnd}</span>
          </p>
        )}
      </div>
      {canExtend && (
        <>
          <div className="flex flex-col gap-0.5 px-6 pt-8">
            <h2 className="text-ui-md font-medium">90-Day Thailand Pass</h2>
            <p>{priceLine}</p>
          </div>
          <SmallPrint className="pt-4" />
        </>
      )}
    </>
  );
}

interface CheckoutAlertProps {
  message: CheckoutMessage;
}

function CheckoutAlert({ message }: CheckoutAlertProps) {
  const alert = useRef<HTMLDivElement>(null);
  useEffect(() => {
    alert.current?.scrollIntoView({ block: "nearest" });
  }, [message]);

  return (
    <div
      ref={alert}
      role="alert"
      className="flex scroll-mt-16 scroll-mb-32 items-start gap-3.5 pt-6 text-ui-sm"
    >
      {message.kind === "declined" ? (
        <>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-6 w-6.5 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
          >
            <rect x="3" y="5.5" width="18" height="13" rx="2" />
            <path d="M3 10h18M7 14.5h4" />
          </svg>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="font-medium">
              Payment didn't go through.
              <br />
              You weren't charged.
            </p>
            <p className="text-muted-foreground">You can also use another card.</p>
          </div>
        </>
      ) : (
        <p className="min-w-0 flex-1 font-medium">
          {message.kind === "problem" ? (
            message.text
          ) : (
            <>
              We couldn't confirm your payment. Check your email for a Paddle receipt before trying
              again. If you have one,{" "}
              <a
                href={`mailto:${supportEmail}`}
                className="relative inline-block underline underline-offset-3 after:absolute after:-inset-3"
              >
                contact us
              </a>
              .
            </>
          )}
        </p>
      )}
    </div>
  );
}

interface SubscribedNoticeProps extends TopProps {
  activeUntil: Date;
  onGoToSettings: () => void;
}

function SubscribedNotice({ top, activeUntil, onGoToSettings }: SubscribedNoticeProps) {
  return (
    <section className="flex flex-col gap-4 px-6">
      <h1 ref={top} tabIndex={-1} className="text-ui-xl outline-none">
        Your Subscription is active
      </h1>
      <p className="text-muted-foreground">
        It runs until {formatCalendarDate(activeUntil)}. You can't buy a 90-Day Thailand Pass while
        a Subscription is active.
      </p>
      <button
        type="button"
        onClick={onGoToSettings}
        className="flex min-h-15 items-center justify-center rounded-4xl bg-primary px-5 font-medium text-primary-foreground"
      >
        Back to Settings
      </button>
    </section>
  );
}

interface ResultSheetProps {
  open: boolean;
  title: string;
  action: string;
  note?: string;
  onDone: () => void;
  children: ReactNode;
}

function ResultSheet({ open, title, action, note, onDone, children }: ResultSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onDone();
      }}
    >
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="mx-auto w-full max-w-140 gap-0 rounded-t-3xl border-0 bg-popover pb-[max(20px,env(safe-area-inset-bottom,0px))] text-popover-foreground"
      >
        <div aria-hidden="true" className="flex justify-center pt-2">
          <div className="h-[5px] w-9 rounded-full bg-input" />
        </div>
        <div className="flex flex-col gap-4 px-6 pt-4">
          <SheetTitle className="text-ui-md font-medium text-popover-foreground">
            {title}
          </SheetTitle>
          <SheetDescription className="text-ui-md text-muted-foreground">
            {children}
          </SheetDescription>
          {note !== undefined && <p className="text-ui-sm text-muted-foreground">{note}</p>}
          <button
            type="button"
            onClick={onDone}
            className="flex min-h-14 w-full items-center justify-center rounded-full bg-primary px-6 text-ui-md font-medium text-primary-foreground"
          >
            {action}
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function useButtonJoinsPage(
  footer: RefObject<HTMLElement | null>,
  label: RefObject<HTMLElement | null>,
): boolean {
  const [joins, setJoins] = useState(false);

  useLayoutEffect(() => {
    const bar = footer.current;
    if (bar === null) return;
    const measure = () => {
      const header = bar.closest("main")?.querySelector("header");
      const bars =
        bar.getBoundingClientRect().height + (header?.getBoundingClientRect().height ?? 0);
      const lines = label.current?.getClientRects().length ?? 1;
      setJoins(lines > 1 || window.innerHeight - bars < window.innerHeight / 2);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [footer, label]);

  return joins;
}

function addPass(from: Date): Date {
  return new Date(from.getTime() + THAILAND_PASS_DAYS * MS_PER_DAY);
}
