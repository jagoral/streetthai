import type { CheckoutConfig } from "@streetthai/entitlements/client";
import type { PaintedTheme } from "../components/theme-provider.tsx";
import { readCheckoutTotals, type CheckoutTotals, type PaddleMoney } from "./checkout-totals.ts";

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
  | { readonly type: "checkout.totals"; readonly totals: CheckoutTotals }
  /** A payment runs, in the form or, as with PayPal, in a window of its own. */
  | { readonly type: "checkout.payment_started"; readonly inOwnWindow: boolean }
  /** The Learner is back at the form, as after cancelling the bank's check. The payment may still run. */
  | { readonly type: "checkout.form_returned" }
  /** No payment runs any more, because the Learner dismissed it or chose another method. */
  | { readonly type: "checkout.payment_stopped" }
  | { readonly type: "checkout.payment_failed" }
  | { readonly type: "checkout.completed"; readonly transactionId?: string }
  | { readonly type: "checkout.closed" }
  | { readonly type: "checkout.error" };

/**
 * Parameters required to open Paddle Billing's one-page form inside the page.
 */
export interface PaddleCheckoutOpenOptions {
  readonly config: CheckoutConfig;
  readonly priceId: string;
  readonly customerEmail: string;
  readonly customData: PaddleCustomData;
  /** The empty element that Paddle fills with its form, once it is in the page. */
  readonly frame: Promise<HTMLElement>;
  /** The form keeps the theme it opened with. */
  readonly theme: PaintedTheme;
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
 * Minimal Paddle.js v2 event shape consumed by `createBrowserPaddleAdapter`. An event about the size of
 * the form has a `type` instead of a `name`.
 */
export interface PaddleRawEvent {
  readonly name?: string;
  readonly type?: string;
  readonly height?: number;
  readonly data?: PaddleMoney & {
    readonly transaction_id?: string;
    readonly payment?: { readonly method_details?: { readonly type?: string } };
  };
}

/**
 * Minimal Paddle.js v2 global shape consumed by `createBrowserPaddleAdapter`.
 */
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
      readonly settings: PaddleFormSettings;
    }): void;
    close(): void;
  };
}

/** The Paddle.js settings that put its one-page form into an element of ours. */
export interface PaddleFormSettings {
  readonly displayMode: "inline";
  readonly variant: "one-page";
  readonly theme: PaintedTheme;
  /** A class name. */
  readonly frameTarget: string;
  readonly frameInitialHeight: number;
  readonly frameStyle: string;
  readonly allowLogout: boolean;
  readonly showAddDiscounts: boolean;
  readonly showAddTaxId: boolean;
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
  let activeListener: ((event: PaddleRawEvent) => void) | null = null;

  return {
    async openCheckout({
      config,
      priceId,
      customerEmail,
      customData,
      frame,
      theme,
      onEvent,
      signal,
    }) {
      const [paddle, target] = await Promise.all([loadGlobal(), frame]);
      if (signal.aborted) return;
      const read = createEventReader();
      activeListener = (raw) => {
        if (raw.name === "checkout.loaded") nameForm(target);
        for (const event of read(raw)) onEvent(event);
      };
      const nextKey = `${config.environment}:${config.clientToken}`;
      if (initializedKey !== nextKey) {
        if (config.environment === "sandbox") {
          paddle.Environment?.set("sandbox");
        }
        paddle.Initialize({
          token: config.clientToken,
          eventCallback: (raw) => activeListener?.(raw),
        });
        initializedKey = nextKey;
      }

      target.classList.add(frameTarget);
      paddle.Checkout.open({
        items: [{ priceId, quantity: 1 }],
        customer: { email: customerEmail },
        customData,
        settings: {
          displayMode: "inline",
          variant: "one-page",
          theme,
          frameTarget,
          frameInitialHeight: 450,
          frameStyle: "width:100%;min-width:286px;background:transparent;border:none",
          allowLogout: false,
          showAddDiscounts: false,
          showAddTaxId: false,
        },
      });
      signal.addEventListener("abort", () => paddle.Checkout.close(), { once: true });
    },
  };
}

const PADDLE_SCRIPT_SRC = "https://cdn.paddle.com/paddle/v2/paddle.js";

const frameTarget = "paddle-form";

function nameForm(target: HTMLElement): void {
  target.querySelector("iframe")?.setAttribute("title", "Payment form by Paddle");
}

// PLATFORM: Paddle.js v2 sends no event when the Learner cancels the bank's check, for which the form
// grew, so the size events tell it.
function createEventReader(): (raw: PaddleRawEvent) => readonly PaddleCheckoutEvent[] {
  let formHeight = 0;
  let isPaying = false;
  let hasGrown = false;

  return (raw) => {
    if (raw.type === "checkout.ping.size" && raw.height !== undefined) {
      if (!isPaying) formHeight = raw.height;
      const isBack = isPaying && hasGrown && raw.height <= formHeight;
      hasGrown = isPaying && raw.height > formHeight;
      return isBack ? [{ type: "checkout.form_returned" }] : [];
    }
    const totals = raw.data === undefined ? null : readCheckoutTotals(raw.data);
    const event = mapPaddleEvent(raw);
    if (event?.type.startsWith("checkout.payment_") === true) {
      isPaying = event.type === "checkout.payment_started";
      hasGrown = false;
    }
    return [
      ...(totals === null ? [] : [{ type: "checkout.totals", totals } as const]),
      ...(event === null ? [] : [event]),
    ];
  };
}

function mapPaddleEvent(raw: PaddleRawEvent): PaddleCheckoutEvent | null {
  switch (raw.name) {
    case "checkout.loaded":
      return { type: "checkout.loaded" };
    case "checkout.payment.initiated":
      return {
        type: "checkout.payment_started",
        inOwnWindow: raw.data?.payment?.method_details?.type !== "card",
      };
    case "checkout.payment.selected":
    case "checkout.payment.dismissed":
      return { type: "checkout.payment_stopped" };
    case "checkout.payment.failed":
      return { type: "checkout.payment_failed" };
    case "checkout.completed": {
      const transactionId = raw.data?.transaction_id;
      return transactionId === undefined
        ? { type: "checkout.completed" }
        : { type: "checkout.completed", transactionId };
    }
    case "checkout.closed":
      return { type: "checkout.closed" };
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
