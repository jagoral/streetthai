/** What Paddle says about the money of the open checkout, in the words the Paywall shows. */
export interface CheckoutTotals {
  readonly total: string;
  readonly tax: CheckoutTax;
}

/**
 * The tax inside the price. It is `unknown` until Paddle knows where the Learner lives, which in the
 * United States and Canada takes a postal code.
 */
export type CheckoutTax =
  | { readonly kind: "unknown" | "none" }
  | {
      readonly kind: "known";
      readonly name: string;
      readonly amount: string;
      readonly beforeTax: string;
    };

/** The part of a Paddle.js event that holds the money and the address. */
export interface PaddleMoney {
  readonly currency_code?: string;
  readonly totals?: {
    readonly subtotal: number;
    readonly tax: number;
    readonly total: number;
  };
  readonly customer?: {
    readonly address?: {
      readonly country_code?: string;
      readonly postal_code?: string;
    } | null;
  };
}

export function readCheckoutTotals(data: PaddleMoney): CheckoutTotals | null {
  const { totals, currency_code: currency } = data;
  if (totals === undefined || currency === undefined) return null;
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency });
  const { country_code: country, postal_code: postalCode } = data.customer?.address ?? {};
  return { total: money.format(totals.total), tax: readTax() };

  function readTax(): CheckoutTax {
    if (country === undefined || country === "") return { kind: "unknown" };
    if (totals === undefined || totals.tax === 0) {
      const waits = taxedByPostalCode.has(country) && (postalCode ?? "") === "";
      return { kind: waits ? "unknown" : "none" };
    }
    return {
      kind: "known",
      name: vatCountries.has(country) ? "VAT" : "tax",
      amount: money.format(totals.tax),
      beforeTax: money.format(totals.subtotal),
    };
  }
}

const taxedByPostalCode = new Set(["US", "CA"]);

const vatCountries = new Set(
  "AE AT BE BG CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT KR LT LU LV MT NL NO PH PL PT RO SA SE SI SK TH TR ZA".split(
    " ",
  ),
);
