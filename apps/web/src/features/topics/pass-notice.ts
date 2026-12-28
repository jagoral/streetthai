import type { LinkProps } from "@tanstack/react-router";
import type { ListAccess } from "../../billing/last-access.ts";
import { formatCalendarDate } from "../../billing/use-entitlement.ts";

/** Why things are locked for a Learner who had the Thailand Pass, over the list of Topics. */
export interface PassNotice {
  readonly text: string;
  /** Whether the Learner has to do something about a payment. */
  readonly isWarning: boolean;
  readonly action: string;
  readonly to: NonNullable<LinkProps["to"]>;
}

export function passNotice(access: ListAccess | undefined): PassNotice | null {
  if (access === undefined || access.hasPaidAccess) return null;
  if (access.pass?.phase === "payment_refused") {
    return {
      text: "Your last payment did not go through. Everything with a lock is closed until it is paid.",
      isWarning: true,
      action: "See what to do",
      to: "/settings/pass",
    };
  }
  return access.passEndedAt === null
    ? null
    : {
        text: `Your Thailand Pass ended on ${formatCalendarDate(access.passEndedAt)}`,
        isWarning: false,
        action: "Get it again",
        to: "/plans",
      };
}
