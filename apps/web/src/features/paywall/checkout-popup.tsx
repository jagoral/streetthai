import { Dialog } from "@base-ui/react/dialog";
import { useState, type ReactNode } from "react";
import { CloseIcon } from "../../components/close-icon.tsx";
import { LogoMark } from "../../components/logo-mark.tsx";
import {
  BottomSheet,
  BottomSheetClose,
  BottomSheetDescription,
  BottomSheetTitle,
  TallBottomSheetContent,
} from "../../components/ui/bottom-sheet.tsx";
import { ModalBackdrop } from "../../components/ui/modal-backdrop.tsx";
import { cn } from "../../lib/utils.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import {
  checkoutWords,
  formLoadingLine,
  passName,
  processingLine,
  type CheckoutWords,
} from "./paywall-words.tsx";
import type { CheckoutForm } from "./use-pass-checkout.ts";
import type { Paywall } from "./use-paywall.ts";

export interface CheckoutPopupProps {
  paywall: Paywall;
}

/**
 * Our popup around Paddle's payment form (ADR-0012): a sheet on a phone, and a dialog from 64rem. Close
 * always leaves it. A press beside it never does, and Escape and a swipe wait while a payment runs.
 */
export function CheckoutPopup({ paywall }: CheckoutPopupProps) {
  const { form } = paywall.checkout;
  return form === null ? null : <OpenedPopup paywall={paywall} form={form} />;
}

interface OpenedPopupProps extends CheckoutPopupProps {
  form: CheckoutForm;
}

function OpenedPopup({ paywall, form }: OpenedPopupProps) {
  const { phase, checkout, activeUntil, now } = paywall;
  const isOpen = phase.kind === "paying";
  const isDesktop = useIsDesktop();
  const [wasDesktop, setWasDesktop] = useState(isDesktop);
  if (!isOpen && wasDesktop !== isDesktop) setWasDesktop(isDesktop);

  const words = checkoutWords(activeUntil, now, form.totals);
  const root = {
    open: isOpen,
    disablePointerDismissal: true,
    onOpenChange: (open: boolean, details: CloseDetails) => {
      if (open) return;
      if (form.isProcessing && details.reason !== "close-press") details.cancel();
      else checkout.close();
    },
  };
  const finalFocus = () => (phase.kind === "activating" ? false : paywall.buyButton.current);
  const frame = (
    <FormFrame form={form} isOpen={isOpen}>
      <div ref={checkout.formFrame} />
    </FormFrame>
  );

  return wasDesktop ? (
    <Dialog.Root {...root}>
      <Dialog.Portal>
        <ModalBackdrop />
        <Dialog.Popup
          finalFocus={finalFocus}
          data-slot="checkout"
          className={cn(
            form.theme,
            "fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-200 max-w-[calc(100vw-2rem)] overflow-hidden rounded-[1.9375rem] bg-popover text-popover-foreground transition-[opacity,scale] duration-200 ease-settle data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 max-sm:flex-col max-sm:overflow-y-auto forced-colors:border",
            form.theme === "dark"
              ? "shadow-[0_-20px_60px_#000000a6] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_1px_0_#ffffff24]"
              : "shadow-[0_-16px_48px_#112d4e29]",
          )}
        >
          <div
            className={cn(
              "flex shrink-0 flex-col p-8 wrap-anywhere sm:w-76 sm:overflow-y-auto",
              form.theme === "dark" ? "bg-card" : "bg-muted",
            )}
          >
            <LogoMark className="w-8 shrink-0" />
            <Dialog.Title className="mt-6 text-ui-xl-wide">{passName}</Dialog.Title>
            <Dialog.Description className="mt-3 text-ui-md leading-6 text-muted-foreground">
              {words.ends[0]} <span className="sm:block">{words.ends[1]}</span>{" "}
              <span className="sm:block">Your account is {form.email}.</span>
            </Dialog.Description>
            <Total words={words} form={form} className="mt-9" amountClassName="text-ui-xl" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col max-sm:shrink-0">
            <div className="flex h-14 shrink-0 items-start justify-end pt-2.5 pr-3.5 max-sm:absolute max-sm:top-0 max-sm:right-0">
              <Dialog.Close
                aria-label="Close"
                className="flex size-11 items-center justify-center rounded-full transition-colors duration-120 hover:bg-muted"
              >
                <CloseIcon className="size-5.5" />
              </Dialog.Close>
            </div>
            <div className="@container min-h-0 px-8 pb-6 max-sm:pt-6 sm:overflow-y-auto sm:overscroll-contain">
              {frame}
            </div>
          </div>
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
          <div className="flex shrink-0 items-center justify-between gap-3 pr-3 pl-4 @min-[360px]:pl-6">
            <BottomSheetTitle className="text-ui-lg">{passName}</BottomSheetTitle>
            <BottomSheetClose />
          </div>
        }
      >
        <div
          data-slot="checkout"
          className="px-4 pb-[calc(16px+env(safe-area-inset-bottom,0px))] @min-[360px]:px-6"
        >
          <BottomSheetDescription className="text-ui-md">
            {words.ends.join(" ")} <span className="block">Your account is {form.email}.</span>
          </BottomSheetDescription>
          <Total words={words} form={form} className="mt-4.5 mb-4" amountClassName="text-ui-lg" />
          <div className="@container">{frame}</div>
        </div>
      </TallBottomSheetContent>
    </BottomSheet>
  );
}

interface CloseDetails {
  readonly reason: string;
  cancel(): void;
}

interface TotalProps {
  words: CheckoutWords;
  form: CheckoutForm;
  className: string;
  amountClassName: string;
}

function Total({ words, form, className, amountClassName }: TotalProps) {
  const lines = !form.isLoaded
    ? [formLoadingLine]
    : form.isProcessing
      ? [processingLine]
      : words.tax;
  return (
    <div className={className}>
      <p className="flex items-baseline justify-between gap-3">
        <span className="text-ui-lead font-medium">Total</span>{" "}
        <span className={amountClassName}>{words.total}</span>
      </p>
      <p role="status" className="text-ui-sm text-muted-foreground lg:text-ui-note">
        {lines.map((line) => (
          <span key={line} className="lg:block">
            {line}{" "}
          </span>
        ))}
      </p>
    </div>
  );
}

interface FormFrameProps {
  form: CheckoutForm;
  isOpen: boolean;
  /** The element that Paddle fills, and that React leaves alone. */
  children: ReactNode;
}

/**
 * Shapes of the fields stand where Paddle puts them, until its form fades in. The form is as high as
 * Paddle says, so that its "Sold by" line is never cut off.
 */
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
