import type { PhraseCard, TopicSummary } from "@streetthai/content";
import type { StreetThaiDb } from "@streetthai/db";
import {
  canExtendThailandPass,
  MAX_BANKED_PASS_DAYS,
  THAILAND_PASS_DAYS,
} from "@streetthai/entitlements/client";
import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type RefObject,
} from "react";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import {
  refreshEntitlementFromServer,
  type EntitlementRefreshResult,
} from "../../billing/entitlement-sync.ts";
import type { PaddleCheckoutAdapter } from "../../billing/paddle-adapter.ts";
import type { PaymentNotes } from "../../billing/payment-note.ts";
import type { LearnerSession } from "../../billing/session-store.ts";
import {
  accessDates,
  useLearnerSession,
  useOfflineEntitlement,
  type EntitlementView,
} from "../../billing/use-entitlement.ts";
import { useStreetThaiDb, type DbConnection } from "../../db/use-street-thai-db.ts";
import { holdPayment } from "../../lib/payment-hold.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import type { SignInReason } from "../account/sign-in-sheet.tsx";
import { PASS_PRICE } from "./offer.ts";
import { activatingLabel, checkingLabel } from "./paywall-words.tsx";
import {
  usePassCheckout,
  type CheckoutMessage,
  type CheckoutPhase,
  type PassCheckout,
} from "./use-pass-checkout.ts";

export interface PaywallOptions {
  readonly connection: DbConnection;
  readonly billingApi: BillingApiClient;
  readonly paddle: PaddleCheckoutAdapter;
  readonly payments: PaymentNotes;
  readonly clock: Clock;
  /** The locked phrase that led here. */
  readonly phrase?: PhraseCard | undefined;
  /** The locked Topic that led here, or the one of `phrase`. */
  readonly topic?: TopicSummary | undefined;
  readonly onClose: () => void;
  /** Opens the phrase or the Topic that led here, once the Learner has access to it. */
  readonly onOpenLead: () => void;
  readonly onGoToSettings: () => void;
  /**
   * Shows the new Pass, which on a desktop is where the Settings list leads. After an extension the
   * Paywall closes instead, because only the Pass page leads to one.
   */
  readonly onSeePass: () => void;
}

/** The Paywall's state and what a Learner can do on it, shared by the phone and the desktop. */
export interface Paywall {
  readonly db: StreetThaiDb;
  readonly session: LearnerSession | null;
  readonly phase: CheckoutPhase;
  readonly message: CheckoutMessage | null;
  /** The popup with Paddle's form, open during the phase `paying`. */
  readonly checkout: Pick<PassCheckout, "form" | "formFrame" | "close">;
  readonly now: Date;
  /** The access the offer was made for. While a payment runs it stays as it was. */
  readonly access: EntitlementView;
  readonly activeUntil: Date | null;
  readonly endedAt: Date | null;
  readonly isBusy: boolean;
  /** When the active Subscription ends, or `null` without one. */
  readonly subscribedUntil: Date | null;
  readonly canExtend: boolean;
  /** Whether another 90 days would pass the maximum. */
  readonly isFull: boolean;
  /** Whether the last payment added days to an active Pass. */
  readonly isExtending: boolean;
  /** Whether what led here is already open to the Learner, so the Paywall is about to leave. */
  readonly opensLead: boolean;
  readonly buttonLabel: string;
  readonly consentedAt: string | null;
  readonly tickMissing: boolean;
  readonly hintId: string;
  readonly signIn: SignInReason | null;
  readonly consentBox: RefObject<HTMLInputElement | null>;
  readonly hint: RefObject<HTMLParagraphElement | null>;
  readonly buyButton: RefObject<HTMLButtonElement | null>;
  /** The button that opened the sign-in, which gets the focus back. */
  readonly signInOpener: RefObject<HTMLButtonElement | null>;
  consent(isTicked: boolean): void;
  buy(): void;
  restore(event: MouseEvent<HTMLButtonElement>): void;
  closeSignIn(): void;
  finishSignIn(buyer: LearnerSession, answer: EntitlementRefreshResult): void;
  /** Leaves the news that the Pass is on. */
  done(): void;
}

