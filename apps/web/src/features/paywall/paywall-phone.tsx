import type { PhraseCard, TopicSummary } from "@streetthai/content";
import { THAILAND_PASS_DAYS } from "@streetthai/entitlements/client";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import {
  actionClassName,
  iconButtonClassName,
  textPressClassName,
} from "../../components/action-class.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import { LockIcon } from "../../components/lock-icon.tsx";
import { ScreenFrame, stayingHeaderClassName } from "../../components/screen-frame.tsx";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../../components/ui/sheet.tsx";
import type { DbConnection } from "../../db/use-street-thai-db.ts";
import { paywallRefundLine } from "../../legal/refund.ts";
import { cn } from "../../lib/utils.ts";
import { useLearnerVoice } from "../learner/use-learner-voice.ts";
import { SaveButton, SaveMessage } from "../saved/save-button.tsx";
import type { PhraseSave } from "../saved/use-saved.tsx";
import { ConsentBox } from "./consent-box.tsx";
import { DaysAhead } from "./days-ahead.tsx";
import { LockedTune } from "./locked-tune.tsx";
import { offerLead } from "./offer-lead.ts";
import { abilitiesTitle, offeredAbilities, passLines, passPlan } from "./offer-words.ts";
import { EU_ART_16M_CONSENT_LABEL, PASS_PRICE, type OfferCounts } from "./offer.ts";
import {
  activatingWords,
  AfterThePass,
  AlwaysFree,
  checkingLabel,
  declinedWords,
  delayedWords,
  doneLabel,
  endedWords,
  extensionWords,
  offerIcons,
  passName,
  passOnText,
  passOnTitle,
  priceTerms,
  StatementLine,
  subscribedWords,
  UnclearWords,
} from "./paywall-words.tsx";
import type { CheckoutMessage } from "./use-pass-checkout.ts";
import type { Paywall } from "./use-paywall.ts";

export interface PaywallPhoneProps {
  paywall: Paywall;
  connection: DbConnection;
  counts: OfferCounts;
  phrase: PhraseCard | undefined;
  /** The locked Topic that led here, or the one of `phrase`. */
  topic: TopicSummary | undefined;
  /** Removes a locked phrase from Saved. It rests while a payment runs. */
  save: PhraseSave | undefined;
  onClose: () => void;
  onGoToSettings: () => void;
}

