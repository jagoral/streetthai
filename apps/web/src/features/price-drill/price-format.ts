/** An amount as a price tag, such as the baht sign and 1,200. */
export function formatBaht(amount: number): string {
  return bahtFormat.format(amount);
}

export interface BahtParts {
  readonly sign: string;
  readonly number: string;
}

/** The sign and the number of a price tag apart, for a screen that sets them in two weights. */
export function bahtParts(amount: number): BahtParts {
  const parts = bahtFormat.formatToParts(amount);
  const join = (isSign: boolean) =>
    parts
      .filter(({ type }) => (type === "currency") === isSign)
      .map(({ value }) => value)
      .join("");
  return { sign: join(true), number: join(false) };
}

const bahtFormat = new Intl.NumberFormat("en", {
  style: "currency",
  currency: "THB",
  currencyDisplay: "narrowSymbol",
  maximumFractionDigits: 0,
});