export function usePaywall({
  connection,
  billingApi,
  paddle,
  payments,
  clock,
  phrase,
  topic,
  onClose,
  onOpenLead,
  onSeePass,
}: PaywallOptions): Paywall {
  const { db } = useStreetThaiDb(connection);
  const session = useLearnerSession(billingApi.session);
  const cached = useOfflineEntitlement(db, clock);
  const isDesktop = useIsDesktop();
  const checkout = usePassCheckout({ db, billingApi, paddle, payments, clock });
  const { phase, message, start, fail } = checkout;

  const [soldOn, setSoldOn] = useState<EntitlementView | null>(null);
  const [consentedAt, setConsentedAt] = useState<string | null>(null);
  const [tickMissing, setTickMissing] = useState(false);
  const [signIn, setSignIn] = useState<SignInReason | null>(null);
  const buyAfterSignIn = useRef(false);

  const consentBox = useRef<HTMLInputElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const buyButton = useRef<HTMLButtonElement>(null);
  const signInOpener = useRef<HTMLButtonElement>(null);
  const hintId = useId();

  const isBusy =
    phase.kind === "opening" ||
    phase.kind === "paying" ||
    phase.kind === "checking" ||
    phase.kind === "activating";
  useEffect(() => (isBusy ? holdPayment() : undefined), [isBusy]);
  const isIdle = phase.kind === "idle";
  const access = isIdle || soldOn === null ? cached : soldOn;
  const now = clock.now();
  const isExtending = soldOn !== null && accessDates(soldOn).activeUntil !== null;
  const { activeUntil, endedAt } = accessDates(access);
  const subscribedUntil = access.status === "subscription" ? activeUntil : null;
  const canExtend = activeUntil !== null && canExtendThailandPass(activeUntil, now);
  const isFull = activeUntil !== null && !canExtend;
  const hasLead = phrase !== undefined || topic !== undefined;
  const opensLead = hasLead && isIdle && cached.hasPaidAccess;

  useEffect(() => {
    void refreshEntitlementFromServer(billingApi, db, clock);
  }, [billingApi, db, clock]);

  const openLead = useEffectEvent(onOpenLead);
  useEffect(() => {
    if (opensLead) openLead();
  }, [opensLead]);

  useEffect(() => {
    if (!tickMissing) return;
    consentBox.current?.focus({ preventScroll: true });
    hint.current?.scrollIntoView({ block: "nearest" });
  }, [tickMissing]);

  function leaveWithPass() {
    if (isDesktop && !isExtending) onSeePass();
    else onClose();
  }

  function handleAccessFound() {
    if (!hasLead) leaveWithPass();
  }

  function startCheckout(buyer: LearnerSession, answer?: EntitlementRefreshResult) {
    if (consentedAt === null) return;
    setSoldOn(cached);
    void start({
      session: buyer,
      consentedAt,
      shownExpiresAt: activeUntil,
      ...(answer === undefined ? {} : { access: answer }),
      onAccessFound: handleAccessFound,
      onUnclear: () => setConsentedAt(null),
    });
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
      ? activatingLabel
      : phase.kind === "checking"
        ? checkingLabel
        : phase.kind === "opening"
          ? "Opening checkout..."
          : buyWords;

  return {
    db,
    session,
    phase,
    message,
    checkout,
    now,
    access,
    activeUntil,
    endedAt,
    isBusy,
    subscribedUntil,
    canExtend,
    isFull,
    isExtending,
    opensLead,
    buttonLabel,
    consentedAt,
    tickMissing,
    hintId,
    signIn,
    consentBox,
    hint,
    buyButton,
    signInOpener,
    consent(isTicked) {
      setConsentedAt(isTicked ? clock.now().toISOString() : null);
      setTickMissing(false);
    },
    buy() {
      if (isBusy || isFull) return;
      if (consentedAt === null) {
        setTickMissing(true);
        consentBox.current?.focus({ preventScroll: true });
        return;
      }
      if (session === null) {
        buyAfterSignIn.current = true;
        signInOpener.current = buyButton.current;
        setSignIn("paywall");
        return;
      }
      startCheckout(session);
    },
    restore({ currentTarget }) {
      signInOpener.current = currentTarget;
      setSignIn("restore");
    },
    closeSignIn() {
      setSignIn(null);
      buyAfterSignIn.current = false;
    },
    finishSignIn(buyer, answer) {
      const wantsToBuy = buyAfterSignIn.current;
      buyAfterSignIn.current = false;
      if (wantsToBuy) {
        startCheckout(buyer, answer);
      } else if (!answer.refreshed) {
        fail(answer.error);
      } else if (answer.snapshot.status !== "free") {
        handleAccessFound();
      }
    },
    done() {
      if (hasLead) onOpenLead();
      else leaveWithPass();
    },
  };
}
