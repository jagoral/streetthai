import { Link, useCanGoBack, useHydrated, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "../lib/utils.ts";
import { actionClassName, iconButtonClassName } from "./action-class.ts";
import { Chevron } from "./chevron.tsx";
import { learnName } from "./learn-name.ts";
import { LogoMark } from "./logo-mark.tsx";

/** What stands at an address that the app does not have: its words, a line that breaks off, and Learn. */
export function PageNotFound() {
  return (
    <PageProblem
      title="This page isn't here"
      message="The link may be old or mistyped."
      header={<Wordmark />}
      isLineBroken
    >
      <Link
        to="/"
        className={cn(
          actionClassName,
          "bg-primary text-primary-foreground lg:w-auto lg:px-8.5 lg:active:scale-98",
        )}
      >
        Go to {learnName}
      </Link>
    </PageProblem>
  );
}

export interface PageNotLoadedProps {
  onTryAgain: () => void;
}

/** A phone screen that failed. Try again is the main button, and Learn is the way out. */
export function PageNotLoaded({ onTryAgain }: PageNotLoadedProps) {
  const { history } = useRouter();
  const canGoBack = useCanGoBack();
  const hydrated = useHydrated();
  return (
    <PageProblem
      title="This page didn't load"
      message="Something went wrong on our side or with the connection."
      header={
        hydrated && canGoBack ? (
          <button
            type="button"
            aria-label="Back"
            onClick={() => history.back()}
            className={cn(iconButtonClassName, "-ml-3")}
          >
            <Chevron direction="back" className="size-5.5" />
          </button>
        ) : (
          <Wordmark />
        )
      }
    >
      <button
        type="button"
        onClick={onTryAgain}
        className={cn(actionClassName, "bg-primary text-primary-foreground")}
      >
        Try again
      </button>
      <Link to="/" className={cn(actionClassName, "min-h-13")}>
        Go to {learnName}
      </Link>
    </PageProblem>
  );
}

interface PageProblemProps {
  title: string;
  message: string;
  header: ReactNode;
  isLineBroken?: boolean;
  /** The buttons. */
  children: ReactNode;
}

/** The title takes the focus, so a screen reader says at once what happened. */
function PageProblem({ title, message, header, isLineBroken = false, children }: PageProblemProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return (
    <main className="min-h-dvh bg-background pr-[env(safe-area-inset-right,0px)] pl-[env(safe-area-inset-left,0px)] text-foreground wrap-anywhere">
      <div className="mx-auto flex min-h-dvh w-full max-w-140 flex-col pt-[env(safe-area-inset-top,0px)] lg:mx-0 lg:max-w-160 lg:justify-center lg:gap-10 lg:px-8">
        <header className="flex min-h-13 shrink-0 items-center px-6 lg:hidden">{header}</header>
        <div className="flex flex-col gap-2.5 px-6 pt-4">
          <h1 ref={heading} tabIndex={-1} className="text-ui-xl outline-hidden lg:text-ui-title">
            {title}
          </h1>
          <p className="text-ui-lead text-muted-foreground">{message}</p>
        </div>
        <div
          aria-hidden="true"
          className="relative my-auto flex h-12 shrink-0 items-center px-7.75 lg:my-0"
        >
          <div
            className={cn(
              "h-0.75 rounded-full bg-stroke-locked",
              isLineBroken ? "w-3/5" : "w-full",
            )}
          />
          <div className="absolute left-3.75 size-8.5 rounded-full border-6 border-foreground bg-background" />
        </div>
        <div className="flex flex-col gap-2 px-6 pt-4 pb-[max(34px,env(safe-area-inset-bottom,0px))] group-data-learner-shell/shell:pb-(--tab-clear) lg:items-start lg:pb-4">
          {children}
        </div>
      </div>
    </main>
  );
}

function Wordmark() {
  return (
    <p className="flex items-center gap-1.75 text-ui-lead font-semibold tracking-tight">
      <LogoMark className="h-5.5 w-7" />
      StreetThai
    </p>
  );
}
