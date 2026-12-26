import { useSyncExternalStore } from "react";
import { createAsking, type Asking } from "../lib/change-version.ts";
import { cn } from "../lib/utils.ts";
import { ByWidth } from "../stage/by-width.tsx";
import { actionClassName } from "./action-class.ts";
import { AppShell, BodyText } from "./app-shell.tsx";
import { PageNotLoaded } from "./page-problem.tsx";

/** What a desktop says about an error that nothing else explains. */
export const appErrorCopy = {
  title: "Something went wrong",
  message: "Please reload StreetThai to try again.",
} as const;

export interface AppErrorViewProps {
  /** Whether the app may be about to load the page anew by itself. The page stays empty until that is known. */
  asking?: Asking;
}

/**
 * The app's single UI error boundary view: every error a screen does not handle lands here with
 * the same learner-facing copy, whatever its cause. Trying again loads the whole page anew, because
 * what failed may be the app's own files or its database.
 */
export function AppErrorView({ asking = neverAsking }: AppErrorViewProps) {
  const isAsking = useSyncExternalStore(asking.subscribe, asking.isOn, neverAsking.isOn);
  if (isAsking) return <main aria-busy="true" className="min-h-dvh bg-background" />;
  return (
    <ByWidth
      phone={<PageNotLoaded onTryAgain={tryAgain} />}
      desktop={
        <AppShell title={appErrorCopy.title}>
          <BodyText role="alert">{appErrorCopy.message}</BodyText>
          <button
            type="button"
            onClick={tryAgain}
            className={cn(
              actionClassName,
              "mt-6 w-auto bg-primary px-8.5 text-primary-foreground active:scale-98",
            )}
          >
            Try again
          </button>
        </AppShell>
      }
    />
  );
}

const neverAsking = createAsking();

function tryAgain(): void {
  window.location.reload();
}
