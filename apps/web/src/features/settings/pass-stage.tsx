import { THAILAND_PASS_DAYS } from "@streetthai/entitlements/client";
import { Link, Navigate } from "@tanstack/react-router";
import { accessDates, useOfflineEntitlement } from "../../billing/use-entitlement.ts";
import { useStreetThaiDb } from "../../db/use-street-thai-db.ts";
import { paddleBuyerPortalUrl } from "../../legal/refund.ts";
import type { FocusReturn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { PassDays } from "../paywall/pass-days.tsx";
import { StageGap, forWindow } from "../paywall/stage-parts.tsx";
import { SettingsDesktop, type SettingsListProps } from "./settings-desktop.tsx";
import { ExternalCard, LegalCard, WaysOn, settingsButtonClassName } from "./settings-stage.tsx";

export interface PassStageProps extends SettingsListProps {
  focusReturn: FocusReturn;
}

/**
 * The active Thailand Pass on a desktop: the days left as a number and as marks of ten days, when it
 * ends, and Extend. It goes back to Settings when no Pass is active.
 */
export function PassStage({ focusReturn, ...list }: PassStageProps) {
  return (
    <SettingsDesktop open="pass" {...list}>
      <Pass focusReturn={focusReturn} {...list} />
    </SettingsDesktop>
  );
}

function Pass({ connection, clock, focusReturn }: PassStageProps) {
  const { db } = useStreetThaiDb(connection);
  const access = useOfflineEntitlement(db, clock);
  const window = useStageWindow();
  const { activeUntil } = accessDates(access);
  if (activeUntil === null || access.status !== "thailand_pass")
    return <Navigate to="/settings" replace />;

  return (
    <PassDays title="Thailand Pass" activeUntil={activeUntil} now={clock.now()} isTight>
      <Link
        to="/plans"
        ref={(element) => focusReturn.returnFocus("pass-extend", element)}
        onClick={() => focusReturn.opened("pass-extend")}
        className={cn(
          settingsButtonClassName,
          "h-16 self-start bg-primary text-ui-lead-lg text-primary-foreground",
        )}
      >
        Extend by {THAILAND_PASS_DAYS} days
      </Link>
      <StageGap size={forWindow(window, [32, 40, 48, 56]) * (window.height < 700 ? 0.7 : 1)} />
      <WaysOn>
        <ExternalCard
          href={paddleBuyerPortalUrl}
          title="Receipts and invoices"
          detail="Opens Paddle"
        />
        <LegalCard page="refund" title="Refunds" />
      </WaysOn>
    </PassDays>
  );
}