/** The Paywall below 1024px: one column, with the button at the bottom edge. */
export function PaywallPhone({
  paywall,
  connection,
  counts,
  phrase,
  topic,
  save,
  onClose,
  onGoToSettings,
}: PaywallPhoneProps) {
  const { session, phase, message, now, activeUntil, endedAt, tickMissing } = paywall;
  const { isBusy, subscribedUntil, canExtend, isFull, isExtending, hint, hintId } = paywall;
  const voice = useLearnerVoice(connection);
  const footer = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const leadId = useId();
  const joinsPage = useButtonJoinsPage(footer, label);
  const lead = offerLead(phrase, topic, voice);
  const ended = endedAt === null ? undefined : endedWords(endedAt, now);
  const delayed = delayedWords(isExtending);

  useEffect(() => {
    top.current?.focus({ preventScroll: true });
  }, []);

  const tickHint = tickMissing && (
    <p
      ref={hint}
      id={hintId}
      className={cn(
        "scroll-mt-16 text-ui-sm font-medium",
        joinsPage ? "pb-4" : "scroll-mb-32 px-6 pt-3 text-center",
      )}
    >
      {joinsPage ? "Tick this box to continue" : "Tick the box above to continue"}
    </p>
  );

  const header = (
    <>
      <CloseButton onClose={onClose} />
      <div className="flex min-w-0 items-center gap-1">
        {session === null && subscribedUntil === null && save?.message === undefined && (
          <button
            type="button"
            onClick={paywall.restore}
            className={cn(textPressClassName, "min-h-11 text-right text-ui-sm font-medium")}
          >
            Already have a pass?
          </button>
        )}
        {save !== undefined && (
          <>
            <SaveMessage save={save} className="min-w-0 text-right text-ui-sm" />
            <SaveButton save={save} waiting={isBusy} />
          </>
        )}
      </div>
    </>
  );

  return (
    <>
      <ScreenFrame
        slot="paywall"
        headerClassName={cn(headerClassName, save !== undefined && "pr-3")}
        header={header}
        footerClassName={cn(
          "bg-background pb-[max(34px,env(safe-area-inset-bottom,0px))]",
          joinsPage ? "static" : "scroll-fade-bottom",
        )}
        footer={
          subscribedUntil !== null ? undefined : (
            <div ref={footer} className="mx-auto w-full max-w-140 px-6 pt-3">
              <p role="status" className="sr-only">
                {phase.kind === "checking" && checkingLabel}
              </p>
              <button
                ref={paywall.buyButton}
                type="button"
                aria-disabled={isBusy || isFull}
                aria-busy={isBusy}
                onClick={paywall.buy}
                className={cn(
                  "flex min-h-15 w-full items-center justify-center rounded-4xl px-5 py-2 text-center text-ui-md font-medium select-none",
                  isFull
                    ? "bg-muted text-muted-foreground"
                    : "bg-primary text-primary-foreground transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100",
                )}
              >
                <span className="min-w-0">
                  <span ref={label}>{paywall.buttonLabel}</span>
                </span>
              </button>
            </div>
          )
        }
      >
        <div className="mx-auto flex w-full max-w-140 flex-1 flex-col">
          {subscribedUntil !== null ? (
            <SubscribedNotice
              top={top}
              activeUntil={subscribedUntil}
              onGoToSettings={onGoToSettings}
            />
          ) : activeUntil === null ? (
            <>
              {lead !== undefined ? (
                <div className="flex flex-col gap-2 px-6 pt-1 pb-7">
                  <div className="flex items-start gap-2.5">
                    <LockIcon className="h-5.5 w-4.5 shrink-0" />
                    <p id={leadId} className="min-w-0 flex-1 text-ui-md font-medium">
                      {lead.title}
                    </p>
                  </div>
                  <LockedTune strokes={lead.strokes} />
                </div>
              ) : (
                ended !== undefined && (
                  <div className="flex flex-col gap-1 px-6 pt-1 pb-7">
                    <p className="text-ui-md font-medium">{ended.ended}</p>
                    <p className="text-muted-foreground">
                      {ended.renewal[0]}
                      <br />
                      {ended.renewal[1]}
                    </p>
                  </div>
                )
              )}
              <div className="flex flex-col gap-1 px-6">
                <h1
                  ref={top}
                  tabIndex={-1}
                  aria-describedby={lead === undefined ? undefined : leadId}
                  className="text-ui-xl outline-none"
                >
                  {passName}
                </h1>
                <p>{priceLine}</p>
              </div>
              <OfferDetails counts={counts} topicId={topic?.id} />
              <SmallPrint className="pt-9" />
            </>
          ) : (
            <Extension top={top} activeUntil={activeUntil} now={now} canExtend={canExtend} />
          )}

          {subscribedUntil === null && !isFull && (
            <div className="px-6 pt-5 pb-4">
              {joinsPage && tickHint}
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-3.5 text-ui-sm",
                  joinsPage && "flex-col gap-4",
                )}
              >
                <ConsentBox
                  paywall={paywall}
                  className="scroll-mb-32 transition-colors duration-120 ease-settle not-checked:in-[label:active]:bg-muted shadow-[inset_0_0_0_2px_var(--muted-foreground)] aria-invalid:shadow-[inset_0_0_0_2px_var(--foreground),0_0_0_3px_var(--background),0_0_0_5px_var(--foreground)]"
                />
                <span className="min-w-0 flex-1 pt-0.5">{EU_ART_16M_CONSENT_LABEL}</span>
              </label>
              {!joinsPage && tickHint}
              {phase.kind === "activating" && (
                <div role="status" className="flex flex-col gap-0.5 pt-6 text-center">
                  <p className="font-medium">{activatingWords.title}</p>
                  <p className="text-ui-sm text-muted-foreground">{activatingWords.detail}</p>
                </div>
              )}
              {message !== null && <CheckoutAlert message={message} />}
            </div>
          )}
        </div>
      </ScreenFrame>

      <ResultSheet
        open={phase.kind === "activated"}
        title={passOnTitle(isExtending)}
        action={doneLabel(phrase, topic)}
        onDone={paywall.done}
      >
        {phase.kind === "activated" && passOnText(phase.expiresAt, now)}
      </ResultSheet>

      <ResultSheet
        open={phase.kind === "timed_out"}
        title={delayed.title}
        action="OK"
        onDone={onGoToSettings}
        note={delayed.note}
      >
        {delayed.text}
      </ResultSheet>
    </>
  );
}

export interface PaywallPhoneFrameProps {
  onClose: () => void;
}

