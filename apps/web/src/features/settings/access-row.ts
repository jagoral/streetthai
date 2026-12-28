import type { LinkProps } from "@tanstack/react-router";
import { localDate } from "../../billing/pass-dates.ts";
import { passState } from "../../billing/pass-state.ts";
import {
  formatCalendarDate,
  remainingCalendarDays,
  type EntitlementView,
} from "../../billing/use-entitlement.ts";
import { PASS_PRICE } from "../paywall/offer.ts";
import { passName } from "../paywall/pass-name.ts";

export interface AccessRow {
  readonly to: NonNullable<LinkProps["to"]>;
  readonly title: string;
  readonly detail: string;
}

/** The row of Settings about the Learner's access, and where it leads. */
export function accessRow(access: EntitlementView, now: Date): AccessRow {
  const state = passState(access, now);
  const own = { to: "/settings/pass", title: passName } as const;
  switch (state.kind) {
    case "none":
      return { to: "/plans", title: "Free", detail: `See the ${passName}` };
    case "ended":
      return { to: "/plans", title: passName, detail: `Ended on ${localDate(state.endedAt)}` };
    case "free_days": {
      if (state.isCancelled) return { ...own, detail: `Open until ${localDate(state.endsAt)}` };
      const days = remainingCalendarDays(state.endsAt, now);
      return {
        ...own,
        title: "Free trial",
        detail: `${days} ${days === 1 ? "day" : "days"} left, then ${PASS_PRICE} a month`,
      };
    }
    case "paid":
      return {
        ...own,
        detail: `${state.isCancelled ? "Open until" : "Next payment on"} ${localDate(state.endsAt)}`,
      };
    case "payment_due":
      return { ...own, detail: "The payment is on its way" };
    case "needs_signal":
      return { ...own, detail: "Connect to the internet to check it" };
    case "refused":
      return { ...own, detail: "The payment did not go through" };
    case "old_pass": {
      const days = remainingCalendarDays(state.endsAt, now);
      return {
        ...own,
        detail: `${days} ${days === 1 ? "day" : "days"} left - until ${formatCalendarDate(state.endsAt)}`,
      };
    }
  }
}
