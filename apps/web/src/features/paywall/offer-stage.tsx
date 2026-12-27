import { THAILAND_PASS_DAYS } from "@streetthai/entitlements/client";
import type { ReactNode } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { SaidOnArrival } from "../../components/said-after-sound.tsx";
import { cn } from "../../lib/utils.ts";
import { StageFrame, headingTop, largestWords, stageWidth } from "../../stage/stage-frame.tsx";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { passHeading } from "../phrases/pass-heading.ts";
import { SaveMessage, StageSave } from "../saved/save-button.tsx";
import type { PhraseSave } from "../saved/use-saved.tsx";
import { DayLine } from "./day-line.tsx";
import { LargeLockedTune } from "./large-locked-tune.tsx";
import type { OfferLead } from "./offer-lead.ts";
import { abilitiesTitle, offeredAbilities, passLines, passPlan } from "./offer-words.ts";
import type { OfferCounts } from "./offer.ts";
import { PayCard, SmallPrint, offerColumns } from "./pay-card.tsx";
import { AfterThePass, AlwaysFree, endedWords, offerIcons, passName } from "./paywall-words.tsx";
import { StageGap, StageTitle, isCompact, rem } from "./stage-parts.tsx";
import type { Paywall } from "./use-paywall.ts";

export interface OfferStageProps {
  paywall: Paywall;
  counts: OfferCounts;
  /** What led here, unless Settings did. */
  lead: OfferLead | undefined;
  /** The locked Topic that led here, or the one of the locked phrase. */
  topicId: string | undefined;
  /** Goes back to the Topic that led here. Without it there is no Back. */
  onBack: (() => void) | undefined;
  /** Removes a locked phrase from Saved. It rests while a payment runs. */
  save: PhraseSave | undefined;
}

/**
 * The offer of a Pass on a desktop stage. On top stands what led here, a locked phrase or Topic, or
 * the 90 days as outlines. Under it stands what the Learner gets, beside the act of paying.
 */
export function OfferStage({ paywall, counts, lead, topicId, onBack, save }: OfferStageProps) {
  const window = useStageWindow();
  const { session, message, phase, endedAt, now } = paywall;
  const compact = isCompact(window);
  const isWide = window.width >= 1200;
  const { height } = window;
  const isLowError = height < 700 && (message?.kind === "declined" || message?.kind === "unclear");
  const { gap, right } = offerColumns(window);
  const ended = lead === undefined && endedAt !== null ? endedWords(endedAt, now) : undefined;

  const abilities = offeredAbilities(counts, topicId);
  const plan = passPlan(counts);

  const youLearn = abilities.length > 0 && (
    <>
      <section className={compact ? "flex flex-col gap-1.5" : "flex flex-col gap-2"}>
        <h3 className="text-ui-lead font-medium roomy:text-ui-lead-lg grand:text-[1.1875rem]">
          {abilitiesTitle}
        </h3>
        <ul className={compact ? "flex flex-col gap-1.5" : "flex flex-col gap-2"}>
          {abilities.map(({ topicId: id, text }) => (
            <OfferRow key={id} icon={offerIcons.ability}>
              {text}
            </OfferRow>
          ))}
        </ul>
        {plan !== undefined && (
          <p className="pt-1 text-ui-md leading-6 text-pretty roomy:text-ui-lead grand:text-ui-lead-lg">
            {plan}
          </p>
        )}
      </section>
      <StageGap size={height < 900 ? 16 : 26} />
    </>
  );
  const youGet = (
    <section className={compact ? "flex flex-col gap-1.5" : "flex flex-col gap-2"}>
      <h3 className="text-ui-lead font-medium roomy:text-ui-lead-lg grand:text-[1.1875rem]">
        You get
      </h3>
      <ul className={compact ? "flex flex-col gap-1.5" : "flex flex-col gap-2"}>
        {passLines(counts).map(({ icon, text }) => (
          <OfferRow key={icon} icon={offerIcons[icon]}>
            {text}
          </OfferRow>
        ))}
      </ul>
    </section>
  );
  const afterwards = (
    <div
      className={`flex shrink-0 flex-col text-ui-xs leading-4.5 text-muted-foreground snug:text-ui-note snug:leading-5.25 grand:text-ui-md grand:leading-6 ${compact ? "gap-1.5" : "gap-2.5"}`}
    >
      <p>
        <AlwaysFree counts={counts} />
      </p>
      <p>
        <AfterThePass />
      </p>
    </div>
  );

  return (
    <StageFrame
      className="pb-3"
      controls={
        <>
          {onBack !== undefined && <OfferBack waiting={paywall.isBusy} onBack={onBack} />}
          <div className="mr-3.5 flex items-center gap-3">
            {save !== undefined && (
              <>
                <SaveMessage save={save} className="text-ui-sm grand:text-ui-md" />
                <StageSave save={save} waiting={paywall.isBusy} />
              </>
            )}
            {session === null && (
              <button type="button" onClick={paywall.restore} className="stage-button px-4.5">
                Already have a pass?
              </button>
            )}
          </div>
        </>
      }
    >
      <StageGap size={headingTop(window)} />
      {lead !== undefined && (
        <>
          <LockedLead lead={lead} hidesTune={isLowError} />
          <StageGap size={isLowError ? 28 : compact ? 20 : height < 1000 ? 44 : 60} />
        </>
      )}
      {ended !== undefined && (
        <div className="mb-4 shrink-0 text-ui-lead text-muted-foreground">
          <p>{ended.ended}</p>
          <p>{ended.renewal.join(" ")}</p>
        </div>
      )}
      <StageTitle>{passName}</StageTitle>
      <SaidOnArrival text={lead === undefined ? passName : `${passName}. ${lead.title}`} />
      {lead === undefined && (
        <>
          <StageGap size={compact ? 14 : 22} />
          <DayLine
            days={0}
            added={THAILAND_PASS_DAYS}
            width={stageWidth(window)}
            mark={compact ? 16 : window.width >= 1800 ? 30 : 22}
          />
          <StageGap size={compact ? 10 : 16} />
        </>
      )}
      <StageGap size={compact ? 10 : height < 900 ? 14 : 24} />
      {isWide ? (
        <div
          className="grid shrink-0 items-start"
          style={{ gridTemplateColumns: `minmax(0, 1fr) ${rem(right)}`, columnGap: rem(gap) }}
        >
          <div className={lead === undefined ? undefined : "pt-1"}>
            {youLearn}
            {youGet}
            <StageGap size={height < 900 ? 16 : 26} />
            {afterwards}
          </div>
          <PayCard paywall={paywall} />
        </div>
      ) : (
        <>
          {youLearn}
          {youGet}
          <StageGap size={16} />
          <PayCard paywall={paywall} />
          <StageGap size={16} />
          {afterwards}
        </>
      )}
      <StageGap
        size={
          !isWide
            ? 10
            : height >= 900
              ? 28
              : message !== null || phase.kind === "activating" || phase.kind === "timed_out"
                ? 12
                : compact
                  ? 16
                  : 26
        }
      />
      <SmallPrint />
    </StageFrame>
  );
}