/** The empty screen while the phone's storage opens. */
export function PaywallPhoneFrame({ onClose }: PaywallPhoneFrameProps) {
  return (
    <ScreenFrame
      slot="paywall"
      headerClassName={headerClassName}
      header={<CloseButton onClose={onClose} />}
    >
      {null}
    </ScreenFrame>
  );
}

const headerClassName = cn(stayingHeaderClassName, "gap-3 pr-6 pl-3");
const priceLine = `${PASS_PRICE} ${priceTerms.join(" ")}`;

interface CloseButtonProps {
  onClose: () => void;
}

function CloseButton({ onClose }: CloseButtonProps) {
  return (
    <button type="button" aria-label="Close" onClick={onClose} className={iconButtonClassName}>
      <CloseIcon className="size-5.5" />
    </button>
  );
}

interface OfferDetailsProps {
  counts: OfferCounts;
  /** The locked Topic that led here, or the one of the locked phrase. */
  topicId: string | undefined;
}

function OfferDetails({ counts, topicId }: OfferDetailsProps) {
  const abilities = offeredAbilities(counts, topicId);
  const plan = passPlan(counts);
  return (
    <>
      {abilities.length > 0 && (
        <section className="flex flex-col gap-2 px-6 pt-6">
          <h2 className="text-ui-md font-medium">{abilitiesTitle}</h2>
          <ul className="flex flex-col gap-2">
            {abilities.map(({ topicId: id, text }) => (
              <OfferRow key={id} icon={offerIcons.ability}>
                {text}
              </OfferRow>
            ))}
          </ul>
          {plan !== undefined && <p className="pt-1 text-pretty">{plan}</p>}
        </section>
      )}
      <section className="flex flex-col gap-2 px-6 pt-6">
        <h2 className="text-ui-md font-medium">You get</h2>
        <ul className="flex flex-col gap-2">
          {passLines(counts).map(({ icon, text }) => (
            <OfferRow key={icon} icon={offerIcons[icon]}>
              {text}
            </OfferRow>
          ))}
        </ul>
      </section>
      <div className="flex flex-col gap-3 px-6 pt-8 text-ui-sm text-muted-foreground">
        <p>
          <AlwaysFree counts={counts} />
        </p>
        <p>
          <AfterThePass />
        </p>
      </div>
    </>
  );
}

interface OfferRowProps {
  icon: ReactNode;
  children: ReactNode;
}

