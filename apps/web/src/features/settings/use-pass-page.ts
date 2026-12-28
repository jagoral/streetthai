import type { EntitlementSnapshot } from "@streetthai/entitlements/client";
import { useEffect, useRef, useState } from "react";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import {
  changeEntitlementOnServer,
  pollEntitlementActivation,
  refreshEntitlementFromServer,
} from "../../billing/entitlement-sync.ts";
import { toBillingErrorCopy, type BillingErrorContext } from "../../billing/error-copy.ts";
import type { PaddleCheckoutAdapter } from "../../billing/paddle-adapter.ts";
import { passState, type PassState } from "../../billing/pass-state.ts";
import { useOfflineEntitlement } from "../../billing/use-entitlement.ts";
import { useStreetThaiDb, type DbConnection } from "../../db/use-street-thai-db.ts";
import { holdPayment, isPaying, PaymentOpenError } from "../../lib/payment-hold.ts";
import { PASS_PRICE } from "../paywall/offer.ts";
import { dayAndHour, passName } from "../paywall/paywall-words.tsx";
import { useCheckoutForm, type CheckoutFormControl } from "../paywall/use-checkout-form.ts";

export interface PassPageOptions {
  connection: DbConnection;
  billingApi: BillingApiClient;
  paddle: PaddleCheckoutAdapter;
  clock: Clock;
}

interface CardResult {
  readonly news?: string;
  readonly problem?: string;
}

/** What the Learner has asked for and the server has not answered yet. */
export type PassWish = "cancel" | "turn_on" | "card";

export interface PassPage {
  readonly state: PassState;
  readonly now: Date;
  readonly wish: PassWish | null;
  /** Whether Paddle's form for another card is open. */
  readonly isCardOpen: boolean;
  readonly card: Pick<CheckoutFormControl, "form" | "formFrame" | "leave">;
  /** Why the last wish did not come true. */
  readonly problem: string | null;
  /** How a change of card went. */
  readonly news: string | null;
  /** The state from which a cancel on this page ended the Pass at once, or `null` when none did. */
  readonly endedFrom: PassState["kind"] | null;
  /** Whether the server has not answered yet since the page opened, so a missing Pass may still turn up. */
  readonly isAsking: boolean;
  cancel(): void;
  turnOnAgain(): void;
  changeCard(): void;
}

/** The Learner's own Thailand Pass, and what they can do with it. */
export function usePassPage({ connection, billingApi, paddle, clock }: PassPageOptions): PassPage {
  const { db } = useStreetThaiDb(connection);
  const access = useOfflineEntitlement(db, clock);
  const { form, formFrame, showCard, leave } = useCheckoutForm(billingApi, paddle, clock);
  const [wish, setWish] = useState<PassWish | null>(null);
  const [isCardOpen, setIsCardOpen] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [news, setNews] = useState<string | null>(null);
  const [cancelledFrom, setCancelledFrom] = useState<PassState["kind"] | null>(null);
  const [isAsking, setIsAsking] = useState(true);
  const page = useRef<AbortController | null>(null);
  const now = clock.now();
  const state = passState(access, now);

  useEffect(() => {
    const { signal } = (page.current = new AbortController());
    void refreshEntitlementFromServer(billingApi, db, clock).then(() => {
      if (!signal.aborted) setIsAsking(false);
    });
    const refreshInView = () => {
      if (document.visibilityState === "visible") {
        void refreshEntitlementFromServer(billingApi, db, clock);
      }
    };
    document.addEventListener("visibilitychange", refreshInView, { signal });
    return () => page.current?.abort();
  }, [billingApi, db, clock]);

  useEffect(() => (isCardOpen ? holdPayment() : undefined), [isCardOpen]);

  function begin(next: PassWish) {
    setWish(next);
    setProblem(null);
    setNews(null);
  }

  async function change(
    next: "cancel" | "turn_on",
    context: BillingErrorContext,
    ask: () => Promise<EntitlementSnapshot>,
  ) {
    if (wish !== null) return;
    begin(next);
    if (next === "cancel") setCancelledFrom(state.kind);
    const answer = await changeEntitlementOnServer(ask, billingApi, db, clock);
    if (page.current?.signal.aborted === true) return;
    if (!answer.refreshed) {
      setCancelledFrom(null);
      setProblem(toBillingErrorCopy(answer.error, context));
    } else if (next === "turn_on") {
      setCancelledFrom(null);
      setNews(turnedOnWords(state));
    }
    setWish(null);
  }

  function finishCard(text: CardResult) {
    setIsCardOpen(false);
    setNews(text.news ?? null);
    setProblem(text.problem ?? null);
    setWish(null);
  }

  async function waitForMoney() {
    setIsCardOpen(false);
    setNews("Paddle has your new card and takes the payment now...");
    const signal = page.current?.signal;
    const result = await pollEntitlementActivation({
      billingApi,
      db,
      clock,
      target: { expectedStatus: "subscription", previousExpiresAt: null },
      ...(signal === undefined ? {} : { signal }),
    });
    if (result.kind === "aborted") return;
    finishCard({
      news:
        result.kind === "activated"
          ? `The payment of ${PASS_PRICE} went through, and everything is open again.`
          : "Paddle has your new card. Everything opens by itself as soon as the payment goes through, which can take a few minutes.",
    });
  }

  async function changeCard() {
    if (wish !== null || page.current === null) return;
    const session = billingApi.session.read();
    if (session === null) return;
    const { signal } = page.current;
    begin("card");
    if (await isPaying().catch(() => false)) {
      finishCard({ problem: toBillingErrorCopy(new PaymentOpenError(), "change-card") });
      return;
    }
    if (signal.aborted) return;
    setIsCardOpen(true);
    void showCard({
      email: session.email,
      isNewBuyer: false,
      makeCheckout: () => billingApi.changeCard(),
      signal,
      onEnd(end) {
        switch (end.kind) {
          case "completed":
          case "unclear":
            if (state.kind === "refused") void waitForMoney();
            else if (end.kind === "completed") {
              finishCard({
                news:
                  state.kind === "paid"
                    ? `Paddle has your new card. The next ${PASS_PRICE} is taken from it on ${dayAndHour(state.endsAt)}.`
                    : "Paddle has your new card. The next payment is taken from it.",
              });
            } else {
              finishCard({
                problem:
                  "We could not see whether Paddle has your new card. You can give it once more.",
              });
            }
            return;
          case "declined":
            finishCard({ problem: "The new card did not work. You can also use another one." });
            return;
          case "left":
            finishCard({});
            return;
          case "problem":
            finishCard({ problem: toBillingErrorCopy(end.error, "change-card") });
        }
      },
    });
  }

  return {
    state,
    now,
    wish,
    isCardOpen,
    card: { form, formFrame, leave },
    problem,
    news,
    endedFrom: state.kind === "ended" ? cancelledFrom : null,
    isAsking,
    cancel: () => void change("cancel", "cancel-pass", () => billingApi.cancelPass()),
    turnOnAgain: () => void change("turn_on", "turn-pass-on", () => billingApi.turnPassOnAgain()),
    changeCard: () => void changeCard(),
  };
}

/** What the page says after "Turn it on again". The end of the free days or of the month did not change. */
function turnedOnWords(state: PassState): string {
  if (state.kind !== "free_days" && state.kind !== "paid") return `Your ${passName} is on again.`;
  const which = state.kind === "free_days" ? "first" : "next";
  return `Your ${passName} is on again. The ${which} ${PASS_PRICE} is taken on ${dayAndHour(state.endsAt)}.`;
}
