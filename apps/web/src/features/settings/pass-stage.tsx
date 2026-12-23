import { THAILAND_PASS_DAYS } from "@streetthai/entitlements/client";
import { Link, Navigate } from "@tanstack/react-router";
import {
  accessDates,
  formatCalendarDate,
  remainingCalendarDays,
  useOfflineEntitlement,
} from "../../billing/use-entitlement.ts";
import { useStreetThaiDb } from "../../db/use-street-thai-db.ts";
import { paddleBuyerPortalUrl } from "../../legal/refund.ts";
import type { FocusReturn } from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { stageWidth } from "../../stage/stage-frame.tsx";
import { useStageWindow, type StageWindow } from "../../stage/stage-window.ts";
import { DayLine } from "../paywall/day-line.tsx";
import { SettingsDesktop, type SettingsListProps } from "./settings-desktop.tsx";
import {
  ExternalCard,
  LegalCard,
  SettingsTitle,
  WaysOn,
  settingsButtonClassName,
  settingsTextClassName,
} from "./settings-stage.tsx";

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
  const space = passSpace(window);
  const { activeUntil } = accessDates(access);
  if (activeUntil === null || access.status !== "thailand_pass")
    return <Navigate to="/settings" replace />;
  const daysLeft = remainingCalendarDays(activeUntil, clock.now());

  return (
    <>
      <SettingsTitle>Thailand Pass</SettingsTitle>
      <p
        className="flex shrink-0 items-baseline"
        style={{
          marginTop: rem(space.overNumber),
          marginLeft: rem(-space.number * 0.05),
          columnGap: rem(space.number * 0.1),
        }}
      >
        <span
          className="font-medium tracking-[-0.05em]"
          style={{ fontSize: rem(space.number), lineHeight: 0.86 }}
        >
          {daysLeft}
        </span>{" "}
        <span
          className="tracking-[-0.02em] text-muted-foreground"
          style={{ fontSize: rem(space.label), lineHeight: 1.2 }}
        >
          {daysLeft === 1 ? "day" : "days"} left
        </span>
      </p>
      <div
        className="flex shrink-0"
        style={{ paddingTop: rem(space.overLine), paddingBottom: rem(space.underLine) }}
      >
        <DayLine days={daysLeft} width={stageWidth(window)} mark={window.width >= 1800 ? 30 : 22} />
      </div>
      <p className="text-ui-xl">Until {formatCalendarDate(activeUntil)}</p>
      <p className={cn(settingsTextClassName, "pt-0.5 text-muted-foreground")}>
        Your pass does not renew.
      </p>
      <Link
        to="/plans"
        ref={(element) => focusReturn.returnFocus("pass-extend", element)}
        onClick={() => focusReturn.opened("pass-extend")}
        className={cn(
          settingsButtonClassName,
          "h-16 self-start bg-primary text-ui-lead-lg text-primary-foreground",
        )}
        style={{ marginTop: rem(space.overExtend), marginBottom: rem(space.underExtend) }}
      >
        Extend by {THAILAND_PASS_DAYS} days
      </Link>
      <WaysOn>
        <ExternalCard
          href={paddleBuyerPortalUrl}
          title="Receipts and invoices"
          detail="Opens Paddle"
        />
        <LegalCard page="refund" title="Refunds" />
      </WaysOn>
    </>
  );
}

interface PassSpace {
  readonly number: number;
  readonly label: number;
  readonly overNumber: number;
  readonly overLine: number;
  readonly underLine: number;
  readonly overExtend: number;
  readonly underExtend: number;
}

/** The sizes of the page in frame px. A low window takes a smaller number and less space. */
function passSpace({ width, height }: StageWindow): PassSpace {
  const isLow = height < 700;
  const step = width < 1200 ? 0 : width < 1400 ? 1 : width < 1800 ? 2 : 3;
  const at = (sizes: readonly [number, number, number, number]) => sizes[step];
  const spaceAt = (sizes: readonly [number, number, number, number]) =>
    at(sizes) * (isLow ? 0.7 : 1);
  return {
    number: isLow ? 136 : at([160, 176, 224, 280]),
    label: at([28, 28, 34, 40]),
    overNumber: spaceAt([12, 10, 16, 20]),
    overLine: spaceAt([20, 22, 28, 36]),
    underLine: spaceAt([20, 20, 26, 32]),
    overExtend: spaceAt([22, 24, 28, 32]),
    underExtend: spaceAt([32, 40, 48, 56]),
  };
}

function rem(framePx: number): string {
  return `${framePx / 16}rem`;
}