function OfferRow({ icon, children }: OfferRowProps) {
  return (
    <li className="flex items-start gap-3">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-5.5 w-5 shrink-0 text-muted-foreground"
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

interface SmallPrintProps {
  className: string;
}

function SmallPrint({ className }: SmallPrintProps) {
  return (
    <div className={cn("flex flex-col gap-1 px-6 text-ui-sm text-muted-foreground", className)}>
      <a
        href="/refund"
        target="_blank"
        rel="noopener"
        className={cn(
          textPressClassName,
          "relative scroll-mb-32 self-start underline underline-offset-3 after:absolute after:inset-x-0 after:-inset-y-3",
        )}
      >
        {paywallRefundLine}
      </a>
      <p>
        <StatementLine />
      </p>
    </div>
  );
}

interface TopProps {
  top: RefObject<HTMLHeadingElement | null>;
}

interface ExtensionProps extends TopProps {
  activeUntil: Date;
  now: Date;
  canExtend: boolean;
}

function Extension({ top, activeUntil, now, canExtend }: ExtensionProps) {
  const { daysLeft, daysAfter, ends, willEnd } = extensionWords(activeUntil, now);

  return (
    <>
      <div className="flex flex-col gap-1 px-6">
        <h1 ref={top} tabIndex={-1} className="text-ui-xl outline-none">
          Extend your Pass
        </h1>
        <p className="text-muted-foreground">
          {ends[0]}
          <br />
          {ends[1]}
        </p>
      </div>
      {canExtend && (
        <p className="sr-only">
          {daysAfter} days left after you extend. {willEnd}.
        </p>
      )}
      <div aria-hidden={canExtend} className="px-6 pt-6">
        <p className="text-ui-number">{canExtend ? daysAfter : daysLeft}</p>
        <p className="font-medium">{canExtend ? "days left after you extend" : "days left"}</p>
        <div className="pt-4">
          <DaysAhead daysLeft={daysLeft} extended={canExtend} />
        </div>
        {canExtend && (
          <p className="flex flex-wrap justify-between gap-x-3 pt-2">
            <span className="text-muted-foreground">
              {daysLeft} left + {THAILAND_PASS_DAYS} more
            </span>
            <span className="font-medium">{willEnd}</span>
          </p>
        )}
      </div>
      {canExtend && (
        <>
          <div className="flex flex-col gap-0.5 px-6 pt-8">
            <h2 className="text-ui-md font-medium">{passName}</h2>
            <p>{priceLine}</p>
          </div>
          <SmallPrint className="pt-4" />
        </>
      )}
    </>
  );
}

interface CheckoutAlertProps {
  message: CheckoutMessage;
}

function CheckoutAlert({ message }: CheckoutAlertProps) {
  const alert = useRef<HTMLDivElement>(null);
  useEffect(() => {
    alert.current?.scrollIntoView({ block: "nearest" });
  }, [message]);

  return (
    <div
      ref={alert}
      role="alert"
      className="flex scroll-mt-16 scroll-mb-32 items-start gap-3.5 pt-6 text-ui-sm"
    >
      {message.kind === "declined" ? (
        <>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-6 w-6.5 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
          >
            <rect x="3" y="5.5" width="18" height="13" rx="2" />
            <path d="M3 10h18M7 14.5h4" />
          </svg>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="font-medium">
              {declinedWords.lines[0]}
              <br />
              {declinedWords.lines[1]}
            </p>
            <p className="text-muted-foreground">{declinedWords.detail}</p>
          </div>
        </>
      ) : (
        <p className="min-w-0 flex-1 font-medium">
          {message.kind === "problem" ? (
            message.text
          ) : (
            <UnclearWords linkClassName="relative inline-block underline underline-offset-3 transition-opacity duration-120 ease-settle after:absolute after:-inset-3 active:opacity-60" />
          )}
        </p>
      )}
    </div>
  );
}

interface SubscribedNoticeProps extends TopProps {
  activeUntil: Date;
  onGoToSettings: () => void;
}

function SubscribedNotice({ top, activeUntil, onGoToSettings }: SubscribedNoticeProps) {
  const { title, text } = subscribedWords(activeUntil);
  return (
    <section className="flex flex-col gap-4 px-6">
      <h1 ref={top} tabIndex={-1} className="text-ui-xl outline-none">
        {title}
      </h1>
      <p className="text-muted-foreground">{text}</p>
      <button
        type="button"
        onClick={onGoToSettings}
        className={cn(actionClassName, "bg-primary text-ui-md text-primary-foreground")}
      >
        Back to Settings
      </button>
    </section>
  );
}

interface ResultSheetProps {
  open: boolean;
  title: string;
  action: string;
  note?: string;
  onDone: () => void;
  children: ReactNode;
}

function ResultSheet({ open, title, action, note, onDone, children }: ResultSheetProps) {
  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onDone();
      }}
    >
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="mx-auto w-full max-w-140 gap-0 rounded-t-3xl border-0 bg-popover pb-[max(20px,env(safe-area-inset-bottom,0px))] text-popover-foreground"
      >
        <div aria-hidden="true" className="flex justify-center pt-2">
          <div className="h-[5px] w-9 rounded-full bg-input" />
        </div>
        <div className="flex flex-col gap-4 px-6 pt-4">
          <SheetTitle className="text-ui-md font-medium text-popover-foreground">
            {title}
          </SheetTitle>
          <SheetDescription className="text-ui-md text-muted-foreground">
            {children}
          </SheetDescription>
          {note !== undefined && <p className="text-ui-sm text-muted-foreground">{note}</p>}
          <button
            type="button"
            onClick={onDone}
            className={cn(
              actionClassName,
              "min-h-14 rounded-full bg-primary px-6 text-ui-md text-primary-foreground",
            )}
          >
            {action}
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function useButtonJoinsPage(
  footer: RefObject<HTMLElement | null>,
  label: RefObject<HTMLElement | null>,
): boolean {
  const [joins, setJoins] = useState(false);

  useLayoutEffect(() => {
    const bar = footer.current;
    if (bar === null) return;
    const measure = () => {
      const header = bar.closest("main")?.querySelector("header");
      const bars =
        bar.getBoundingClientRect().height + (header?.getBoundingClientRect().height ?? 0);
      const lines = label.current?.getClientRects().length ?? 1;
      setJoins(lines > 1 || window.innerHeight - bars < window.innerHeight / 2);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [footer, label]);

  return joins;
}
