import { THAILAND_PASS_DAYS } from "@streetthai/entitlements/client";
import { Link, Navigate } from "@tanstack/react-router";
import { Suspense } from "react";
import type { Clock } from "../../billing/clock.ts";
import {
  accessDates,
  formatCalendarDate,
  remainingCalendarDays,
  useOfflineEntitlement,
} from "../../billing/use-entitlement.ts";
import { actionClassName } from "../../components/action-class.ts";
import { useStreetThaiDb, type DbConnection } from "../../db/use-street-thai-db.ts";
import { paddleBuyerPortalUrl } from "../../legal/refund.ts";
import type { FocusReturn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { DaysAhead } from "../paywall/days-ahead.tsx";
import { SettingsExternalRow, SettingsLegalRow } from "./settings-row.tsx";
import { SettingsScreen } from "./settings-screen.tsx";

export interface PassScreenProps {
  connection: DbConnection;
  clock: Clock;
  focusReturn: FocusReturn;
}

/**
 * The active Thailand Pass: the days left as marks of ten days, when it ends, and Extend. It
 * goes back to Settings when no Pass is active.
 */
export function PassScreen(props: PassScreenProps) {
  return (
    <Suspense fallback={<SettingsScreen slot="settings-pass">{null}</SettingsScreen>}>
      <Pass {...props} />
    </Suspense>
  );
}

function Pass({ connection, clock, focusReturn }: PassScreenProps) {
  const { db } = useStreetThaiDb(connection);
  const access = useOfflineEntitlement(db, clock);
  const { activeUntil } = accessDates(access);
  if (activeUntil === null || access.status !== "thailand_pass")
    return <Navigate to="/settings" replace />;
  const daysLeft = remainingCalendarDays(activeUntil, clock.now());

  return (
    <SettingsScreen
      slot="settings-pass"
      action={
        <Link
          to="/plans"
          ref={(element) => focusReturn.returnFocus("pass-extend", element)}
          onClick={() => focusReturn.opened("pass-extend")}
          className={cn(actionClassName, "bg-primary text-primary-foreground")}
        >
          Extend by {THAILAND_PASS_DAYS} days
        </Link>
      }
    >
      <h1 tabIndex={-1} className="pt-4 text-muted-foreground outline-none">
        Thailand Pass
      </h1>
      <p className="flex flex-wrap items-baseline gap-x-3 pt-2">
        <span className="text-ui-number">{daysLeft}</span>{" "}
        <span className="text-muted-foreground">{daysLeft === 1 ? "day" : "days"} left</span>
      </p>
      <div className="py-4">
        <DaysAhead daysLeft={daysLeft} extended={false} leftColor="ink" />
      </div>
      <p className="text-ui-lead">Until {formatCalendarDate(activeUntil)}</p>
      <p className="pt-1.5 text-muted-foreground">Your pass does not renew.</p>
      <div className="-mx-3 mt-auto pt-9">
        <SettingsExternalRow
          href={paddleBuyerPortalUrl}
          title="Receipts and invoices"
          detail="Opens Paddle"
        />
        <SettingsLegalRow page="refund" title="Refunds" />
      </div>
    </SettingsScreen>
  );
}
