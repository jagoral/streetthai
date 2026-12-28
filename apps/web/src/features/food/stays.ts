import type { OrderChange } from "@streetthai/content";

export type NamedChange = Pick<OrderChange, "id" | "name">;

export interface Said {
  /** The changes that the dish has a sentence for. */
  readonly changes: readonly NamedChange[];
  readonly chosen: readonly NamedChange[];
}

export interface Stays {
  readonly says: string;
  /** Whether it says that a wish is missing here. That stands out from the rest of the page. */
  readonly isMissing: boolean;
}
