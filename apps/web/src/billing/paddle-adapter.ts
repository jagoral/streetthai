import type { CheckoutConfig } from "@streetthai/entitlements/client";

/**
 * Learner identity and EU Art. 16(m) waiver metadata forwarded in Paddle `custom_data`.
 */
export interface PaddleCustomData {
  readonly learnerId: string;
  readonly art16mConsentedAt: string;
  readonly legalTextDate: string;
}

/**
 * Checkout lifecycle events surfaced by `PaddleCheckoutAdapter`. After `checkout.payment_failed` the
 * Learner was not charged; after `checkout.error` nobody knows.
 */
export type PaddleCheckoutEvent =
  | { readonly type: "checkout.loaded" }
  | { readonly type: "checkout.completed"; readonly transactionId?: string }
  | { readonly type: "checkout.closed" }
  | { readonly type: "checkout.payment_failed" }
  | { readonly type: "checkout.error" };

/**
 * Parameters required to open a Paddle Billing v2 overlay checkout.
 */
export interface PaddleCheckoutOpenOptions {
  readonly config: CheckoutConfig;
  readonly priceId: string;
  readonly customerEmail: string;
  readonly customData: PaddleCustomData;
  readonly onEvent: (event: PaddleCheckoutEvent) => void;
  /** Aborts when the Learner leaves: Paddle does not open, and closes when it is open. */
  readonly signal: AbortSignal;
}

/**
 * Injectable checkout adapter so production uses Paddle.js v2 while tests inject deterministic fakes.
 */
export interface PaddleCheckoutAdapter {
  openCheckout(options: PaddleCheckoutOpenOptions): Promise<void>;
}

/**
 * Minimal Paddle.js v2 global shape consumed by `createBrowserPaddleAdapter`.
 */
export interface PaddleRawEvent {
  readonly name?: string;
  readonly data?: {
    readonly transaction_id?: string;
  };
}

export interface PaddleGlobal {
  readonly Environment?: {
    set(env: "sandbox" | "production"): void;
  };
  Initialize(options: {
    readonly token: string;
    readonly eventCallback?: (event: PaddleRawEvent) => void;
  }): void;
  readonly Checkout: {
    open(options: {
      readonly items: ReadonlyArray<{ readonly priceId: string; readonly quantity: number }>;
      readonly customer?: { readonly email: string };
      readonly customData?: PaddleCustomData;
    }): void;
    close(): void;
  };
}

/**
 * Options for `createBrowserPaddleAdapter`.
 */
export interface BrowserPaddleAdapterOptions {
  readonly loadGlobal?: () => Promise<PaddleGlobal>;
}

/**
 * Error raised when Paddle.js cannot be loaded in the browser.
 */
export class PaddleLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaddleLoadError";
  }
}

/**
 * Production Paddle.js v2 adapter: checks for an already-present `window.Paddle` (enabling
 * zero-network E2E fakes), otherwise lazily loads `cdn.paddle.com/paddle/v2/paddle.js` on checkout.
 */
export function createBrowserPaddleAdapter(
  options: BrowserPaddleAdapterOptions = {},
): PaddleCheckoutAdapter {
  const loadGlobal = options.loadGlobal ?? loadBrowserPaddleGlobal;
  let initializedKey: string | null = null;
  let activeListener: ((event: PaddleCheckoutEvent) => void) | null = null;

  return {
    async openCheckout({ config, priceId, customerEmail, customData, onEvent, signal }) {
      const paddle = await loadGlobal();
      if (signal.aborted) return;
      activeListener = onEvent;
      const nextKey = `${config.environment}:${config.clientToken}`;
      if (initializedKey !== nextKey) {
        if (config.environment === "sandbox") {
          paddle.Environment?.set("sandbox");
        }
        paddle.Initialize({
          token: config.clientToken,
          eventCallback: (raw) => {
            const mapped = mapPaddleEvent(raw);
            if (mapped !== null) {
              activeListener?.(mapped);
            }
          },
        });
        initializedKey = nextKey;
      }

      paddle.Checkout.open({
        items: [{ priceId, quantity: 1 }],
        customer: { email: customerEmail },
        customData,
      });
      signal.addEventListener("abort", () => paddle.Checkout.close(), { once: true });
    },
  };
}

const PADDLE_SCRIPT_SRC = "https://cdn.paddle.com/paddle/v2/paddle.js";

function mapPaddleEvent(raw: PaddleRawEvent): PaddleCheckoutEvent | null {
  switch (raw.name) {
    case "checkout.loaded":
      return { type: "checkout.loaded" };
    case "checkout.completed": {
      const transactionId = raw.data?.transaction_id;
      return transactionId === undefined
        ? { type: "checkout.completed" }
        : { type: "checkout.completed", transactionId };
    }
    case "checkout.closed":
      return { type: "checkout.closed" };
    case "checkout.payment.failed":
      return { type: "checkout.payment_failed" };
    case "checkout.error":
      return { type: "checkout.error" };
    default:
      return null;
  }
}

function readWindowPaddle(): PaddleGlobal | null {
  if (typeof window === "undefined") {
    return null;
  }
  const candidate: unknown = Reflect.get(window, "Paddle");
  if (!isPaddleGlobal(candidate)) {
    return null;
  }
  return candidate;
}

function isPaddleGlobal(value: unknown): value is PaddleGlobal {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const initialize: unknown = Reflect.get(value, "Initialize");
  const checkout: unknown = Reflect.get(value, "Checkout");
  return (
    typeof initialize === "function" &&
    typeof checkout === "object" &&
    checkout !== null &&
    typeof Reflect.get(checkout, "open") === "function"
  );
}

let pendingScriptLoad: Promise<PaddleGlobal> | null = null;

function loadBrowserPaddleGlobal(): Promise<PaddleGlobal> {
  const existing = readWindowPaddle();
  if (existing !== null) {
    return Promise.resolve(existing);
  }
  if (typeof document === "undefined") {
    return Promise.reject(new PaddleLoadError("Paddle checkout runs only in the browser."));
  }
  pendingScriptLoad ??= new Promise<PaddleGlobal>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = PADDLE_SCRIPT_SRC;
    script.async = true;
    script.addEventListener(
      "load",
      () => {
        const loaded = readWindowPaddle();
        if (loaded === null) {
          pendingScriptLoad = null;
          reject(new PaddleLoadError("Paddle checkout failed to initialize."));
          return;
        }
        resolve(loaded);
      },
      { once: true },
    );
    script.addEventListener(
      "error",
      () => {
        pendingScriptLoad = null;
        reject(new PaddleLoadError("Could not reach Paddle checkout. Check your connection."));
      },
      { once: true },
    );
    document.head.append(script);
  });
  return pendingScriptLoad;
}
