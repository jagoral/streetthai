import { Link } from "@tanstack/react-router";
import type { Ref } from "react";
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