interface OfferBackProps {
  waiting: boolean;
  onBack: () => void;
}

/** Back to the Topic that led here, also with Escape. It rests while a payment runs. */
function OfferBack({ waiting, onBack }: OfferBackProps) {
  useStageKeys({ Escape: waiting ? undefined : onBack });
  return (
    <button
      type="button"
      aria-keyshortcuts="Escape"
      aria-disabled={waiting}
      onClick={() => {
        if (!waiting) onBack();
      }}
      className="mr-auto -ml-2.5 flex h-11 shrink-0 items-center gap-2.5 rounded-full pr-3 pl-2 text-ui-md font-medium transition-colors duration-120 ease-settle select-none hover:bg-muted"
    >
      <Chevron direction="back" className="-mr-1 size-5.5" />
      Back
      <KeyHint>Esc</KeyHint>
    </button>
  );
}

interface LockedLeadProps {
  lead: OfferLead;
  /** Leaves out the strokes, where a message needs their room. */
  hidesTune: boolean;
}

/** The locked phrase or Topic that led here: its title, and its strokes in grey without words or sound. */
function LockedLead({ lead: { title, strokes }, hidesTune }: LockedLeadProps) {
  const window = useStageWindow();
  const width = stageWidth(window);
  const compact = isCompact(window);
  const count = strokes.length;
  const textWidth = title.length * averageLetter * (window.width >= 1800 ? 34 : 28);
  const isLong = textWidth > width;
  const isBeside = compact && textWidth + 40 + 34 * count <= width;
  const largest = largestWords(window).largest;
  const height = compact ? 36 : isLong && window.height <= 800 ? 56 : Math.round(largest * 1.12);
  const line = Math.min(Math.round(largest * (count <= 8 ? 0.3 : 0.24)), height / 2);
  const space = isLong && window.height <= 800 ? 16 : window.height >= 900 ? 28 : 20;

  const words = (
    <div className={cn("flex flex-col gap-1", isBeside ? "shrink-0 whitespace-nowrap" : "min-w-0")}>
      <p className="flex h-5 items-center gap-1.5 text-ui-sm text-muted-foreground grand:text-ui-md">
        <LockIcon className="relative -left-0.5 size-4 shrink-0" />
        {passHeading}
      </p>
      <p className="text-ui-xl font-medium text-balance grand:text-ui-xl-wide">{title}</p>
    </div>
  );
  if (hidesTune) return words;
  return isBeside ? (
    <div className="flex shrink-0 items-end justify-between gap-10">
      {words}
      <LargeLockedTune
        strokes={strokes}
        width={Math.min(300, width - textWidth - 40)}
        height={40}
        line={12}
        gap={window.width < 1200 ? 10 : 16}
      />
    </div>
  ) : (
    <div className="flex shrink-0 flex-col" style={{ gap: rem(space) }}>
      {words}
      <LargeLockedTune
        strokes={strokes}
        width={width}
        height={height}
        line={line}
        gap={(width / count) * 0.17}
        widest={width / 4.6}
      />
    </div>
  );
}

const averageLetter = 0.485;

interface OfferRowProps {
  icon: ReactNode;
  children: ReactNode;
}

function OfferRow({ icon, children }: OfferRowProps) {
  return (
    <li className="flex items-start gap-3 text-ui-md leading-6 roomy:text-ui-lead grand:text-ui-lead-lg">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5.5 shrink-0 text-muted-foreground"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {icon}
      </svg>
      <span className="min-w-0 flex-1 text-pretty">{children}</span>
    </li>
  );
}
