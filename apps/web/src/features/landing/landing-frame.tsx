import { Link } from "@tanstack/react-router";
import type { Ref } from "react";
import { LogoMark } from "../../components/logo-mark.tsx";
import { cn } from "../../lib/utils.ts";

export interface LandingAccountWay {
  readonly onSignIn: () => void;
  readonly ref: Ref<HTMLButtonElement>;
  readonly status?: LandingStatus | undefined;
}

export interface LandingStatus {
  readonly text: string;
  readonly afterLink?: string;
}

export const landingClassName =
  "isolate mx-auto flex min-h-dvh w-full max-w-120 flex-col bg-background px-6 pt-[env(safe-area-inset-top,0px)] pb-[max(8px,env(safe-area-inset-bottom,0px))] text-foreground lg:max-w-354 lg:px-12 lg:pb-6 lg:[@media(height<45rem)]:pb-2 snug:px-22";

export function LandingBar() {
  return (
    <header className="flex h-13 shrink-0 items-center justify-between lg:h-22">
      <div className="flex items-center gap-2.5 lg:gap-3">
        <LogoMark className="h-7 w-auto" />
        <p className="text-[1.0625rem] leading-[1.5rem] font-medium lg:text-[1.25rem] lg:leading-[1.75rem]">
          StreetThai
        </p>
      </div>
      <LegalLinks className="hidden gap-6 text-[0.9375rem] leading-[1.375rem] lg:flex" />
    </header>
  );
}

export interface LegalLinksProps {
  className: string;
}

export function LegalLinks({ className }: LegalLinksProps) {
  return (
    <nav aria-label="Legal" className={cn("text-muted-foreground", className)}>
      {legalLinks.map(({ to, label }) => (
        <Link
          key={to}
          to={to}
          className="touch-control flex min-h-11 min-w-11 items-center justify-center transition-colors duration-120 hover:text-foreground max-lg:active:opacity-60"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

export const legalLinks = [
  { to: "/terms", label: "Terms" },
  { to: "/privacy", label: "Privacy" },
  { to: "/refund", label: "Refunds" },
] as const;

export const actClassName =
  "flex min-h-16 items-center justify-center rounded-[34px] px-3 py-2 text-center text-[1.125rem] leading-[1.625rem] font-medium transition-[scale,background-color,color] duration-120 ease-settle active:scale-97 data-pressed:scale-97 motion-reduce:scale-100! lg:min-h-17 lg:px-8";
