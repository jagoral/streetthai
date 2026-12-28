import { Dialog } from "@base-ui/react/dialog";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefCallback,
  type RefObject,
} from "react";
import { CloseIcon } from "../../components/close-icon.tsx";
import { LogoMark } from "../../components/logo-mark.tsx";
import {
  BottomSheet,
  BottomSheetClose,
  BottomSheetTitle,
  TallBottomSheetContent,
} from "../../components/ui/bottom-sheet.tsx";
import { holdFocus } from "../../components/ui/hold-focus.ts";
import { ModalBackdrop } from "../../components/ui/modal-backdrop.tsx";
import { cn } from "../../lib/utils.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { formLoadingLine, processingLine, taxWords } from "./paywall-words.tsx";
import type { CheckoutForm, CheckoutFormControl } from "./use-checkout-form.ts";

export interface CheckoutPopupProps extends Pick<CheckoutFormControl, "form" | "formFrame"> {
  isOpen: boolean;
  title: string;
  /** What is paid today, such as "$0.00". */
  today: string;
  /** What is paid later, and how to stop. It stays in view above the form. */
  later: ReactNode;
  /** What the Learner agrees to before the card. */
  agreement?: ReactNode;
  onLeave: () => void;
  /** What gets the focus when the popup has closed, or `false` for what comes after it. */
  finalFocus: () => HTMLElement | null | false;
}

/**
 * Our popup around Paddle's payment form (ADR-0012): a sheet on a phone, and a dialog from 1024px. Close
 * always leaves it. A press beside it never does, and Escape and a swipe wait while a payment runs.
 */
export function CheckoutPopup({ form, ...props }: CheckoutPopupProps) {
  return form === null ? null : <OpenedPopup form={form} {...props} />;
}

interface OpenedPopupProps extends Omit<CheckoutPopupProps, "form"> {
  form: CheckoutForm;
}

