import { useShownInHistory } from "../../lib/shown-in-history.ts";

export interface Saying {
  /** Whether the pages on which somebody learns to say the order are open. */
  readonly isOpen: boolean;
  readonly open: () => void;
  readonly close: () => void;
  /** The name for Show the vendor in the history. Over these pages it has its own, so that closing it leads back to them. */
  readonly vendorStep: string;
}

/** Keeps the pages for learning an order open under Show the vendor. The browser's Back closes one after the other. */
export function useSaying(): Saying {
  const saying = useShownInHistory("say-it");
  const vendor = useShownInHistory(vendorOverSaying);
  const isOpen = saying.open || vendor.open;
  return {
    isOpen,
    open: () => saying.onOpenChange(true),
    close: () => saying.onOpenChange(false),
    vendorStep: isOpen ? vendorOverSaying : "vendor",
  };
}

const vendorOverSaying = "say-it-vendor";
