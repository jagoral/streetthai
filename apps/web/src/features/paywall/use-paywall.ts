import type { PhraseCard, TopicSummary } from "@streetthai/content";
import type { StreetThaiDb } from "@streetthai/db";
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
import { hasPass, passState } from "../../billing/pass-state.ts";
import type { PaymentNotes } from "../../billing/payment-note.ts";
import type { LearnerSession } from "../../billing/session-store.ts";
import {
  useLearnerSession,
  useOfflineEntitlement,
  type EntitlementView,
} from "../../billing/use-entitlement.ts";
import { useStreetThaiDb, type DbConnection } from "../../db/use-street-thai-db.ts";
import { holdPayment } from "../../lib/payment-hold.ts";
import type { SignInReason } from "../account/sign-in-sheet.tsx";
import { offeredFreeDays } from "./offer.ts";
import {
  activatingLabel,
  buyLabel,
  checkingLabel,
  passOffer,
  type PassOffer,
} from "./paywall-words.tsx";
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
  /** Opens the phrase or the Topic that led here, once the Learner has access to it. */
  readonly onOpenLead: () => void;
  /** Shows the page of the Learner's own Pass in Settings. */
  readonly onSeePass: () => void;
}

/** The tick that waives the right of withdrawal. Each checkout asks for a new one. */
export interface Consent {
  readonly isGiven: boolean;
  /** Whether the Learner wanted to go on without it. */
  readonly isMissing: boolean;
  readonly hintId: string;
  set(isGiven: boolean): void;
  miss(): void;
}

/** The Paywall's state and what a Learner can do on it, shared by the phone and the desktop. */
export interface Paywall {
  readonly db: StreetThaiDb;
  readonly session: LearnerSession | null;
  readonly phase: CheckoutPhase;
  readonly message: CheckoutMessage | null;
  readonly checkout: Pick<PassCheckout, "form" | "formFrame" | "goOn" | "close">;
  readonly now: Date;
  /** The access the offer was made for. While a payment runs it stays as it was. */
  readonly access: EntitlementView;
  readonly offer: PassOffer;
  readonly endedAt: Date | null;
  /** Whether the account had only a Pass without free days. */
  readonly hadNoFreeDays: boolean;
  readonly isBusy: boolean;
  /** Whether the account has a Pass already, so that the Paywall is about to leave. */
  readonly isLeaving: boolean;
  readonly buttonLabel: string;
  readonly consent: Consent;
  readonly signIn: SignInReason | null;
  readonly buyButton: RefObject<HTMLButtonElement | null>;
  /** The button that opened the sign-in, which gets the focus back. */
  readonly signInOpener: RefObject<HTMLButtonElement | null>;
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
  onOpenLead,
  onSeePass,
}: PaywallOptions): Paywall {
  const { db } = useStreetThaiDb(connection);
  const session = useLearnerSession(billingApi.session);
  const cached = useOfflineEntitlement(db, clock);
  const checkout = usePassCheckout({ db, billingApi, paddle, payments, clock });
  const { phase, message, start, fail } = checkout;

  const [soldOn, setSoldOn] = useState<EntitlementView | null>(null);
  const [isGiven, setIsGiven] = useState(false);
  const [isMissing, setIsMissing] = useState(false);
  const [signIn, setSignIn] = useState<SignInReason | null>(null);
  const freeDaysWanted = useRef<number | null>(null);
  const buyButton = useRef<HTMLButtonElement>(null);
  const signInOpener = useRef<HTMLButtonElement>(null);
  const hintId = useId();

  const isIdle = phase.kind === "idle";
  const isBusy = !isIdle && phase.kind !== "activated" && phase.kind !== "timed_out";
  useEffect(() => (isBusy ? holdPayment() : undefined), [isBusy]);
  const access = isIdle || soldOn === null ? cached : soldOn;
  const now = clock.now();
  const state = passState(access, now);
  const offer = passOffer(offeredFreeDays(access.freeDays), now);
  const hasLead = phrase !== undefined || topic !== undefined;
  const isLeaving = isIdle && hasPass(passState(cached, now));
  const opensLead = isLeaving && hasLead && cached.hasPaidAccess;

  useEffect(() => {
    void refreshEntitlementFromServer(billingApi, db, clock);
  }, [billingApi, db, clock]);

  const leave = useEffectEvent(() => (opensLead ? onOpenLead() : onSeePass()));
  useEffect(() => {
    if (isLeaving) leave();
  }, [isLeaving]);

  function startCheckout(
    buyer: LearnerSession,
    shownFreeDays: number,
    answer?: EntitlementRefreshResult,
  ) {
    setSoldOn(cached);
    setIsGiven(false);
    setIsMissing(false);
    void start({
      session: buyer,
      shownFreeDays,
      ...(answer === undefined ? {} : { access: answer }),
    });
  }

  const buttonLabel =
    phase.kind === "activating" || phase.kind === "timed_out"
      ? activatingLabel(offer)
      : phase.kind === "checking"
        ? checkingLabel
        : phase.kind === "opening"
          ? "One moment..."
          : buyLabel(offer);

  return {
    db,
    session,
    phase,
    message,
    checkout,
    now,
    access,
    offer,
    endedAt: state.kind === "ended" ? state.endedAt : null,
    hadNoFreeDays: access.pass === null,
    isBusy,
    isLeaving,
    buttonLabel,
    consent: {
      isGiven,
      isMissing,
      hintId,
      set(nextGiven) {
        setIsGiven(nextGiven);
        setIsMissing(false);
      },
      miss: () => setIsMissing(true),
    },
    signIn,
    buyButton,
    signInOpener,
    buy() {
      if (isBusy) return;
      if (session === null) {
        freeDaysWanted.current = offer.freeDays;
        signInOpener.current = buyButton.current;
        setSignIn("paywall");
        return;
      }
      startCheckout(session, offer.freeDays);
    },
    restore({ currentTarget }) {
      signInOpener.current = currentTarget;
      setSignIn("restore");
    },
    closeSignIn() {
      setSignIn(null);
      freeDaysWanted.current = null;
    },
    finishSignIn(buyer, answer) {
      const wanted = freeDaysWanted.current;
      freeDaysWanted.current = null;
      if (wanted !== null) startCheckout(buyer, wanted, answer);
      else if (!answer.refreshed) fail(answer.error);
    },
    done() {
      if (hasLead) onOpenLead();
      else onSeePass();
    },
  };
}
