import {
  MONTHLY_PASS_PRICE,
  type PaddleEnvironment,
  type PassPayment,
  type PassSubscription,
} from "@streetthai/entitlements";
import {
  parseGivenBack,
  parsePaddleRefusal,
  parseProductOfPrice,
  parseSubscription,
  parseSubscriptionPage,
  parseTransactionId,
  parseTransactions,
  type ListedSubscription,
} from "./parse/paddle-answers.ts";

/** What our server writes on a checkout. Paddle repeats it in each message. */
export interface CheckoutAgreement {
  readonly learnerId: string;
  /** Where the checkout was made, such as `staging`. Only that place may ever end the subscription. */
  readonly place: string;
  readonly art16mConsentedAt: string;
  readonly legalTextDate: string;
  readonly timeZone: string;
}

/** A subscription with its payments, read at one moment. */
export interface PaddleSight {
  readonly subscription: PassSubscription;
  readonly payments: readonly PassPayment[];
  readonly isCharging: boolean;
}

/** Paddle as our server uses it for the monthly Thailand Pass. */
export interface PaddleSubscriptions {
  /** Makes a checkout of the one price we have. Only the free days differ. Answers its transaction id. */
  createCheckout(agreement: CheckoutAgreement, freeDays: number): Promise<string>;
  read(subscriptionId: string): Promise<PaddleSight>;
  /** Every subscription that Paddle would still take money for. */
  listRunning(): Promise<readonly ListedSubscription[]>;
  /** Ends it at the end of the free days or of the paid month. */
  planEnd(subscriptionId: string): Promise<PassSubscription>;
  /** Takes a planned end back. */
  keep(subscriptionId: string): Promise<PassSubscription>;
  /** Ends it now, with its open payment. */
  end(subscriptionId: string): Promise<PassSubscription>;
  /** Asks Paddle to give a whole payment back. */
  giveBack(transactionId: string): Promise<void>;
  /** A transaction in which the Learner gives another card. */
  createCardChange(subscriptionId: string): Promise<string>;
}

export interface PaddleSubscriptionsOptions {
  readonly environment: PaddleEnvironment;
  readonly apiKey: string;
  /** Any price of the product that is sold. Its amount is never used. */
  readonly productPriceId: string;
  readonly fetch: (input: string, init: RequestInit) => Promise<Response>;
}

/** Paddle refused a request. Only its code is kept. */
export class PaddleRefusalError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number) {
    super(`Paddle refused with ${code} (HTTP ${status})`);
    this.name = "PaddleRefusalError";
    this.code = code;
    this.status = status;
  }
}

/** Whether Paddle refused only because a payment is less than 30 minutes away. */
export function isLockedBeforePayment(error: unknown): boolean {
  return error instanceof PaddleRefusalError && error.code === "subscription_locked_renewal";
}

export function createPaddleSubscriptions({
  environment,
  apiKey,
  productPriceId,
  fetch: send,
}: PaddleSubscriptionsOptions): PaddleSubscriptions {
  const base = paddleApiUrls[environment];

  async function ask(method: "GET" | "POST" | "PATCH", path: string, body?: object) {
    const response = await send(path.startsWith(`${base}/`) ? path : `${base}${path}`, {
      method,
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      signal: AbortSignal.timeout(paddleTimeoutMs),
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const answer: unknown = await response.json().catch(() => null);
    if (!response.ok) throw new PaddleRefusalError(parsePaddleRefusal(answer), response.status);
    return answer;
  }

  const cancel = async (subscriptionId: string, from: "next_billing_period" | "immediately") =>
    parseSubscription(
      await ask("POST", `/subscriptions/${subscriptionId}/cancel`, { effective_from: from }),
    );

  return {
    async createCheckout(agreement, freeDays) {
      const productId = parseProductOfPrice(await ask("GET", `/prices/${productPriceId}`));
      return parseTransactionId(
        await ask("POST", "/transactions", {
          items: [{ quantity: 1, price: monthlyPrice(productId, freeDays) }],
          custom_data: { ...agreement },
        }),
      );
    },

    async read(subscriptionId) {
      const [subscription, transactions, givenBack] = await Promise.all([
        ask("GET", `/subscriptions/${subscriptionId}`).then(parseSubscription),
        ask(
          "GET",
          `/transactions?subscription_id=${subscriptionId}&status=billed,paid,completed&${newestFirst}&per_page=30`,
        ).then(parseTransactions),
        ask(
          "GET",
          `/adjustments?subscription_id=${subscriptionId}&${newestFirst}&per_page=50`,
        ).then(parseGivenBack),
      ]);
      return {
        subscription,
        isCharging: transactions.some(({ isCharging }) => isCharging),
        payments: transactions.flatMap(({ transactionId, takenAt, periodStartsAt }) =>
          takenAt === null || periodStartsAt === null
            ? []
            : [
                {
                  transactionId,
                  takenAt,
                  periodStartsAt,
                  isGivenBack: givenBack.has(transactionId),
                },
              ],
        ),
      };
    },

    async listRunning() {
      const found: ListedSubscription[] = [];
      let path: string | null = "/subscriptions?status=trialing,active,past_due&per_page=200";
      while (path !== null) {
        const page = parseSubscriptionPage(await ask("GET", path));
        found.push(...page.subscriptions);
        path = page.next;
      }
      return found;
    },

    planEnd: (subscriptionId) => cancel(subscriptionId, "next_billing_period"),
    end: (subscriptionId) => cancel(subscriptionId, "immediately"),

    async keep(subscriptionId) {
      return parseSubscription(
        await ask("PATCH", `/subscriptions/${subscriptionId}`, { scheduled_change: null }),
      );
    },

    async giveBack(transactionId) {
      await ask("POST", "/adjustments", {
        action: "refund",
        type: "full",
        transaction_id: transactionId,
        reason: "Nobody owed this payment: it came after a cancel, or belongs to no account.",
      });
    },

    async createCardChange(subscriptionId) {
      return parseTransactionId(
        await ask("GET", `/subscriptions/${subscriptionId}/update-payment-method-transaction`),
      );
    },
  };
}

function monthlyPrice(productId: string, freeDays: number) {
  return {
    product_id: productId,
    name: "Thailand Pass",
    description: "Thailand Pass, monthly",
    unit_price: {
      amount: String(MONTHLY_PASS_PRICE.cents),
      currency_code: MONTHLY_PASS_PRICE.currency,
    },
    billing_cycle: { interval: "month", frequency: 1 },
    ...(freeDays > 0
      ? { trial_period: { interval: "day", frequency: freeDays, requires_payment_method: true } }
      : {}),
    tax_mode: "internal",
    quantity: { minimum: 1, maximum: 1 },
  };
}

const paddleApiUrls = {
  sandbox: "https://sandbox-api.paddle.com",
  production: "https://api.paddle.com",
} as const satisfies Record<PaddleEnvironment, string>;
const paddleTimeoutMs = 15_000;
/** One page is enough: only the newest payments can still be given back or open a month. */
const newestFirst = "order_by=id[DESC]";