function OpenedPopup({
  form,
  formFrame,
  isOpen,
  title,
  today,
  later,
  agreement,
  onLeave,
  finalFocus,
}: OpenedPopupProps) {
  const isDesktop = useIsDesktop();
  const [wasDesktop, setWasDesktop] = useState(isDesktop);
  if (!isOpen && wasDesktop !== isDesktop) setWasDesktop(isDesktop);
  const isAgreeing = form.step === "agree";
  const { heading, content } = useStartOfCard(isAgreeing);
  const { box: moneyBox, scrolls } = useScrollsWhenTall();

  const root = {
    open: isOpen,
    disablePointerDismissal: true,
    onOpenChange: (open: boolean, details: CloseDetails) => {
      if (open) return;
      if (form.isProcessing && details.reason !== "close-press") details.cancel();
      else onLeave();
    },
  };
  const money = (
    <div ref={moneyBox} className="flex flex-col gap-0.5">
      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="text-ui-lead font-medium">You pay today</span>{" "}
        <span className="text-ui-lg whitespace-nowrap">{today}</span>
      </p>
      <p className="text-ui-md text-pretty">{later}</p>
    </div>
  );
  const status = (
    <p role="status" className="text-ui-sm text-muted-foreground">
      <span className="wrap-anywhere">Your account is {form.email}.</span>{" "}
      {(!form.isLoaded
        ? [formLoadingLine]
        : form.isProcessing
          ? [processingLine]
          : taxWords(form.totals)
      ).join(" ")}
    </p>
  );
  const frame = (
    <FormFrame form={form} isOpen={isOpen}>
      <div ref={formFrame} />
    </FormFrame>
  );

  return wasDesktop ? (
    <Dialog.Root {...root}>
      <Dialog.Portal onMouseDown={holdFocus}>
        <ModalBackdrop />
        <Dialog.Popup
          finalFocus={finalFocus}
          data-slot="checkout"
          className={cn(
            form.theme,
            "fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] overflow-hidden rounded-[1.9375rem] bg-popover text-popover-foreground transition-[opacity,scale] duration-200 ease-settle data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 max-md:flex-col max-md:overflow-y-auto forced-colors:border",
            isAgreeing ? "w-116" : "w-200",
            form.theme === "dark"
              ? "shadow-[0_-20px_60px_#000000a6] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_1px_0_#ffffff24]"
              : "shadow-[0_-16px_48px_#112d4e29]",
          )}
        >
          {isAgreeing ? (
            <div className="flex w-full flex-col overflow-y-auto p-9">
              <div className="-mt-2 -mr-2.5 flex items-center justify-between gap-3 pb-1">
                <Dialog.Title className="text-ui-xl">{title}</Dialog.Title>
                <DialogClose />
              </div>
              {money}
              <div className="pt-5">{agreement}</div>
            </div>
          ) : (
            <>
              <div
                className={cn(
                  "flex shrink-0 flex-col gap-6 p-8 wrap-anywhere md:w-76 md:overflow-y-auto",
                  form.theme === "dark" ? "bg-card" : "bg-muted",
                )}
              >
                <LogoMark className="w-8 shrink-0" />
                <Dialog.Title
                  ref={heading}
                  tabIndex={-1}
                  className="text-ui-xl-wide outline-none max-md:pr-12"
                >
                  {title}
                </Dialog.Title>
                {money}
                {status}
              </div>
              <div className="flex min-w-0 flex-1 flex-col max-md:shrink-0">
                <div className="flex h-14 shrink-0 items-start justify-end pt-2.5 pr-3.5 max-md:absolute max-md:top-0 max-md:right-0">
                  <DialogClose />
                </div>
                <div className="@container min-h-0 px-8 pb-6 max-md:pt-6 md:overflow-y-auto md:overscroll-contain">
                  {frame}
                </div>
              </div>
            </>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  ) : (
    <BottomSheet {...root}>
      <TallBottomSheetContent
        finalFocus={finalFocus}
        theme={form.theme}
        isHeld={form.isProcessing}
        header={
          <div
            className={cn(
              "shrink-0 px-4 @min-[360px]:px-6",
              !isAgreeing && "border-b border-border pb-3.5",
            )}
          >
            <div className="-mr-3 flex items-center justify-between gap-3">
              <BottomSheetTitle ref={heading} tabIndex={-1} className="text-ui-lg outline-none">
                {title}
              </BottomSheetTitle>
              <BottomSheetClose />
            </div>
            {!scrolls && money}
          </div>
        }
      >
        <div
          ref={content}
          data-slot="checkout"
          className="flex flex-col gap-4 px-4 pt-4 pb-[calc(24px+env(safe-area-inset-bottom,0px))] @min-[360px]:px-6"
        >
          {scrolls && money}
          {isAgreeing ? (
            agreement
          ) : (
            <>
              {status}
              <div className="@container">{frame}</div>
            </>
          )}
        </div>
      </TallBottomSheetContent>
    </BottomSheet>
  );
}

interface CloseDetails {
  readonly reason: string;
  cancel(): void;
}

function DialogClose() {
  return (
    <Dialog.Close
      aria-label="Close"
      className="flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-120 hover:bg-muted"
    >
      <CloseIcon className="size-5.5" />
    </Dialog.Close>
  );
}

interface StartOfCard {
  readonly heading: RefObject<HTMLHeadingElement | null>;
  readonly content: RefObject<HTMLDivElement | null>;
}

/**
 * The button that led to the card is gone then, so the title takes the focus. A sheet that was scrolled down to the
 * tick goes back to its top, where it says what is paid.
 */
function useStartOfCard(isAgreeing: boolean): StartOfCard {
  const heading = useRef<HTMLHeadingElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const cameFromAgreement = useRef(false);
  useEffect(() => {
    if (!isAgreeing && cameFromAgreement.current) {
      heading.current?.focus({ preventScroll: true });
      content.current?.scrollIntoView({ block: "start" });
    }
    cameFromAgreement.current = isAgreeing;
  }, [isAgreeing]);
  return { heading, content };
}

/**
 * With large text the money would leave no room for the rest of a phone, so it scrolls with it then. It is measured before
 * the first frame, because an observer answers only after it.
 */
function useScrollsWhenTall(): ScrollingMoney {
  const [scrolls, setScrolls] = useState(false);
  const box = useCallback((element: HTMLElement | null) => {
    if (element === null) return;
    const measure = () =>
      setScrolls(element.getBoundingClientRect().height > window.innerHeight * MONEY_SHARE);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  return { box, scrolls };
}

interface ScrollingMoney {
  readonly box: RefCallback<HTMLElement>;
  readonly scrolls: boolean;
}

const MONEY_SHARE = 0.25;

interface FormFrameProps {
  form: CheckoutForm;
  isOpen: boolean;
  children: ReactNode;
}

function FormFrame({ form, isOpen, children }: FormFrameProps) {
  const isShown = isOpen && form.isLoaded;
  return (
    <div className={cn("relative", !isShown && "min-h-[621px] @min-[400px]:min-h-[605px]")}>
      {!form.isLoaded && (
        <div aria-hidden="true" data-slot="form-shapes" className="absolute inset-x-0 top-0">
          <div className="absolute inset-x-0.75 top-1.25 flex gap-3">
            <div className="h-16 flex-1 rounded-[5px] bg-muted" />
            <div className="h-16 flex-1 rounded-[5px] bg-muted" />
          </div>
          <div className="absolute inset-x-0 top-[126px] h-12 rounded-lg bg-muted" />
          <div className="absolute inset-x-0 top-[222px] h-[95px] rounded-lg bg-muted" />
          <div className="absolute inset-x-0 top-[365px] h-12 rounded-lg bg-muted" />
          <div className="absolute inset-x-0 top-[489px] h-14 rounded-full bg-muted @min-[400px]:top-[473px]" />
        </div>
      )}
      <div
        inert={!isShown}
        className={cn(
          "relative scheme-light transition-opacity duration-200",
          form.isLoaded ? "opacity-100" : "opacity-0",
        )}
      >
        {children}
      </div>
    </div>
  );
}
