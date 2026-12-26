import { THAILAND_PASS_DAYS } from "@streetthai/entitlements/client";
import { SaidOnArrival } from "../../components/said-after-sound.tsx";
import { StageFrame, headingTop } from "../../stage/stage-frame.tsx";
import { useStageWindow } from "../../stage/stage-window.ts";
import { DayLine, dayLineLayout } from "./day-line.tsx";
import { DayNumber, numberStyle } from "./pass-days.tsx";
import { PayCard, SmallPrint, offerColumns } from "./pay-card.tsx";
import { extensionWords } from "./paywall-words.tsx";
import { StageGap, StageTitle, forWindow, rem } from "./stage-parts.tsx";
import type { Paywall } from "./use-paywall.ts";

export interface ExtendStageProps {
  paywall: Paywall;
  activeUntil: Date;
}

/** The extension of an active Pass on a desktop: the days it would have, beside the act of paying. */
export function ExtendStage({ paywall, activeUntil }: ExtendStageProps) {
  const window = useStageWindow();
  const { daysLeft, daysAfter, ends, willEnd } = extensionWords(activeUntil, paywall.now);
  const isWide = window.width >= 1200;
  const { left, gap, right } = offerColumns(window, true);
  const mark = forWindow(window, [22, 14, 16, 24]);
  const line = { days: daysLeft, added: THAILAND_PASS_DAYS, width: left, mark };
  const { own, count, boxOf } = dayLineLayout(line);
  const isOneRow = own < count && boxOf(own).y === boxOf(0).y;

  const days = (
    <div className="flex min-w-0 flex-col">
      {isWide && <StageGap size={window.width < 1400 ? 24 : 28} />}
      <p className="sr-only">
        {daysAfter} days left after you extend. {willEnd}.
      </p>
      <div aria-hidden="true" className="flex flex-col">
        <p
          className="flex items-baseline snug:items-end"
          style={numberStyle(forWindow(window, [88, 116, 136, 212]))}
        >
          <DayNumber>{daysAfter}</DayNumber>{" "}
          <span className="text-[1.25rem] leading-6.5 text-muted-foreground snug:leading-6.25 roomy:text-[1.5rem] roomy:leading-7.5 roomy:tracking-[-0.02em] grand:text-[2rem] grand:leading-10">
            days left <span className="snug:block">after you extend</span>
          </span>
        </p>
        <StageGap size={forWindow(window, [14, 22, 26, 40])} />
        <DayLine {...line} />
        <p className="flex pt-2.5 text-ui-md grand:text-ui-lead-lg grand:leading-5.5">
          <span
            className="shrink-0 pr-3 font-medium"
            style={isOneRow ? { minWidth: rem(Math.max(66, boxOf(own).x)) } : undefined}
          >
            {daysLeft} left
          </span>{" "}
          <span className="text-muted-foreground">+ {THAILAND_PASS_DAYS} more</span>
          {!isWide && <span className="ml-auto font-medium">{willEnd}</span>}
        </p>
        {isWide && (
          <p className="pt-7.5 text-ui-xl font-medium roomy:pt-9 grand:pt-14 grand:text-ui-title">
            {willEnd}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <StageFrame className="pb-3">
      <StageGap size={headingTop(window)} />
      <StageTitle>Extend your Pass</StageTitle>
      <SaidOnArrival text="Extend your Pass" />
      <p className="mt-1 shrink-0 text-ui-lead text-muted-foreground">{ends.join(" ")}</p>
      <StageGap size={forWindow(window, [14, window.height < 700 ? 16 : 28, 40, 52])} />
      {isWide ? (
        <div
          className="grid shrink-0 items-start"
          style={{ gridTemplateColumns: `minmax(0, 1fr) ${rem(right)}`, columnGap: rem(gap) }}
        >
          {days}
          <PayCard paywall={paywall} extends />
        </div>
      ) : (
        <>
          {days}
          <StageGap size={20} />
          <PayCard paywall={paywall} extends />
        </>
      )}
      <StageGap size={!isWide ? 14 : window.height < 900 ? 16 : window.width < 1800 ? 28 : 36} />
      <SmallPrint />
    </StageFrame>
  );
}
